import { RESOURCE_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "자원 이름을 입력하세요.",
};

// 새 자원 등록 — FR-21. 등록 시점엔 항상 보유(AVAILABLE) 상태다.
export default async function NewResourcePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(RESOURCE_ROLES);
  const { error } = await searchParams;

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 자원 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/resources/create" className="card">
        <label htmlFor="name" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          이름
        </label>
        <input
          id="name"
          name="name"
          required
          placeholder="예: 빔프로젝터, 행사용 테이블 4개 세트"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="description" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          설명·사양(선택)
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="acquiredAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          확보일(선택)
        </label>
        <input
          id="acquiredAt"
          name="acquiredAt"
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
