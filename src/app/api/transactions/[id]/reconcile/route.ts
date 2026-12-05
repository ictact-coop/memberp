import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 대사 처리(FR-20 "대사") — 외부 회계 장부와 맞춰봤다는 표시만 남긴다.
// 세부 대사 로직(금액 일치 자동 확인 등)은 범위 밖이고, 사람이 직접
// 맞춰본 뒤 눌러 표시하는 수준이다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id } = await params;
  const transaction = await prisma.transaction.findUnique({ where: { id } });
  if (!transaction) {
    return NextResponse.redirect(new URL("/transactions", request.url));
  }
  if (!transaction.reconciledAt) {
    const reconciledAt = new Date();
    await prisma.$transaction([
      prisma.transaction.update({ where: { id }, data: { reconciledAt, updatedBy: active.account.id } }),
      prisma.auditLog.create({
        data: {
          entityType: "Transaction",
          entityId: id,
          action: "UPDATE",
          actorAccountId: active.account.id,
          reason: "대사 완료 처리",
          beforeData: { reconciledAt: null },
          afterData: { reconciledAt },
        },
      }),
    ]);
  }

  return NextResponse.redirect(new URL(`/transactions/${id}`, request.url));
}
