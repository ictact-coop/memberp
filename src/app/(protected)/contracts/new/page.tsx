import { prisma } from "@/lib/prisma";
import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "상대방·제목·계약금액을 모두 입력하세요.",
  invalid_amount: "계약금액을 0 이상의 숫자로 입력하세요.",
  invalid_counterpart: "선택한 상대방을 확인할 수 없습니다.",
  invalid_dates: "종료일은 시작일보다 빠를 수 없습니다.",
  invalid_activity: "선택한 관련 활동을 확인할 수 없습니다.",
};

// 새 계약 등록 — FR-19.
export default async function NewContractPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(FINANCE_ROLES);
  const { error } = await searchParams;

  const [counterparts, activities] = await Promise.all([
    prisma.subject.findMany({
      where: { archivedAt: null },
      orderBy: { name: "asc" },
      take: 300,
      select: { id: true, displayId: true, name: true },
    }),
    prisma.activity.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, displayId: true, title: true },
    }),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 계약 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/contracts/create" className="card">
        <label htmlFor="counterpartSubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          상대방
        </label>
        <select
          id="counterpartSubjectId"
          name="counterpartSubjectId"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택하세요</option>
          {counterparts.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.displayId} · {subject.name}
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
          placeholder="예: 2027년 1분기 강사료 계약"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="contractAmount" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          계약금액(원)
        </label>
        <input
          id="contractAmount"
          name="contractAmount"
          type="number"
          min="0"
          step="0.01"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <label htmlFor="startDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              계약 시작일(선택)
            </label>
            <input id="startDate" name="startDate" type="date" style={{ width: "100%", padding: 10, fontSize: 16 }} />
          </div>
          <div style={{ flex: 1 }}>
            <label htmlFor="endDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              계약 종료일(선택)
            </label>
            <input id="endDate" name="endDate" type="date" style={{ width: "100%", padding: 10, fontSize: 16 }} />
          </div>
        </div>

        <label htmlFor="activityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          관련 활동(선택)
        </label>
        <select
          id="activityId"
          name="activityId"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">특정 활동 없음</option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.displayId} · {activity.title}
            </option>
          ))}
        </select>

        <label htmlFor="note" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          메모(선택)
        </label>
        <textarea
          id="note"
          name="note"
          rows={2}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        />

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          등록
        </button>
      </form>
    </section>
  );
}
