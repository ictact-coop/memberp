import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { memberPostVisibilityWhere } from "@/lib/visibility";
import { notify } from "@/lib/notifications";

// 공유글 댓글 작성 — FR-30. "일반 조합원은 우선 열람+댓글까지만" 원칙대로
// 글을 볼 수 있는 사람은 누구나 댓글을 달 수 있다(추가 자격 없음). 글
// 작성자에게 새 댓글 알림을 보낸다(본인이 단 댓글은 제외).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const visibilityWhere = await memberPostVisibilityWhere(active.account.id);
  const post = await prisma.memberPost.findFirst({ where: { id, ...visibilityWhere } });
  if (!post) {
    return NextResponse.redirect(new URL("/posts", request.url));
  }

  const formData = await request.formData();
  const bodyRaw = formData.get("body");
  if (typeof bodyRaw !== "string" || !bodyRaw.trim()) {
    return NextResponse.redirect(new URL(`/posts/${id}?error=invalid_comment`, request.url));
  }
  const body = bodyRaw.trim();

  await prisma.$transaction(async (tx) => {
    const comment = await tx.memberComment.create({
      data: { postId: id, authorAccountId: active.account.id, body },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberComment",
        entityId: comment.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { postId: id, body },
      },
    });
    if (post.authorAccountId !== active.account.id) {
      await notify(tx, {
        accountId: post.authorAccountId,
        type: "POST_COMMENTED",
        title: `"${post.title}"에 새 댓글`,
        body,
        relatedEntityType: "MemberPost",
        relatedEntityId: post.id,
      });
    }
  });

  return NextResponse.redirect(new URL(`/posts/${id}`, request.url));
}
