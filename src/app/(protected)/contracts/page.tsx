import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { FINANCE_ROLES, requireRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

// 계약 목록 — FR-19. 금전 정보라 다른 R2/R3 목록과 달리 조회 자체도
// FINANCE_ROLES로 제한한다(역할표 "상담·개인 기록 접근은 별도 권한"과
// 같은 원칙).
export default async function ContractsPage() {
  await requireRole(FINANCE_ROLES);

  const contracts = await prisma.contract.findMany({
    include: {
      counterpartSubject: { select: { name: true } },
      activity: { select: { id: true, displayId: true, title: true } },
      invoices: { select: { amount: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>계약·청구</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        계약금액·청구금액·잔액을 봅니다.
      </p>
      <p>
        <Link href="/contracts/new" className="btn-link">
          새 계약 등록 →
        </Link>
      </p>

      {contracts.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 계약이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {contracts.map((contract) => {
            const invoicedTotal = contract.invoices
              .filter((inv) => inv.status !== "REJECTED" && inv.status !== "CANCELLED")
              .reduce((sum, inv) => sum + Number(inv.amount), 0);
            const remaining = Number(contract.contractAmount) - invoicedTotal;
            return (
              <li key={contract.id} className="card">
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  {contract.displayId} · {contract.counterpartSubject.name}
                </div>
                <div style={{ fontWeight: 600, margin: "2px 0" }}>
                  <Link href={`/contracts/${contract.id}`}>{contract.title}</Link>
                </div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  계약금액 {Number(contract.contractAmount).toLocaleString("ko-KR")}원 · 청구
                  {invoicedTotal.toLocaleString("ko-KR")}원 · 잔액 {remaining.toLocaleString("ko-KR")}원
                  {contract.activity && (
                    <>
                      {" · "}
                      <Link href={`/activities/${contract.activity.id}`}>{contract.activity.title}</Link>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
