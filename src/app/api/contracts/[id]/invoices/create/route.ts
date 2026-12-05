import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 청구서 등록(FR-19) — 조합과 확인한 정책대로 작성자(이 요청을 보낸 사람)와
// 승인자를 등록 시점에 함께 정한다. 승인자는 반드시 작성자 본인과 달라야
// 한다(자기 결재 금지, DB CHECK로도 한 번 더 강제함).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id: contractId } = await params;
  const contract = await prisma.contract.findUnique({ where: { id: contractId } });
  if (!contract) {
    return NextResponse.redirect(new URL("/contracts", request.url));
  }

  const formData = await request.formData();
  const amountRaw = formData.get("amount");
  const dueDateRaw = formData.get("dueDate");
  const approverAccountIdRaw = formData.get("approverAccountId");

  if (typeof amountRaw !== "string" || !amountRaw || typeof dueDateRaw !== "string" || !dueDateRaw) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=invalid_invoice`, request.url));
  }
  const amountCheck = Number(amountRaw);
  if (!Number.isFinite(amountCheck) || amountCheck < 0) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=invalid_amount`, request.url));
  }
  const dueDate = new Date(dueDateRaw);
  if (Number.isNaN(dueDate.getTime())) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=invalid_invoice`, request.url));
  }

  if (typeof approverAccountIdRaw !== "string" || !approverAccountIdRaw) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=missing_approver`, request.url));
  }
  if (approverAccountIdRaw === active.account.id) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=self_approver`, request.url));
  }
  if (!(await hasAnyRole(approverAccountIdRaw, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL(`/contracts/${contractId}?error=invalid_approver`, request.url));
  }

  const invoice = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "INV");
    const created = await tx.invoice.create({
      data: {
        displayId,
        contractId,
        amount: amountRaw,
        dueDate,
        preparedByAccountId: active.account.id,
        approverAccountId: approverAccountIdRaw,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Invoice",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { contractId, amount: amountRaw, dueDate, approverAccountId: approverAccountIdRaw },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/contracts/${contractId}?invoiceId=${invoice.id}`, request.url));
}
