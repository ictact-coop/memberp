import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { INDICATOR_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { INDICATOR_EVIDENCE_LEVEL_BADGE_TONE, INDICATOR_EVIDENCE_LEVEL_LABELS } from "@/lib/indicator-labels";

export const dynamic = "force-dynamic";

// 지표·성과 목록 — FR-18. 활동·결정과 같은 원칙으로 조회는 로그인한 누구나,
// 정의·측정값 등록은 INDICATOR_ROLES만 할 수 있다(금전 정보가 아니라
// 전체 공개 대상).
export default async function IndicatorsPage() {
  const active = await requireActiveSession();
  const [definitions, canManage] = await Promise.all([
    prisma.indicatorDefinition.findMany({
      where: { active: true },
      include: { measurements: { orderBy: { periodStart: "desc" }, take: 3 } },
      orderBy: { name: "asc" },
    }),
    hasAnyRole(active.account.id, INDICATOR_ROLES),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>지표·성과</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        조합의 활동 실적을 지표로 기록합니다. 추정치는 "추정" 표시로 확정 실적과 구분됩니다.
      </p>
      {canManage && (
        <p>
          <Link href="/indicators/new" className="btn-link">
            새 지표 정의 등록 →
          </Link>
        </p>
      )}

      {definitions.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 지표가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {definitions.map((definition) => (
            <li key={definition.id} className="card">
              <div style={{ fontWeight: 600, margin: "0 0 2px" }}>
                <Link href={`/indicators/${definition.id}`}>{definition.name}</Link>{" "}
                <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>({definition.unit})</span>
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>{definition.formula}</div>
              {definition.measurements.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "6px 0 0" }}>
                  아직 측정값이 없습니다.
                </p>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0" }}>
                  {definition.measurements.map((m) => (
                    <li key={m.id} style={{ fontSize: 13, marginBottom: 2 }}>
                      {m.periodStart.toISOString().slice(0, 10)} ~ {m.periodEnd.toISOString().slice(0, 10)}:{" "}
                      <strong>
                        {Number(m.value).toLocaleString("ko-KR")} {m.unitSnapshot}
                      </strong>{" "}
                      <span className={`badge ${INDICATOR_EVIDENCE_LEVEL_BADGE_TONE[m.evidenceLevel]}`}>
                        {INDICATOR_EVIDENCE_LEVEL_LABELS[m.evidenceLevel]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
