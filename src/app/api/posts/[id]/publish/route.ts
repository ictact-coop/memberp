import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";

// 임시저장된 글을 조합원에게 게시한다 — FR-27. 작성자 본인이거나 그 단위에
// 게시 권한이 있는 사람만 할 수 있다(다른 단위의 공동 게시자가 대신 게시를
// 눌러줄 수 있다는 뜻이다 — "대체 게시자" 요구와 맞는 설계).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const post = await prisma.memberPost.findUnique({ where: { id } });
  if (!post) {
    return NextResponse.redirect(new URL("/posts", request.url));
  }

  const isAuthor = post.authorAccountId === active.account.id;
  if (!isAuthor && !(await canPublishForOrgUnit(active.account.id, post.organizationSubjectId))) {
    return NextResponse.redirect(new URL(`/posts/${id}?error=forbidden`, request.url));
  }
  if (post.publicationState !== "DRAFT") {
    return NextResponse.redirect(new URL(`/posts/${id}?error=invalid_transition`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.memberPost.update({
      where: { id },
      data: { publicationState: "PUBLISHED", publishedAt: new Date(), updatedBy: active.account.id },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberPost",
        entityId: id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        beforeData: { publicationState: "DRAFT" },
        afterData: { publicationState: "PUBLISHED" },
        reason: "공유글 게시",
      },
    });
  });

  return NextResponse.redirect(new URL(`/posts/${id}`, request.url));
}
