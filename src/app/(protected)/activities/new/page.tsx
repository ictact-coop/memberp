import { prisma } from "@/lib/prisma";
import { ACTIVITY_OPERATIONS_ROLES, requireRole } from "@/lib/auth/roles";
import { MANAGEMENT_TYPE_LABELS, MISSION_LABELS, VISIBILITY_LABELS } from "@/lib/activity-labels";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "활동명을 입력하세요.",
  invalid_manager: "선택한 책임자 계정을 확인할 수 없습니다.",
  invalid_dates: "종료 예정일은 시작 예정일보다 빠를 수 없습니다.",
  invalid_parent: "선택한 상위 활동을 확인할 수 없습니다.",
  invalid_budget: "예산은 0 이상의 숫자여야 합니다.",
};

// 활동 등록 — FR-04. v0.1 A01은 유형·미션(1개 이상)·목적·책임자까지 필수로
// 뒀었지만, "활동명만 필수로 해 달라"는 요청으로 나머지는 전부 선택으로
// 풀었다(v1.1이 강조하는 "1~2분 빠른 기록"과도 맞는 방향). 목적을 비우면
// 빈 문자열로, 책임자를 고르지 않으면 등록한 본인으로, 유형을 유효하지
// 않게 보내면 기본값(ORG_ACTIVITY)으로, 미션은 0개로 저장한다 — DB 칼럼
// 자체는 그대로 NOT NULL이라 값이 아예 없는 게 아니라 "빈 값/기본값"으로
// 채워지는 것이다(자세한 내용은 /api/activities/create 참고). 상위 활동·
// 예산은 원래도 선택 입력이었다.
// YYYY-MM-DD 형식인지만 거칠게 확인한다 — 어차피 <input type="date">의
// 기본값 제안일 뿐이라 틀려도 입력칸이 비거나 무시될 뿐, 실제 저장은
// /api/activities/create가 그 쪽 검증을 그대로 다시 거친다.
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export default async function NewActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; date?: string }>;
}) {
  await requireRole(ACTIVITY_OPERATIONS_ROLES);
  const { error, date } = await searchParams;
  const defaultStartDate = date && DATE_PATTERN.test(date) ? date : undefined;

  const [accounts, activities] = await Promise.all([
    prisma.account.findMany({
      where: { status: "ACTIVE" },
      orderBy: { email: "asc" },
      include: { subject: { select: { name: true } } },
    }),
    prisma.activity.findMany({
      where: { archivedAt: null, supersededByActivityId: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, displayId: true, title: true },
    }),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 활동 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/activities/create" className="card">
        <label htmlFor="title" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          활동명
        </label>
        <input
          id="title"
          name="title"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="managementType" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          유형
        </label>
        <select
          id="managementType"
          name="managementType"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {Object.entries(MANAGEMENT_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="purpose" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          목적·기대 변화 (선택)
        </label>
        <textarea
          id="purpose"
          name="purpose"
          rows={3}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <fieldset style={{ border: "1px solid #e0e0e0", padding: 10, marginBottom: 12 }}>
          <legend style={{ fontSize: 14 }}>미션</legend>
          {Object.entries(MISSION_LABELS).map(([value, label]) => (
            <label key={value} style={{ display: "block", fontSize: 14, padding: "4px 0" }}>
              <input type="checkbox" name="missions" value={value} /> {label}
            </label>
          ))}
        </fieldset>

        <label htmlFor="parentActivityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          상위 활동 (선택)
        </label>
        <select
          id="parentActivityId"
          name="parentActivityId"
          defaultValue=""
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택 안 함</option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.displayId} · {activity.title}
            </option>
          ))}
        </select>

        <label htmlFor="budgetBaseline" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          예산 (선택, 원)
        </label>
        <input
          id="budgetBaseline"
          name="budgetBaseline"
          type="number"
          min="0"
          step="0.01"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="managerAccountId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          책임자 (선택)
        </label>
        <select
          id="managerAccountId"
          name="managerAccountId"
          defaultValue=""
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택 안 함 (등록한 본인이 책임자가 됨)</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.email ?? account.phone} {account.subject?.name ? `(${account.subject.name})` : ""}
            </option>
          ))}
        </select>

        <label htmlFor="visibility" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          공개 범위
        </label>
        <select
          id="visibility"
          name="visibility"
          defaultValue="TEAM"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {Object.entries(VISIBILITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="plannedStartDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          시작 예정일
        </label>
        <input
          id="plannedStartDate"
          name="plannedStartDate"
          type="date"
          defaultValue={defaultStartDate}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="plannedEndDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          종료 예정일
        </label>
        <input
          id="plannedEndDate"
          name="plannedEndDate"
          type="date"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        />

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          등록
        </button>
      </form>
    </section>
  );
}
