import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DECISION_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "안건·결정문·결정일을 모두 입력하세요.",
  invalid_body: "선택한 결정 주체를 확인할 수 없습니다.",
  meeting_required: "회의를 선택하세요.",
  invalid_activity: "선택한 회의를 확인할 수 없습니다. 그 활동이 회의로 분류돼 있는지 확인하세요.",
};

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

// 새 회의·결정 등록 — FR-15. 모든 결정은 회의(domain="ACTIVITY_MEETING" 분류가
// 붙은 활동)와 반드시 연결돼야 한다(회의 분류 라운드) — "관련 활동(선택)"
// 이었던 필드를 "회의"로 좁히고 필수로 바꿨다. 회의 분류는 활동 상세의
// "회의" 절에서 붙인다.
export default async function NewDecisionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(DECISION_ROLES);
  const { error } = await searchParams;

  const [decisionBodies, meetings] = await Promise.all([
    prisma.subject.findMany({
      where: { archivedAt: null, type: { not: "PERSON" } },
      orderBy: { name: "asc" },
      select: { id: true, displayId: true, name: true },
    }),
    prisma.activity.findMany({
      where: {
        archivedAt: null,
        supersededByActivityId: null,
        classifications: { some: { classification: { domain: "ACTIVITY_MEETING", active: true } } },
      },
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

      {meetings.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
          회의로 분류된 활동이 없어 결정을 등록할 수 없습니다. 먼저{" "}
          <Link href="/activities/new">활동을 등록</Link>하고 그 상세 화면의 "회의" 절에서 회의로
          분류하세요.
        </p>
      ) : (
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
            회의
          </label>
          <select
            id="activityId"
            name="activityId"
            required
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
          >
            <option value="">선택하세요</option>
            {meetings.map((meeting) => (
              <option key={meeting.id} value={meeting.id}>
                {meeting.displayId} · {meeting.title}
              </option>
            ))}
          </select>

          <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
            등록
          </button>
        </form>
      )}
    </section>
  );
}
