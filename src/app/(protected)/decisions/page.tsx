import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { ACTIVITY_STATUS_BADGE_TONE, ACTIVITY_STATUS_LABELS } from "@/lib/activity-labels";
import { activityVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

// 회의·결정 목록 — FR-15. 활동 목록·상담·수요와 같은 원칙: 목록 조회는 로그인한
// 누구나 볼 수 있고, 등록은 의사결정 관련 역할(DECISION_ROLES)만 할 수 있다.
//
// 회의 목록(회의 분류 라운드): domain="ACTIVITY_MEETING" 분류가 붙은 활동을
// "회의"로 본다 — 활동에 그 분류를 붙이는 화면은 활동 상세의 "회의" 절이고,
// 여기서는 그렇게 등록된 회의를 모아 보여주고 각 회의에 딸린 결정 수를 센다.
// 이 목록도 /activities와 같은 가시성 필터(FR-25)를 쓴다 — 결정에 딸린
// `decision.activity` 쪽(아래 목록)은 Decision 자체에 visibility가 없어
// 이번 라운드에서는 다루지 않는다(알려진 남은 범위, 문서 참고).
export default async function DecisionsPage() {
  const active = await requireActiveSession();
  const visibilityWhere = await activityVisibilityWhere(active.account.id);
  const [decisions, meetings, canCreate] = await Promise.all([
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
    prisma.activity.findMany({
      where: {
        archivedAt: null,
        supersededByActivityId: null,
        classifications: { some: { classification: { domain: "ACTIVITY_MEETING", active: true } } },
        ...visibilityWhere,
      },
      select: {
        id: true,
        displayId: true,
        title: true,
        status: true,
        plannedStartDate: true,
        _count: { select: { decisions: true } },
      },
      orderBy: { createdAt: "desc" },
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

      <h2 style={{ fontSize: 16, marginTop: 20 }}>회의 ({meetings.length})</h2>
      {meetings.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
          회의로 분류된 활동이 없습니다. 활동 상세의 "회의" 절에서 분류를 붙이면 여기 나타납니다.
        </p>
      ) : (
        <ul className="card-list">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {meeting.displayId}
                {meeting.plannedStartDate && ` · ${meeting.plannedStartDate.toISOString().slice(0, 10)}`}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={`/activities/${meeting.id}`}>{meeting.title}</Link>
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                <span className={`badge ${ACTIVITY_STATUS_BADGE_TONE[meeting.status]}`}>
                  {ACTIVITY_STATUS_LABELS[meeting.status]}
                </span>
                {" · "}
                딸린 결정 {meeting._count.decisions}건
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>결정 ({decisions.length})</h2>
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
                  회의:{" "}
                  <Link href={`/activities/${decision.activity.id}`}>
                    {decision.activity.displayId} · {decision.activity.title}
                  </Link>
                  {" · "}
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
