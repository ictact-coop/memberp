import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 배분 취소·환급(FR-20, BR-12 "오류 정정·취소·환급은 원거래와 연결된
// 이력을 남김") — 행을 지우지 않고 status만 REVERSED로 바꾼다. 거래·청구
// 양쪽의 잔액은 ACTIVE 배분만 합산해 그때그때 계산하므로(화면 쪽 로직),
// 취소 즉시 잔액에 반영된다 — 별도 재계산 작업이 필요 없다(AT-13).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id } = await params;
  const allocation = await prisma.allocation.findUnique({ where: { id } });
  if (!allocation) {
    return NextResponse.redirect(new URL("/transactions", request.url));
  }
  const parentUrl = `/transactions/${allocation.transactionId}`;
  if (allocation.status !== "ACTIVE") {
    return NextResponse.redirect(new URL(`${parentUrl}?error=invalid_transition`, request.url));
  }

  const formData = await request.formData();
  const reasonRaw = formData.get("reason");
  const reason = typeof reasonRaw === "string" ? reasonRaw.trim() : "";
  if (!reason) {
    return NextResponse.redirect(new URL(`${parentUrl}?error=reason_required`, request.url));
  }

  const reversedAt = new Date();
  await prisma.$transaction([
    prisma.allocation.update({
      where: { id },
      data: { status: "REVERSED", reversedAt, reversalReason: reason, updatedBy: active.account.id },
    }),
    prisma.auditLog.create({
      data: {
        entityType: "Allocation",
        entityId: id,
        action: "STATUS_CHANGE",
        actorAccountId: active.account.id,
        beforeData: { status: "ACTIVE" },
        afterData: { status: "REVERSED" },
        reason,
      },
    }),
  ]);

  return NextResponse.redirect(new URL(parentUrl, request.url));
}
