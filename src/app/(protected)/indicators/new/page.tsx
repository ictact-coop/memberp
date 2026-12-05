import { INDICATOR_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "코드·이름·산식·단위를 모두 입력하세요.",
  duplicate: "같은 코드의 지표가 이미 있습니다.",
};

// 새 지표 정의 등록 — FR-18.
export default async function NewIndicatorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(INDICATOR_ROLES);
  const { error } = await searchParams;

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 지표 정의 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/indicators/create" className="card">
        <label htmlFor="code" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          코드(영문)
        </label>
        <input
          id="code"
          name="code"
          required
          placeholder="예: VOLUNTEER_HOURS"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="name" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          이름
        </label>
        <input
          id="name"
          name="name"
          required
          placeholder="예: 자원활동 시간"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="formula" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          산식·집계 기준
        </label>
        <textarea
          id="formula"
          name="formula"
          required
          rows={3}
          placeholder="예: 확인된 무급 기여시간의 합계"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="unit" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          단위
        </label>
        <input
          id="unit"
          name="unit"
          required
          placeholder="예: 시간, 명, %, 건"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        />

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          등록
        </button>
      </form>
    </section>
  );
}
