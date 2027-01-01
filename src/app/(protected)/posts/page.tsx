import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { getPublishableOrgUnits } from "@/lib/member-post-roles";
import { memberPostVisibilityWhere } from "@/lib/visibility";
import {
  POST_KIND_LABELS,
  POST_PUBLICATION_STATE_BADGE_TONE,
  POST_PUBLICATION_STATE_LABELS,
} from "@/lib/post-labels";
import { orgUnitTone } from "@/lib/org-unit-tone";

export const dynamic = "force-dynamic";

// 공유글 목록 — FR-27. 활동·상담 목록과 같은 원칙: 조회는 로그인한 누구나,
// 작성은 게시 권한이 있는 단위가 하나라도 있는 계정만 할 수 있다.
export default async function PostsPage() {
  const active = await requireActiveSession();
  const [publishableUnits, visibilityWhere] = await Promise.all([
    getPublishableOrgUnits(active.account.id),
    memberPostVisibilityWhere(active.account.id),
  ]);
  const items = await prisma.memberPost.findMany({
    where: { archivedAt: null, ...visibilityWhere },
    include: {
      organizationSubject: { select: { id: true, name: true } },
      _count: { select: { comments: { where: { archivedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const readPoints = await prisma.participationPoint.findMany({
    where: { accountId: active.account.id, postId: { in: items.map((p) => p.id) } },
    select: { postId: true },
  });
  const readPostIds = new Set(readPoints.map((p) => p.postId));

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>공유글</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        활동단위가 조합원에게 공유한 소식·일정을 봅니다.
      </p>
      {publishableUnits.length > 0 && (
        <p>
          <Link href="/posts/new" className="btn-link">
            + 새 글 작성
          </Link>
        </p>
      )}

      {items.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 글이 없습니다.
        </p>
      ) : (
        <section className="card">
          <div className="post-list">
            {items.map((post) => {
              const tone = orgUnitTone(post.organizationSubject.id);
              const isRead = readPostIds.has(post.id);
              const isPublished = post.publicationState === "PUBLISHED";
              return (
                <Link key={post.id} href={`/posts/${post.id}`} className="post-row">
                  <div className="post-row-meta">
                    <span style={{ background: `var(--badge-${tone}-bg)`, color: `var(--badge-${tone}-text)` }} className="badge">
                      {post.organizationSubject.name}
                    </span>
                    <span>{POST_KIND_LABELS[post.kind]}</span>
                    <span>· {(post.startsAt ?? post.occurredAt ?? post.createdAt).toISOString().slice(0, 10)}</span>
                    {post.publicationState !== "PUBLISHED" && (
                      <span className={`badge ${POST_PUBLICATION_STATE_BADGE_TONE[post.publicationState]}`}>
                        {POST_PUBLICATION_STATE_LABELS[post.publicationState]}
                      </span>
                    )}
                  </div>
                  <span className="post-row-title">{post.title}</span>
                  <span className="post-row-excerpt">{post.body}</span>
                  <div className="post-row-foot">
                    {isPublished &&
                      (isRead ? (
                        <span className="read-dot">✓ 읽음</span>
                      ) : (
                        <span>
                          <span className="unread-dot" />새 소식
                        </span>
                      ))}
                    <span>댓글 {post._count.comments}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </section>
  );
}
