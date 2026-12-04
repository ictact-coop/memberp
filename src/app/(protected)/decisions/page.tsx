import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

// 회의·결정 목록 — FR-15. 활동 목록·상담·수요와 같은 원칙: 목록 조회는 로그인한
// 누구나 볼 수 있고, 등록은 의사결정 관련 역할(DECISION_ROLES)만 할 수 있다.
export default async function DecisionsPage() {
  const active = await requireActiveSession();
  const [decisions, canCreate] = await Promise.all([
    prisma.decision.findMany({
      where: { archivedAt: null },
      include: {
        decisionBodySubject: { select: { name: true } },
        activity: { select: { id: true, displayId: true, title: true } },
        tasks: { select: { status: true } },
      },
      orderBy: { decidedAt: "desc" },
      take: 50,
    }),
    hasAnyRole(active.account.id, DECISION_ROLES),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>회의·결정</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        등록된 결정과 그 이행 현황(담당 업무)을 봅니다.
      </p>
      {canCreate && (
        <p>
          <Link href="/decisions/new" className="btn-link">
            새 결정 등록 →
          </Link>
        </p>
      )}

      {decisions.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 결정이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {decisions.map((decision) => {
            const doneCount = decision.tasks.filter((t) => t.status === "DONE").length;
            return (
              <li key={decision.id} className="card">
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  {decision.displayId} · {decision.decidedAt.toISOString().slice(0, 10)}
                  {decision.decisionBodySubject && ` · ${decision.decisionBodySubject.name}`}
                </div>
                <div style={{ fontWeight: 600, margin: "2px 0" }}>
                  <Link href={`/decisions/${decision.id}`}>{decision.agenda}</Link>
                </div>
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  {decision.activity && (
                    <>
                      관련 활동:{" "}
                      <Link href={`/activities/${decision.activity.id}`}>
                        {decision.activity.displayId} · {decision.activity.title}
                      </Link>
                      {" · "}
                    </>
                  )}
                  담당 업무: {decision.tasks.length === 0 ? "없음" : `${doneCount}/${decision.tasks.length}건 완료`}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
