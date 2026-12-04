import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 결정에 딸린 업무("담당 업무") 등록 — 활동 쪽 업무 등록(activities/[id]/tasks/create)과
// 같은 모델(Task)을 쓰지만, 활동은 책임자 1명이 분명한 반면 결정은 그렇지 않아
// 권한은 DECISION_ROLES 보유자로 둔다(결정 등록과 동일).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DECISION_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id: decisionId } = await params;
  const decision = await prisma.decision.findUnique({ where: { id: decisionId } });
  if (!decision) {
    return NextResponse.redirect(new URL("/decisions", request.url));
  }
  if (decision.archivedAt) {
    return NextResponse.redirect(new URL(`/decisions/${decisionId}?error=archived`, request.url));
  }

  const formData = await request.formData();
  const titleRaw = formData.get("title");
  const descriptionRaw = formData.get("description");
  const assigneeAccountIdRaw = formData.get("assigneeAccountId");
  const dueDateRaw = formData.get("dueDate");

  if (typeof titleRaw !== "string" || !titleRaw.trim()) {
    return NextResponse.redirect(new URL(`/decisions/${decisionId}?error=invalid_task`, request.url));
  }
  const title = titleRaw.trim();
  const description = typeof descriptionRaw === "string" && descriptionRaw.trim() ? descriptionRaw.trim() : null;

  const assigneeAccountId =
    typeof assigneeAccountIdRaw === "string" && assigneeAccountIdRaw ? assigneeAccountIdRaw : null;
  if (assigneeAccountId) {
    const assignee = await prisma.account.findUnique({ where: { id: assigneeAccountId } });
    if (!assignee) {
      return NextResponse.redirect(
        new URL(`/decisions/${decisionId}?error=invalid_assignee`, request.url),
      );
    }
  }

  const dueDate = typeof dueDateRaw === "string" && dueDateRaw ? new Date(dueDateRaw) : null;
  if (dueDate && Number.isNaN(dueDate.getTime())) {
    return NextResponse.redirect(new URL(`/decisions/${decisionId}?error=invalid_task`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "TASK");
    const task = await tx.task.create({
      data: {
        displayId,
        decisionId,
        title,
        description,
        assigneeAccountId,
        dueDate,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Task",
        entityId: task.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { decisionId, title, assigneeAccountId, dueDate },
      },
    });
  });

  return NextResponse.redirect(new URL(`/decisions/${decisionId}`, request.url));
}
