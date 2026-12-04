import { prisma } from "@/lib/prisma";
import { DECISION_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "안건·결정문·결정일을 모두 입력하세요.",
  invalid_body: "선택한 결정 주체를 확인할 수 없습니다.",
  invalid_activity: "선택한 관련 활동을 확인할 수 없습니다.",
};

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

// 새 회의·결정 등록 — FR-15.
export default async function NewDecisionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(DECISION_ROLES);
  const { error } = await searchParams;

  const [decisionBodies, activities] = await Promise.all([
    prisma.subject.findMany({
      where: { archivedAt: null, type: { not: "PERSON" } },
      orderBy: { name: "asc" },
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
      <h1 style={{ fontSize: 20 }}>새 결정 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/decisions/create" className="card">
        <label htmlFor="agenda" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          안건
        </label>
        <input
          id="agenda"
          name="agenda"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="resolution" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          결정문
        </label>
        <textarea
          id="resolution"
          name="resolution"
          required
          rows={4}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="basis" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          근거(선택)
        </label>
        <textarea
          id="basis"
          name="basis"
          rows={2}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="decisionBodySubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          결정 주체(선택)
        </label>
        <select
          id="decisionBodySubjectId"
          name="decisionBodySubjectId"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">미지정</option>
          {decisionBodies.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.displayId} · {subject.name}
            </option>
          ))}
        </select>

        <label htmlFor="decidedAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          결정일
        </label>
        <input
          id="decidedAt"
          name="decidedAt"
          type="date"
          required
          defaultValue={todayInputValue()}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="activityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          관련 활동(선택)
        </label>
        <select
          id="activityId"
          name="activityId"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        >
          <option value="">특정 활동 없음(조합 전체 결정 등)</option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.displayId} · {activity.title}
            </option>
          ))}
        </select>

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          등록
        </button>
      </form>
    </section>
  );
}
