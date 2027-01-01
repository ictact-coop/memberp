import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit, getPublishableOrgUnits } from "@/lib/member-post-roles";
import { memberPostVisibilityWhere, activityVisibilityWhere } from "@/lib/visibility";
import { POST_KIND_LABELS } from "@/lib/post-labels";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "제목·내용·유형·게시 단위를 모두 입력하세요.",
  forbidden: "그 단위에 게시할 권한이 없습니다.",
  invalid_org_unit: "선택한 게시 단위를 확인할 수 없습니다.",
  invalid_activity: "선택한 관련 활동을 확인할 수 없습니다.",
  missing_schedule: "일정 유형은 시작일을 입력해야 합니다.",
  invalid_dates: "종료일은 시작일보다 빠를 수 없습니다.",
};

function toDateInputValue(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

// 공유글 수정 — FR-27. 작성 화면과 같은 필드를 고친다. 작성자 본인이거나
// 그 단위에 게시 권한이 있는 사람만 들어올 수 있고, 철회된 글은 잠긴다.
export default async function EditPostPage({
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
  const post = await prisma.memberPost.findFirst({ where: { id, ...visibilityWhere } });
  if (!post) {
    notFound();
  }

  const isAuthor = post.authorAccountId === active.account.id;
  if (!isAuthor && !(await canPublishForOrgUnit(active.account.id, post.organizationSubjectId))) {
    redirect(`/posts/${id}?error=forbidden`);
  }
  if (post.publicationState === "WITHDRAWN") {
    redirect(`/posts/${id}?error=locked`);
  }

  const [orgUnits, activityVisibility] = await Promise.all([
    getPublishableOrgUnits(active.account.id),
    activityVisibilityWhere(active.account.id),
  ]);
  const activities = await prisma.activity.findMany({
    where: { archivedAt: null, supersededByActivityId: null, ...activityVisibility },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, title: true },
  });

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>글 수정</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action={`/api/posts/${post.id}/update`} className="card">
        <label htmlFor="kind" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          유형
        </label>
        <select
          id="kind"
          name="kind"
          defaultValue={post.kind}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {Object.entries(POST_KIND_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="organizationSubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          게시 단위
        </label>
        <select
          id="organizationSubjectId"
          name="organizationSubjectId"
          defaultValue={post.organizationSubjectId}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {orgUnits.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.displayId} · {unit.name}
            </option>
          ))}
        </select>

        <label htmlFor="title" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          제목
        </label>
        <input
          id="title"
          name="title"
          required
          defaultValue={post.title}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="body" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          내용·요약
        </label>
        <textarea
          id="body"
          name="body"
          rows={4}
          required
          defaultValue={post.body}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="occurredAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          실제 발생일 (선택)
        </label>
        <input
          id="occurredAt"
          name="occurredAt"
          type="date"
          defaultValue={toDateInputValue(post.occurredAt)}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="startsAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          일정 시작일 (유형이 "일정"이면 필수)
        </label>
        <input
          id="startsAt"
          name="startsAt"
          type="date"
          defaultValue={toDateInputValue(post.startsAt)}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="endsAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          일정 종료일 (선택)
        </label>
        <input
          id="endsAt"
          name="endsAt"
          type="date"
          defaultValue={toDateInputValue(post.endsAt)}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="location" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          장소 또는 참여 방법 (선택)
        </label>
        <input
          id="location"
          name="location"
          defaultValue={post.location ?? ""}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="sourceUrl" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          자료 링크 (선택)
        </label>
        <input
          id="sourceUrl"
          name="sourceUrl"
          type="url"
          defaultValue={post.sourceUrl ?? ""}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="relatedActivityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          관련 활동 (선택)
        </label>
        <select
          id="relatedActivityId"
          name="relatedActivityId"
          defaultValue={post.relatedActivityId ?? ""}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택 안 함</option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.title}
            </option>
          ))}
        </select>

        <label htmlFor="audience" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          공개 범위
        </label>
        <select
          id="audience"
          name="audience"
          defaultValue={post.audience}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        >
          {Object.entries(VISIBILITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          저장
        </button>
      </form>
    </section>
  );
}
