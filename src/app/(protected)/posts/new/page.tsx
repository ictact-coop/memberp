import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { getPublishableOrgUnits } from "@/lib/member-post-roles";
import { POST_KIND_LABELS } from "@/lib/post-labels";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";
import { activityVisibilityWhere } from "@/lib/visibility";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "제목·내용·유형·게시 단위를 모두 입력하세요.",
  forbidden: "그 단위에 게시할 권한이 없습니다.",
  invalid_org_unit: "선택한 게시 단위를 확인할 수 없습니다.",
  invalid_activity: "선택한 관련 활동을 확인할 수 없습니다.",
  missing_schedule: "일정 유형은 시작일을 입력해야 합니다.",
  invalid_dates: "종료일은 시작일보다 빠를 수 없습니다.",
};

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

// 새 공유글 작성 — FR-27. v1.1 §4.1 "최소 입력 폼"의 최소 필드만 받는다 —
// 1~2분 안에 쓸 수 있어야 한다는 요청이라, 상세 글 확장·활동 연결 없는
// 게시·댓글 같은 건 여기 들어가지 않는다.
export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { error } = await searchParams;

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
      <h1 style={{ fontSize: 20 }}>새 글 작성</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      {orgUnits.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
          게시할 수 있는 단위가 없습니다. 운영진에게 게시 권한을 요청하세요(
          <Link href="/admin/roles">역할 관리</Link>에서 기구 범위로 부여).
        </p>
      ) : (
        <form method="POST" action="/api/posts/create" className="card">
          <label htmlFor="kind" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            유형
          </label>
          <select
            id="kind"
            name="kind"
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
            defaultValue={orgUnits.length === 1 ? (orgUnits[0]?.id ?? "") : ""}
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          >
            {orgUnits.length > 1 && <option value="">선택하세요</option>}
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
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="occurredAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            실제 발생일 (선택)
          </label>
          <input
            id="occurredAt"
            name="occurredAt"
            type="date"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="startsAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            일정 시작일 (유형이 "일정"이면 필수)
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="date"
            defaultValue={todayInputValue()}
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="endsAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            일정 종료일 (선택)
          </label>
          <input
            id="endsAt"
            name="endsAt"
            type="date"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="location" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            장소 또는 참여 방법 (선택)
          </label>
          <input
            id="location"
            name="location"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="sourceUrl" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            자료 링크 (선택)
          </label>
          <input
            id="sourceUrl"
            name="sourceUrl"
            type="url"
            placeholder="https://"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="relatedActivityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            관련 활동 (선택)
          </label>
          <select
            id="relatedActivityId"
            name="relatedActivityId"
            defaultValue=""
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
            defaultValue="TEAM"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
          >
            {Object.entries(VISIBILITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              name="intent"
              value="draft"
              style={{ flex: 1, padding: "10px 16px", fontSize: 16 }}
            >
              임시저장
            </button>
            <button
              type="submit"
              name="intent"
              value="publish"
              style={{ flex: 1, padding: "10px 16px", fontSize: 16, fontWeight: 700 }}
            >
              조합원에게 게시
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
