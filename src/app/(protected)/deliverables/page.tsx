import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";
import { deliverableVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

// 결과물·지식 목록 — FR-17 + FR-25(가시성 필터 적용 라운드). 활동·결정·자원과
// 같은 원칙으로 조회는 로그인한 누구나, 등록·공개범위 결정은 DELIVERABLE_ROLES만
// 할 수 있다. `deliverableVisibilityWhere`로 실제 visibility 등급에 따른
// 필터를 건다(기본값이 PENDING_REVIEW라 원래 대부분 숨겨져야 하는 데이터였다).
export default async function DeliverablesPage() {
  const active = await requireActiveSession();
  const visibilityWhere = await deliverableVisibilityWhere(active.account.id);
  const [deliverables, canManage] = await Promise.all([
    prisma.deliverable.findMany({
      where: { archivedAt: null, ...visibilityWhere },
      include: {
        typeClassification: { select: { label: true } },
        authorSubject: { select: { name: true } },
        reuses: { select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    hasAnyRole(active.account.id, DELIVERABLE_ROLES),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>결과물·지식</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        활동에서 만들어진 문서·교안·코드·사례 등을 기록하고, 다른 활동에서 재사용된 사례를 봅니다.
      </p>
      {canManage && (
        <p>
          <Link href="/deliverables/new" className="btn-link">
            새 결과물 등록 →
          </Link>
        </p>
      )}

      {deliverables.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 결과물이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {deliverables.map((deliverable) => (
            <li key={deliverable.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {deliverable.displayId} · {deliverable.typeClassification.label} · v{deliverable.version}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={`/deliverables/${deliverable.id}`}>{deliverable.title}</Link>{" "}
                <span className="badge badge-gray">{VISIBILITY_LABELS[deliverable.visibility]}</span>
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                작성자: {deliverable.authorSubject.name} · 재사용 {deliverable.reuses.length}건
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
