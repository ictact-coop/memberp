import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";
import { TRANSACTION_DIRECTION_LABELS } from "@/lib/transaction-labels";

export const dynamic = "force-dynamic";

// 거래(입출금) 목록 — FR-20. 계약·청구와 같은 원칙으로 조회·관리 모두
// FINANCE_ROLES로 제한한다(금전 정보).
export default async function TransactionsPage() {
  await requireRole(FINANCE_ROLES);

  const transactions = await prisma.transaction.findMany({
    include: { allocations: { where: { status: "ACTIVE" }, select: { amount: true } } },
    orderBy: { occurredAt: "desc" },
    take: 100,
  });

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>거래(입출금)</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        실제로 들어오거나 나간 돈과, 그 돈을 청구에 배분한 현황을 봅니다.
      </p>
      <p>
        <Link href="/transactions/new" className="btn-link">
          새 거래 등록 →
        </Link>
      </p>

      {transactions.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 거래가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {transactions.map((transaction) => {
            const allocated = transaction.allocations.reduce((sum, a) => sum + Number(a.amount), 0);
            const remaining = Number(transaction.amount) - allocated;
            return (
              <li key={transaction.id} className="card">
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  {transaction.displayId} · {transaction.occurredAt.toISOString().slice(0, 10)}
                  {transaction.reconciledAt && " · 대사 완료"}
                </div>
                <div style={{ fontWeight: 600, margin: "2px 0" }}>
                  <Link href={`/transactions/${transaction.id}`}>
                    {TRANSACTION_DIRECTION_LABELS[transaction.direction]}{" "}
                    {Number(transaction.amount).toLocaleString("ko-KR")}원
                  </Link>
                </div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  배분 {allocated.toLocaleString("ko-KR")}원 · 미배분 잔액 {remaining.toLocaleString("ko-KR")}원
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
