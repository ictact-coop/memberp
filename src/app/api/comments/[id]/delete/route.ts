import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";

// 댓글 삭제(소프트 삭제) — FR-30. 작성자 본인이거나, 그 글이 속한 단위의
// 게시 권한 보유자(대체 게시자 포함 — 부적절한 댓글을 치울 수 있어야
// 한다)만 지울 수 있다. 하드 삭제 없이 archivedAt만 채운다(이 코드베이스
// 전체와 같은 원칙).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const comment = await prisma.memberComment.findUnique({
    where: { id },
    include: { post: { select: { id: true, organizationSubjectId: true } } },
  });
  if (!comment) {
    return NextResponse.redirect(new URL("/posts", request.url));
  }

  const isAuthor = comment.authorAccountId === active.account.id;
  if (!isAuthor && !(await canPublishForOrgUnit(active.account.id, comment.post.organizationSubjectId))) {
    return NextResponse.redirect(new URL(`/posts/${comment.post.id}?error=forbidden`, request.url));
  }
  if (comment.archivedAt) {
    return NextResponse.redirect(new URL(`/posts/${comment.post.id}`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.memberComment.update({
      where: { id },
      data: { archivedAt: new Date(), archivedBy: active.account.id },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberComment",
        entityId: id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        beforeData: { archivedAt: null },
        afterData: { archivedAt: new Date().toISOString() },
        reason: "댓글 삭제",
      },
    });
  });

  return NextResponse.redirect(new URL(`/posts/${comment.post.id}`, request.url));
}
