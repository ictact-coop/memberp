import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";

// 글 철회 — FR-27/AT-23 "철회된 정보 접근 차단". 임시저장·게시됨 어느
// 상태에서든 철회할 수 있고, 철회된 뒤에는(활동 종료·취소와 같은 원칙으로)
// 더 처리할 수 없다 — 고칠 게 있으면 새 글을 쓴다.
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
  if (post.publicationState === "WITHDRAWN") {
    return NextResponse.redirect(new URL(`/posts/${id}?error=locked`, request.url));
  }

  const formData = await request.formData();
  const withdrawnReasonRaw = formData.get("withdrawnReason");
  const withdrawnReason =
    typeof withdrawnReasonRaw === "string" && withdrawnReasonRaw.trim() ? withdrawnReasonRaw.trim() : null;

  await prisma.$transaction(async (tx) => {
    await tx.memberPost.update({
      where: { id },
      data: {
        publicationState: "WITHDRAWN",
        withdrawnAt: new Date(),
        withdrawnReason,
        updatedBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberPost",
        entityId: id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        beforeData: { publicationState: post.publicationState },
        afterData: { publicationState: "WITHDRAWN", withdrawnReason },
        reason: "공유글 철회",
      },
    });
  });

  return NextResponse.redirect(new URL(`/posts/${id}`, request.url));
}
