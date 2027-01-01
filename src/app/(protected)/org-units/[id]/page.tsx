import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { orgUnitVisibilityWhere, memberPostVisibilityWhere, activityVisibilityWhere } from "@/lib/visibility";
import {
  POST_KIND_LABELS,
  POST_PUBLICATION_STATE_BADGE_TONE,
  POST_PUBLICATION_STATE_LABELS,
} from "@/lib/post-labels";
import { ACTIVITY_STATUS_BADGE_TONE, ACTIVITY_STATUS_LABELS } from "@/lib/activity-labels";

export const dynamic = "force-dynamic";

// 활동단위 소식 — FR-29. 이 단위가 공개한 공유글(MemberPost)과 이 단위가
// 주관한 활동을 한 화면에 모은다. 둘 다 각자의 가시성 필터(FR-25/FR-27)를
// 그대로 적용한다 — 단위를 볼 수 있다고 그 단위의 비공개 글·활동까지
// 보이는 건 아니다.
export default async function OrgUnitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const active = await requireActiveSession();
  const { id } = await params;

  const orgUnitWhere = await orgUnitVisibilityWhere(active.account.id);
  const orgUnit = await prisma.subject.findFirst({
    where: { id, type: "ORG_UNIT", archivedAt: null, ...orgUnitWhere },
    select: { id: true, displayId: true, name: true, region: true, expertiseTags: true },
  });
  if (!orgUnit) {
    notFound();
  }

  const [postWhere, activityWhere] = await Promise.all([
    memberPostVisibilityWhere(active.account.id),
    activityVisibilityWhere(active.account.id),
  ]);

  const [posts, activities] = await Promise.all([
    prisma.memberPost.findMany({
      where: { archivedAt: null, organizationSubjectId: orgUnit.id, ...postWhere },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.activity.findMany({
      where: {
        archivedAt: null,
        supersededByActivityId: null,
        organizerSubjectId: orgUnit.id,
        ...activityWhere,
      },
      select: { id: true, title: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/org-units">활동단위 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>{orgUnit.name}</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        {orgUnit.displayId}
        {orgUnit.region && ` · ${orgUnit.region}`}
        {orgUnit.expertiseTags.length > 0 && ` · ${orgUnit.expertiseTags.join(", ")}`}
      </p>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>소식</h2>
      {posts.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          아직 공유된 소식이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {posts.map((post) => (
            <li key={post.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {POST_KIND_LABELS[post.kind]}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={`/posts/${post.id}`}>{post.title}</Link>{" "}
                <span className={`badge ${POST_PUBLICATION_STATE_BADGE_TONE[post.publicationState]}`}>
                  {POST_PUBLICATION_STATE_LABELS[post.publicationState]}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>최근 활동</h2>
      {activities.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          이 단위가 주관한 활동이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {activities.map((activity) => (
            <li key={activity.id} className="card">
              <Link href={`/activities/${activity.id}`} style={{ fontWeight: 600 }}>
                {activity.title}
              </Link>{" "}
              <span className={`badge ${ACTIVITY_STATUS_BADGE_TONE[activity.status]}`}>
                {ACTIVITY_STATUS_LABELS[activity.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
