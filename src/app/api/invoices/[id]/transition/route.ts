import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import {
  APPROVER_ACTIONS,
  INVOICE_TRANSITIONS,
  PREPARER_ACTIONS,
  type InvoiceTransitionAction,
} from "@/lib/invoice-status";

const VALID_ACTIONS = Object.keys(INVOICE_TRANSITIONS) as InvoiceTransitionAction[];

// 청구 상태 전이(FR-19) — 제출·다시작성·취소는 작성자만, 승인·반려는
// 승인자만 할 수 있다(2단계 승인 정책). 등록 시점에 이미 작성자≠승인자를
// 강제해 뒀으므로 이 권한 분기 자체로 자가 승인이 구조적으로 불가능하다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({ where: { id } });
  if (!invoice) {
    return NextResponse.redirect(new URL("/contracts", request.url));
  }
  const parentUrl = `/contracts/${invoice.contractId}`;

  const formData = await request.formData();
  const actionRaw = formData.get("action");
  const reasonRaw = formData.get("reason");

  if (typeof actionRaw !== "string" || !VALID_ACTIONS.includes(actionRaw as InvoiceTransitionAction)) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=invalid_transition`, request.url));
  }
  const action = actionRaw as InvoiceTransitionAction;

  const isAuthorized = PREPARER_ACTIONS.includes(action)
    ? invoice.preparedByAccountId === active.account.id
    : APPROVER_ACTIONS.includes(action) && invoice.approverAccountId === active.account.id;
  if (!isAuthorized) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=forbidden`, request.url));
  }

  const rule = INVOICE_TRANSITIONS[action];
  if (!rule.from.includes(invoice.status)) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=invalid_transition`, request.url));
  }

  const reason = typeof reasonRaw === "string" ? reasonRaw.trim() : "";
  if (rule.reasonRequired && !reason) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=reason_required`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({
      where: { id },
      data: {
        status: rule.to,
        updatedBy: active.account.id,
        ...(action === "reject" ? { rejectReason: reason } : {}),
        ...(action === "cancel" ? { cancelReason: reason } : {}),
        ...(action === "revise" ? { rejectReason: null } : {}),
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Invoice",
        entityId: id,
        action: "STATUS_CHANGE",
        actorAccountId: active.account.id,
        beforeData: { status: invoice.status },
        afterData: { status: rule.to },
        reason: reason || null,
      },
    });
  });

  return NextResponse.redirect(new URL(parentUrl, request.url));
}
