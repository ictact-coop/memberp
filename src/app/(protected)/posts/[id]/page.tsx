import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";
import { memberPostVisibilityWhere } from "@/lib/visibility";
import { recordPostView } from "@/lib/participation-points";
import {
  POST_EVENT_STATUS_BADGE_TONE,
  POST_EVENT_STATUS_LABELS,
  POST_KIND_LABELS,
  POST_PUBLICATION_STATE_BADGE_TONE,
  POST_PUBLICATION_STATE_LABELS,
} from "@/lib/post-labels";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";
import { orgUnitTone } from "@/lib/org-unit-tone";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "그 단위에 게시 권한이 있는 사람만 처리할 수 있습니다.",
  locked: "철회된 글은 더 처리할 수 없습니다.",
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  invalid_comment: "댓글 내용을 입력하세요.",
};

function formatDateTime(date: Date): string {
  return date.toISOString().slice(0, 16).replace("T", " ");
}

// 공유글 상세 — FR-27. 게시·철회 처리를 여기서 한다(편집은
// /posts/[id]/edit).
export default async function PostDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { id } = await params;
  const { error } = await searchParams;

  const visibilityWhere = await memberPostVisibilityWhere(active.account.id);
  const post = await prisma.memberPost.findFirst({
    where: { id, ...visibilityWhere },
    include: {
      organizationSubject: { select: { id: true, displayId: true, name: true } },
      relatedActivity: { select: { id: true, displayId: true, title: true } },
    },
  });
  if (!post) {
    notFound();
  }

  await recordPostView(active.account.id, post);

  const isAuthor = post.authorAccountId === active.account.id;
  const canManage = isAuthor || (await canPublishForOrgUnit(active.account.id, post.organizationSubjectId));

  const comments = await prisma.memberComment.findMany({
    where: { postId: post.id, archivedAt: null },
    orderBy: { createdAt: "asc" },
  });
  const commentAuthorIds = Array.from(new Set(comments.map((c) => c.authorAccountId)));
  const commentAuthors = await prisma.account.findMany({
    where: { id: { in: commentAuthorIds } },
    select: { id: true, email: true, subject: { select: { name: true } } },
  });
  const authorNameById = new Map(
    commentAuthors.map((a) => [a.id, a.subject?.name ?? a.email ?? "알 수 없음"]),
  );
  const canModerateComments = await canPublishForOrgUnit(active.account.id, post.organizationSubjectId);
  const tone = orgUnitTone(post.organizationSubject.id);
  const wasCounted = post.publicationState === "PUBLISHED" && post.authorAccountId !== active.account.id;

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/posts">공유글 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{post.title}</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <div className="card">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          <span className="badge" style={{ background: `var(--badge-${tone}-bg)`, color: `var(--badge-${tone}-text)` }}>
            {post.organizationSubject.name}
          </span>
          <span className="badge badge-gray">{POST_KIND_LABELS[post.kind]}</span>
          <span className={`badge ${POST_PUBLICATION_STATE_BADGE_TONE[post.publicationState]}`}>
            {POST_PUBLICATION_STATE_LABELS[post.publicationState]}
          </span>
          <span className="badge badge-gray">{VISIBILITY_LABELS[post.audience]}</span>
          {post.eventStatus && (
            <span className={`badge ${POST_EVENT_STATUS_BADGE_TONE[post.eventStatus]}`}>
              {POST_EVENT_STATUS_LABELS[post.eventStatus]}
            </span>
          )}
        </div>

        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px", fontSize: 13 }}>
          {post.displayId} ·{" "}
          <Link href={`/org-units/${post.organizationSubject.id}`}>{post.organizationSubject.name}</Link>
          {post.occurredAt && ` · 실제 발생일 ${post.occurredAt.toISOString().slice(0, 10)}`}
          {post.startsAt &&
            ` · 일정 ${post.startsAt.toISOString().slice(0, 10)}${
              post.endsAt ? ` ~ ${post.endsAt.toISOString().slice(0, 10)}` : ""
            }`}
        </p>

        <p style={{ whiteSpace: "pre-wrap", margin: "0 0 12px" }}>{post.body}</p>

        {post.location && (
          <p style={{ fontSize: 13, margin: "0 0 6px" }}>장소·참여 방법: {post.location}</p>
        )}
        {post.sourceUrl && (
          <p style={{ fontSize: 13, margin: "0 0 6px" }}>
            자료 링크:{" "}
            <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer">
              {post.sourceUrl}
            </a>
          </p>
        )}
        {post.relatedActivity && (
          <p style={{ fontSize: 13, margin: "0 0 6px" }}>
            관련 활동:{" "}
            <Link href={`/activities/${post.relatedActivity.id}`}>
              {post.relatedActivity.displayId} · {post.relatedActivity.title}
            </Link>
          </p>
        )}
        {post.withdrawnAt && (
          <p style={{ fontSize: 13, color: "var(--color-danger)", margin: "0 0 6px" }}>
            철회됨 ({post.withdrawnAt.toISOString().slice(0, 10)}
            {post.withdrawnReason && ` · 사유: ${post.withdrawnReason}`})
          </p>
        )}

        {wasCounted && <p className="read-banner">✓ 이 소식을 읽은 참여가 기록되었습니다.</p>}
      </div>

      {canManage && post.publicationState !== "WITHDRAWN" && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 20 }}>관리</h2>
          <div className="card">
            <p style={{ marginBottom: 10 }}>
              <Link href={`/posts/${post.id}/edit`} style={{ fontWeight: 600 }}>
                글 수정하기 →
              </Link>
            </p>

            {post.publicationState === "DRAFT" && (
              <form method="POST" action={`/api/posts/${post.id}/publish`} style={{ marginBottom: 10 }}>
                <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                  조합원에게 게시
                </button>
              </form>
            )}

            <form method="POST" action={`/api/posts/${post.id}/withdraw`}>
              <label htmlFor="withdrawnReason" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
                철회 사유(선택)
              </label>
              <input
                id="withdrawnReason"
                name="withdrawnReason"
                style={{ width: "100%", padding: 8, fontSize: 14, marginBottom: 8 }}
              />
              <button type="submit" className="btn-outline" style={{ padding: "8px 14px", fontSize: 14 }}>
                철회
              </button>
            </form>
          </div>
        </>
      )}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>댓글 ({comments.length})</h2>
      {comments.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          아직 댓글이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {comments.map((comment) => (
            <li key={comment.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {authorNameById.get(comment.authorAccountId) ?? "알 수 없음"} ·{" "}
                {formatDateTime(comment.createdAt)}
              </div>
              <p style={{ whiteSpace: "pre-wrap", margin: "4px 0 0" }}>{comment.body}</p>
              {(comment.authorAccountId === active.account.id || canModerateComments) && (
                <form method="POST" action={`/api/comments/${comment.id}/delete`} style={{ marginTop: 6 }}>
                  <button type="submit" className="btn-outline" style={{ fontSize: 12, padding: "4px 10px" }}>
                    삭제
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      <form method="POST" action={`/api/posts/${post.id}/comments/create`} className="card" style={{ marginTop: 12 }}>
        <label htmlFor="body" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
          댓글 작성
        </label>
        <textarea
          id="body"
          name="body"
          rows={3}
          required
          style={{ width: "100%", padding: 8, fontSize: 14, marginBottom: 8 }}
        />
        <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
          댓글 등록
        </button>
      </form>
    </section>
  );
}
