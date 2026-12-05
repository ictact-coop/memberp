import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { RESOURCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { RESOURCE_TRANSITIONS, type ResourceTransitionAction } from "@/lib/resource-status";

const VALID_ACTIONS = Object.keys(RESOURCE_TRANSITIONS) as ResourceTransitionAction[];

// 자원 상태 전이(FR-21) — 필요·활동·업무와 같은 "이름 붙은 전이표" 구조
// (규칙은 resource-status.ts). "이력 추적"은 매 전이마다 쌓이는 AuditLog +
// /admin/audit-log?entityType=Resource 조회로 충분해, 별도 이력 테이블을
// 두지 않았다(Resource 모델 주석 참고).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, RESOURCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id } = await params;
  const resource = await prisma.resource.findUnique({ where: { id } });
  if (!resource) {
    return NextResponse.redirect(new URL("/resources", request.url));
  }

  const formData = await request.formData();
  const actionRaw = formData.get("action");
  const reasonRaw = formData.get("reason");

  if (typeof actionRaw !== "string" || !VALID_ACTIONS.includes(actionRaw as ResourceTransitionAction)) {
    return NextResponse.redirect(new URL(`/resources/${id}?error=invalid_transition`, request.url));
  }
  const action = actionRaw as ResourceTransitionAction;
  const rule = RESOURCE_TRANSITIONS[action];

  if (!rule.from.includes(resource.status)) {
    return NextResponse.redirect(new URL(`/resources/${id}?error=invalid_transition`, request.url));
  }

  const reason = typeof reasonRaw === "string" ? reasonRaw.trim() : "";
  if (rule.reasonRequired && !reason) {
    return NextResponse.redirect(new URL(`/resources/${id}?error=reason_required`, request.url));
  }

  // "대여"만 상대방(홀더)이 추가로 필요하다 — 다른 전이는 현재 보유자 필드를
  // 그냥 비우거나 건드리지 않는다.
  let holderSubjectId: string | null = null;
  if (action === "lend") {
    const holderSubjectIdRaw = formData.get("holderSubjectId");
    if (typeof holderSubjectIdRaw !== "string" || !holderSubjectIdRaw) {
      return NextResponse.redirect(new URL(`/resources/${id}?error=missing_holder`, request.url));
    }
    const holder = await prisma.subject.findUnique({ where: { id: holderSubjectIdRaw } });
    if (!holder || holder.archivedAt) {
      return NextResponse.redirect(new URL(`/resources/${id}?error=invalid_holder`, request.url));
    }
    holderSubjectId = holderSubjectIdRaw;
  }

  const expectedReturnDateRaw = formData.get("expectedReturnDate");
  const expectedReturnDate =
    action === "lend" && typeof expectedReturnDateRaw === "string" && expectedReturnDateRaw
      ? new Date(expectedReturnDateRaw)
      : null;
  if (expectedReturnDate && Number.isNaN(expectedReturnDate.getTime())) {
    return NextResponse.redirect(new URL(`/resources/${id}?error=invalid_transition`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.resource.update({
      where: { id },
      data: {
        status: rule.to,
        updatedBy: active.account.id,
        ...(action === "lend" ? { currentHolderSubjectId: holderSubjectId, expectedReturnDate } : {}),
        ...(action === "return" ? { currentHolderSubjectId: null, expectedReturnDate: null } : {}),
        ...(action === "dispose" ? { disposedAt: new Date(), disposeReason: reason } : {}),
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Resource",
        entityId: id,
        action: "STATUS_CHANGE",
        actorAccountId: active.account.id,
        beforeData: { status: resource.status },
        afterData: {
          status: rule.to,
          ...(action === "lend" ? { holderSubjectId, expectedReturnDate } : {}),
        },
        reason: reason || null,
      },
    });
  });

  return NextResponse.redirect(new URL(`/resources/${id}`, request.url));
}
