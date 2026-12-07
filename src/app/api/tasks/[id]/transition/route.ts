import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { SELF_SERVICE_TASK_ACTIONS, TASK_TRANSITIONS, type TaskTransitionAction } from "@/lib/task-status";

const VALID_ACTIONS = Object.keys(TASK_TRANSITIONS) as TaskTransitionAction[];

// 업무 상태 전이 — 필요·활동 상태 전이와 같은 구조(규칙은 task-status.ts).
// 업무는 활동 또는 결정 둘 중 하나에만 속하므로(xor), 기본 권한도 그에 따라
// 갈린다: 활동 소속이면 그 활동 책임자, 결정 소속이면 DECISION_ROLES 보유자.
// 다만 "시작"·"완료"(SELF_SERVICE_TASK_ACTIONS)는 배정된 담당자 본인도 할 수
// 있다 — 전이 액션을 먼저 파싱해야 이 예외를 판단할 수 있어, 아래에서는
// 액션을 읽은 뒤에 최종 권한을 가린다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const task = await prisma.task.findUnique({ where: { id }, include: { activity: true } });
  if (!task) {
    return NextResponse.redirect(new URL("/activities", request.url));
  }
  const parentUrl = task.activityId
    ? `/activities/${task.activityId}`
    : `/decisions/${task.decisionId}`;

  const formData = await request.formData();
  const actionRaw = formData.get("action");
  const reasonRaw = formData.get("reason");

  if (typeof actionRaw !== "string" || !VALID_ACTIONS.includes(actionRaw as TaskTransitionAction)) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=invalid_transition`, request.url));
  }
  const action = actionRaw as TaskTransitionAction;
  const rule = TASK_TRANSITIONS[action];

  const hasManagingAuthority = task.activity
    ? task.activity.managerAccountId === active.account.id
    : await hasAnyRole(active.account.id, DECISION_ROLES);
  const isSelfService =
    SELF_SERVICE_TASK_ACTIONS.includes(action) && task.assigneeAccountId === active.account.id;
  if (!hasManagingAuthority && !isSelfService) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=forbidden`, request.url));
  }

  if (!rule.from.includes(task.status)) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=invalid_transition`, request.url));
  }

  const reason = typeof reasonRaw === "string" ? reasonRaw.trim() : "";
  if (rule.reasonRequired && !reason) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=reason_required`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id },
      data: {
        status: rule.to,
        updatedBy: active.account.id,
        ...(action === "complete" ? { completedAt: new Date() } : {}),
        ...(action === "cancel" ? { cancelReason: reason } : {}),
        ...(action === "reopen" ? { completedAt: null, cancelReason: null } : {}),
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Task",
        entityId: id,
        action: "STATUS_CHANGE",
        actorAccountId: active.account.id,
        beforeData: { status: task.status },
        afterData: { status: rule.to },
        reason: reason || null,
      },
    });
  });

  return NextResponse.redirect(new URL(parentUrl, request.url));
}
