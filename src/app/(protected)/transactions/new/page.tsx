import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";
import { TRANSACTION_DIRECTION_LABELS } from "@/lib/transaction-labels";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "방향·금액·발생일을 모두 입력하세요.",
  invalid_amount: "금액을 0 이상의 숫자로 입력하세요.",
};

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

// 새 거래(입출금) 등록 — FR-20.
export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(FINANCE_ROLES);
  const { error } = await searchParams;

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 거래 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/transactions/create" className="card">
        <label htmlFor="direction" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          방향
        </label>
        <select
          id="direction"
          name="direction"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {Object.entries(TRANSACTION_DIRECTION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="amount" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          금액(원)
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          min="0"
          step="0.01"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="occurredAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          발생일
        </label>
        <input
          id="occurredAt"
          name="occurredAt"
          type="date"
          required
          defaultValue={todayInputValue()}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="method" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          수단(선택)
        </label>
        <input
          id="method"
          name="method"
          placeholder="예: 계좌이체, 현금"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="externalReference" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          외부 회계 참조(선택)
        </label>
        <input
          id="externalReference"
          name="externalReference"
          placeholder="예: 기존 회계 시스템 전표번호"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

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
