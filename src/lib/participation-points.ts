import { prisma } from "@/lib/prisma";
import type { MemberPost } from "@prisma/client";

// 열람 참여 포인트 — FR-34. 글을 읽는 행동 자체가 기록이다(버튼을 눌러야
// 생기는 다른 기록들과 다르다) — 그래서 글 상세 화면이 렌더링될 때 바로
// 적립한다. 게시됨(PUBLISHED) 상태인 글만, 그리고 작성자 본인이 자기
// 글을 보는 건 세지 않는다(단위 게시 담당자가 자기 단위 글을 검토차
// 열어 보는 것도 마찬가지 — 열람 "참여"가 아니라 업무다). 계정당 글
// 하나에 최대 한 건이라 여러 번 다시 열어도 포인트가 늘지 않는다
// (`upsert` — 경쟁 조건에도 안전하다).
export async function recordPostView(accountId: string, post: Pick<MemberPost, "id" | "publicationState" | "authorAccountId">): Promise<void> {
  if (post.publicationState !== "PUBLISHED" || post.authorAccountId === accountId) {
    return;
  }
  await prisma.participationPoint.upsert({
    where: { accountId_postId: { accountId, postId: post.id } },
    create: { accountId, postId: post.id },
    update: {},
  });
}
