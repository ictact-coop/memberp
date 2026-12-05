import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";
import { TRANSACTION_DIRECTION_LABELS } from "@/lib/transaction-labels";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "청구·금액을 올바르게 입력하세요.",
  invalid_amount: "배분 금액을 0보다 큰 숫자로 입력하세요.",
  invalid_invoice: "선택한 청구를 확인할 수 없습니다.",
  invoice_not_confirmed: "승인된(확정된) 청구에만 배분할 수 있습니다.",
  exceeds_invoice: "그 청구의 남은 금액보다 많이 배분할 수 없습니다.",
  exceeds_transaction: "이 거래의 남은 금액보다 많이 배분할 수 없습니다.",
  invalid_transition: "이미 취소된 배분입니다.",
  reason_required: "취소 사유를 입력해야 합니다.",
};

// 거래 상세 — FR-20. "분할 수납·다건 배분"(핵심 검수 기준)을 이 화면에서
// 처리한다: 거래 금액 중 아직 배분되지 않은 만큼을, 승인된 청구 하나에
// 얼마씩 배분할지 등록한다.
export default async function TransactionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(FINANCE_ROLES);
  const { id } = await params;
  const { error } = await searchParams;

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      allocations: {
        include: { invoice: { include: { contract: { select: { title: true } } } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!transaction) {
    notFound();
  }

  const allocatedTotal = transaction.allocations
    .filter((a) => a.status === "ACTIVE")
    .reduce((sum, a) => sum + Number(a.amount), 0);
  const remaining = Number(transaction.amount) - allocatedTotal;

  // 배분 대상 후보: 승인된(CONFIRMED) 청구만, 그 청구의 남은(미수납) 금액도
  // 함께 보여준다.
  const confirmedInvoices = await prisma.invoice.findMany({
    where: { status: "CONFIRMED" },
    include: {
      contract: { select: { title: true } },
      allocations: { where: { status: "ACTIVE" }, select: { amount: true } },
    },
    orderBy: { dueDate: "asc" },
    take: 200,
  });

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/transactions">거래 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>
        {TRANSACTION_DIRECTION_LABELS[transaction.direction]} {Number(transaction.amount).toLocaleString("ko-KR")}원
      </h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px" }}>
          {transaction.displayId} · 발생일 {transaction.occurredAt.toISOString().slice(0, 10)}
          {transaction.method && ` · ${transaction.method}`}
        </p>
        <dl style={{ margin: 0, fontSize: 14 }}>
          <dt style={{ display: "inline", fontWeight: 600 }}>배분됨</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{allocatedTotal.toLocaleString("ko-KR")}원</dd>
          <br />
          <dt style={{ display: "inline", fontWeight: 600 }}>미배분 잔액</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{remaining.toLocaleString("ko-KR")}원</dd>
        </dl>
        {transaction.externalReference && (
          <p style={{ fontSize: 13, marginTop: 8, marginBottom: 0 }}>
            외부 회계 참조: {transaction.externalReference}
          </p>
        )}
        {transaction.note && <p style={{ fontSize: 13, marginTop: 8, marginBottom: 0 }}>{transaction.note}</p>}
        <p style={{ marginTop: 12, marginBottom: 0 }}>
          {transaction.reconciledAt ? (
            <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
              대사 완료 ({transaction.reconciledAt.toISOString().slice(0, 10)})
            </span>
          ) : (
            <form method="POST" action={`/api/transactions/${transaction.id}/reconcile`}>
              <button type="submit" style={{ fontSize: 13, padding: "4px 10px" }}>
                대사 완료 처리
              </button>
            </form>
          )}
        </p>
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>배분 ({transaction.allocations.length})</h2>
      {transaction.allocations.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>등록된 배분이 없습니다.</p>
      ) : (
        <ul className="card-list">
          {transaction.allocations.map((allocation) => (
            <li key={allocation.id} className="card">
              <div style={{ fontWeight: 600, margin: "0 0 2px" }}>
                {Number(allocation.amount).toLocaleString("ko-KR")}원 →{" "}
                <Link href={`/contracts/${allocation.invoice.contractId}`}>
                  {allocation.invoice.displayId} · {allocation.invoice.contract.title}
                </Link>
                {allocation.status === "REVERSED" && (
                  <span className="badge badge-gray" style={{ marginLeft: 6 }}>
                    취소됨
                  </span>
                )}
              </div>
              {allocation.reversalReason && (
                <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
                  취소 사유: {allocation.reversalReason}
                </p>
              )}
              {allocation.status === "ACTIVE" && (
                <form method="POST" action={`/api/allocations/${allocation.id}/reverse`} style={{ marginTop: 8 }}>
                  <input
                    type="text"
                    name="reason"
                    placeholder="취소·환급 사유"
                    required
                    style={{ fontSize: 12, padding: "2px 6px", marginRight: 4 }}
                  />
                  <button type="submit" style={{ fontSize: 12, padding: "2px 8px" }}>
                    취소
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>새 배분 등록</h2>
          <form method="POST" action={`/api/transactions/${transaction.id}/allocations/create`} className="card">
            <label htmlFor="invoiceId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              청구
            </label>
            <select
              id="invoiceId"
              name="invoiceId"
              required
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
            >
              <option value="">선택하세요</option>
              {confirmedInvoices.map((invoice) => {
                const invoiceAllocated = invoice.allocations.reduce((sum, a) => sum + Number(a.amount), 0);
                const invoiceRemaining = Number(invoice.amount) - invoiceAllocated;
                return (
                  <option key={invoice.id} value={invoice.id} disabled={invoiceRemaining <= 0}>
                    {invoice.displayId} · {invoice.contract.title} · 남은 금액{" "}
                    {invoiceRemaining.toLocaleString("ko-KR")}원
                  </option>
                );
              })}
            </select>

            <label htmlFor="amount" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              배분 금액(원)
            </label>
            <input
              id="amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
            />

            <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
              배분 등록
            </button>
          </form>
        </>
      )}
    </section>
  );
}
