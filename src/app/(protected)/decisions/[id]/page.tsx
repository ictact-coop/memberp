import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { TASK_STATUS_BADGE_TONE, TASK_STATUS_LABELS } from "@/lib/task-labels";
import { TASK_TRANSITION_LABELS, availableTaskTransitions } from "@/lib/task-status";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "이 결정의 업무를 처리할 권한이 없습니다.",
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  reason_required: "사유를 입력해야 합니다.",
  invalid_task: "업무 제목을 입력하세요.",
  invalid_assignee: "선택한 담당자 계정을 확인할 수 없습니다.",
  archived: "보관된 결정에는 업무를 추가할 수 없습니다.",
};

// 회의·결정 상세 — FR-15. "이행 확인"은 연결된 업무(Task) 목록·상태로 보여준다
// (Decision 모델 주석 참고).
export default async function DecisionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { id } = await params;
  const { error } = await searchParams;

  const decision = await prisma.decision.findUnique({
    where: { id },
    include: {
      decisionBodySubject: { select: { id: true, displayId: true, name: true } },
      activity: { select: { id: true, displayId: true, title: true } },
      tasks: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!decision) {
    notFound();
  }

  const canManage = await hasAnyRole(active.account.id, DECISION_ROLES);

  const assignedAccountIds = Array.from(
    new Set(decision.tasks.map((task) => task.assigneeAccountId).filter((v): v is string => v !== null)),
  );
  const [assigneeAccounts, assignableAccounts] = await Promise.all([
    assignedAccountIds.length > 0
      ? prisma.account.findMany({
          where: { id: { in: assignedAccountIds } },
          select: { id: true, email: true, phone: true },
        })
      : Promise.resolve([]),
    canManage
      ? prisma.account.findMany({
          where: { status: "ACTIVE" },
          orderBy: { email: "asc" },
          select: { id: true, email: true, phone: true },
        })
      : Promise.resolve([]),
  ]);
  const assigneeLabelById = new Map(assigneeAccounts.map((a) => [a.id, a.email ?? a.phone ?? a.id]));

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/decisions">회의·결정 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{decision.agenda}</h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px" }}>
          {decision.displayId} · 결정일 {decision.decidedAt.toISOString().slice(0, 10)}
          {decision.decisionBodySubject && ` · 결정 주체: ${decision.decisionBodySubject.name}`}
          {decision.archivedAt && " · 보관됨"}
        </p>
        <dl style={{ margin: 0, fontSize: 14 }}>
          <dt style={{ fontWeight: 600 }}>결정문</dt>
          <dd style={{ margin: "4px 0 12px" }}>{decision.resolution}</dd>
          {decision.basis && (
            <>
              <dt style={{ fontWeight: 600 }}>근거</dt>
              <dd style={{ margin: "4px 0 0" }}>{decision.basis}</dd>
            </>
          )}
        </dl>
        {decision.activity && (
          <p style={{ fontSize: 13, marginTop: 12, marginBottom: 0 }}>
            관련 활동:{" "}
            <Link href={`/activities/${decision.activity.id}`}>
              {decision.activity.displayId} · {decision.activity.title}
            </Link>
          </p>
        )}
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>담당 업무 — 이행 현황 ({decision.tasks.length})</h2>
      {decision.tasks.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>등록된 업무가 없습니다.</p>
      ) : (
        <ul className="card-list">
          {decision.tasks.map((task) => (
            <li key={task.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{task.displayId}</div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                {task.title}{" "}
                <span className={`badge ${TASK_STATUS_BADGE_TONE[task.status]}`}>
                  {TASK_STATUS_LABELS[task.status]}
                </span>
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                담당: {task.assigneeAccountId ? assigneeLabelById.get(task.assigneeAccountId) ?? "알 수 없음" : "미배정"}
                {task.dueDate && ` · 기한: ${task.dueDate.toISOString().slice(0, 10)}`}
              </div>
              {task.description && <p style={{ fontSize: 13, margin: "6px 0 0" }}>{task.description}</p>}
              {task.cancelReason && (
                <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
                  취소 사유: {task.cancelReason}
                </p>
              )}
              {canManage && availableTaskTransitions(task.status).length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                  {availableTaskTransitions(task.status).map((transitionAction) => (
                    <form key={transitionAction} method="POST" action={`/api/tasks/${task.id}/transition`}>
                      <input type="hidden" name="action" value={transitionAction} />
                      {transitionAction === "cancel" && (
                        <input
                          type="text"
                          name="reason"
                          placeholder="취소 사유"
                          required
                          style={{ fontSize: 12, padding: "2px 6px", marginRight: 4 }}
                        />
                      )}
                      <button type="submit" style={{ fontSize: 12, padding: "2px 8px" }}>
                        {TASK_TRANSITION_LABELS[transitionAction]}
                      </button>
                    </form>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage && !decision.archivedAt && (
        <form method="POST" action={`/api/decisions/${decision.id}/tasks/create`} className="card">
          <label htmlFor="task-title" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            새 업무 제목
          </label>
          <input
            id="task-title"
            name="title"
            required
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="task-description" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            설명(선택)
          </label>
          <textarea
            id="task-description"
            name="description"
            rows={2}
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />

          <label htmlFor="assigneeAccountId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            담당자(선택)
          </label>
          <select
            id="assigneeAccountId"
            name="assigneeAccountId"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          >
            <option value="">미배정</option>
            {assignableAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.email ?? account.phone}
              </option>
            ))}
          </select>

          <label htmlFor="task-dueDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            기한(선택)
          </label>
          <input
            id="task-dueDate"
            name="dueDate"
            type="date"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
          />

          <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
            업무 등록
          </button>
        </form>
      )}
    </section>
  );
}
