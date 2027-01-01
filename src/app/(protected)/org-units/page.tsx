import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { orgUnitVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

// 활동단위 목록 — FR-29. 그 단위가 조합원에게 공개한 소식(MemberPost)을
// 보려면 먼저 단위를 찾을 수 있어야 한다는 게 이 화면의 존재 이유다.
export default async function OrgUnitsPage() {
  const active = await requireActiveSession();
  const visibilityWhere = await orgUnitVisibilityWhere(active.account.id);

  const orgUnits = await prisma.subject.findMany({
    where: { type: "ORG_UNIT", archivedAt: null, ...visibilityWhere },
    orderBy: { name: "asc" },
    select: { id: true, displayId: true, name: true, region: true },
  });

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>활동단위</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        조합의 활동단위별 소식과 활동을 봅니다.
      </p>

      {orgUnits.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          볼 수 있는 활동단위가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {orgUnits.map((unit) => (
            <li key={unit.id} className="card">
              <Link href={`/org-units/${unit.id}`} style={{ fontWeight: 600 }}>
                {unit.name}
              </Link>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 4 }}>
                {unit.displayId}
                {unit.region && ` · ${unit.region}`}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
