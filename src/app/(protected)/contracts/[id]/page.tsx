import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";
import { INVOICE_STATUS_BADGE_TONE, INVOICE_STATUS_LABELS } from "@/lib/invoice-labels";
import {
  APPROVER_ACTIONS,
  INVOICE_TRANSITION_LABELS,
  PREPARER_ACTIONS,
  availableInvoiceTransitions,
} from "@/lib/invoice-status";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "이 청구를 처리할 권한이 없습니다(작성자 또는 승인자만 가능).",
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  reason_required: "사유를 입력해야 합니다.",
  invalid_invoice: "금액·기한을 올바르게 입력하세요.",
  invalid_amount: "청구금액을 0 이상의 숫자로 입력하세요.",
  missing_approver: "승인자를 선택하세요.",
  self_approver: "본인을 승인자로 지정할 수 없습니다.",
  invalid_approver: "선택한 승인자는 재무 담당 역할이 아닙니다.",
};

// 계약 상세 — FR-19. 계약금액·청구금액·잔액을 구별해 보여주고(핵심 검수
// 기준), 그 계약에 딸린 청구서를 등록·승인·반려·취소한다.
export default async function ContractDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireRole(FINANCE_ROLES);
  const { id } = await params;
  const { error } = await searchParams;

  const contract = await prisma.contract.findUnique({
    where: { id },
    include: {
      counterpartSubject: { select: { id: true, displayId: true, name: true } },
      activity: { select: { id: true, displayId: true, title: true } },
      invoices: {
        include: { allocations: { where: { status: "ACTIVE" }, select: { amount: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!contract) {
    notFound();
  }

  const accountIds = Array.from(
    new Set(contract.invoices.flatMap((inv) => [inv.preparedByAccountId, inv.approverAccountId])),
  );
  const [accounts, financeGrants] = await Promise.all([
    accountIds.length > 0
      ? prisma.account.findMany({ where: { id: { in: accountIds } }, select: { id: true, email: true, phone: true } })
      : Promise.resolve([]),
    prisma.permissionGrant.findMany({
      where: {
        role: { in: FINANCE_ROLES },
        startDate: { lte: new Date() },
        OR: [{ endDate: null }, { endDate: { gte: new Date() } }],
      },
      include: { account: { select: { id: true, email: true, phone: true } } },
    }),
  ]);
  const accountLabelById = new Map(accounts.map((a) => [a.id, a.email ?? a.phone ?? a.id]));
  const financeAccounts = Array.from(
    new Map(
      financeGrants
        .filter((g) => g.accountId !== active.account.id)
        .map((g) => [g.account.id, g.account]),
    ).values(),
  );

  const invoicedTotal = contract.invoices
    .filter((inv) => inv.status !== "REJECTED" && inv.status !== "CANCELLED")
    .reduce((sum, inv) => sum + Number(inv.amount), 0);
  const remaining = Number(contract.contractAmount) - invoicedTotal;

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/contracts">계약 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{contract.title}</h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px" }}>
          {contract.displayId} · 상대방: {contract.counterpartSubject.displayId} · {contract.counterpartSubject.name}
        </p>
        <dl style={{ margin: 0, fontSize: 14 }}>
          <dt style={{ display: "inline", fontWeight: 600 }}>계약금액</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
            {Number(contract.contractAmount).toLocaleString("ko-KR")}원
          </dd>
          <br />
          <dt style={{ display: "inline", fontWeight: 600 }}>청구 누계(반려·취소 제외)</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{invoicedTotal.toLocaleString("ko-KR")}원</dd>
          <br />
          <dt style={{ display: "inline", fontWeight: 600 }}>잔액</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{remaining.toLocaleString("ko-KR")}원</dd>
          {(contract.startDate || contract.endDate) && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600 }}>계약 기간</dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {contract.startDate ? contract.startDate.toISOString().slice(0, 10) : "미정"} ~{" "}
                {contract.endDate ? contract.endDate.toISOString().slice(0, 10) : "미정"}
              </dd>
            </>
          )}
        </dl>
        {contract.activity && (
          <p style={{ fontSize: 13, marginTop: 12, marginBottom: 0 }}>
            관련 활동:{" "}
            <Link href={`/activities/${contract.activity.id}`}>
              {contract.activity.displayId} · {contract.activity.title}
            </Link>
          </p>
        )}
        {contract.note && <p style={{ fontSize: 13, marginTop: 8, marginBottom: 0 }}>{contract.note}</p>}
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>청구 ({contract.invoices.length})</h2>
      {contract.invoices.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>등록된 청구가 없습니다.</p>
      ) : (
        <ul className="card-list">
          {contract.invoices.map((invoice) => {
            const transitions = availableInvoiceTransitions(invoice.status).filter((action) =>
              PREPARER_ACTIONS.includes(action)
                ? invoice.preparedByAccountId === active.account.id
                : APPROVER_ACTIONS.includes(action) && invoice.approverAccountId === active.account.id,
            );
            return (
              <li key={invoice.id} className="card">
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{invoice.displayId}</div>
                <div style={{ fontWeight: 600, margin: "2px 0" }}>
                  {Number(invoice.amount).toLocaleString("ko-KR")}원{" "}
                  <span className={`badge ${INVOICE_STATUS_BADGE_TONE[invoice.status]}`}>
                    {INVOICE_STATUS_LABELS[invoice.status]}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  기한: {invoice.dueDate.toISOString().slice(0, 10)} · 작성:{" "}
                  {accountLabelById.get(invoice.preparedByAccountId) ?? "알 수 없음"} · 승인자:{" "}
                  {accountLabelById.get(invoice.approverAccountId) ?? "알 수 없음"}
                </div>
                {invoice.status === "CONFIRMED" &&
                  (() => {
                    const paidTotal = invoice.allocations.reduce((sum, a) => sum + Number(a.amount), 0);
                    return (
                      <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                        수납 {paidTotal.toLocaleString("ko-KR")}원 / {Number(invoice.amount).toLocaleString("ko-KR")}
                        원
                        {paidTotal >= Number(invoice.amount) ? " (완납)" : ""}
                      </div>
                    );
                  })()}
                {invoice.rejectReason && (
                  <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
                    반려 사유: {invoice.rejectReason}
                  </p>
                )}
                {invoice.cancelReason && (
                  <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
                    취소 사유: {invoice.cancelReason}
                  </p>
                )}
                {transitions.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                    {transitions.map((transitionAction) => (
                      <form key={transitionAction} method="POST" action={`/api/invoices/${invoice.id}/transition`}>
                        <input type="hidden" name="action" value={transitionAction} />
                        {(transitionAction === "reject" || transitionAction === "cancel") && (
                          <input
                            type="text"
                            name="reason"
                            placeholder="사유"
                            required
                            style={{ fontSize: 12, padding: "2px 6px", marginRight: 4 }}
                          />
                        )}
                        <button type="submit" style={{ fontSize: 12, padding: "2px 8px" }}>
                          {INVOICE_TRANSITION_LABELS[transitionAction]}
                        </button>
                      </form>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>새 청구 등록</h2>
      <form method="POST" action={`/api/contracts/${contract.id}/invoices/create`} className="card">
        <label htmlFor="amount" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          청구금액(원)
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

        <label htmlFor="dueDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          납부 기한
        </label>
        <input
          id="dueDate"
          name="dueDate"
          type="date"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="approverAccountId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          승인자
        </label>
        <select
          id="approverAccountId"
          name="approverAccountId"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택하세요</option>
          {financeAccounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.email ?? account.phone}
            </option>
          ))}
        </select>
        {financeAccounts.length === 0 && (
          <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            본인 외에 재무 담당 역할을 가진 계정이 없어 청구를 등록할 수 없습니다. 관리자에게 역할 부여를
            요청하세요.
          </p>
        )}

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }} disabled={financeAccounts.length === 0}>
          청구 등록
        </button>
      </form>
    </section>
  );
}
