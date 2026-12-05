import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 배분(Allocation) 등록(FR-20) — 거래 금액의 일부(또는 전부)를 특정 청구에
// 적용한다. BR-11 "수납 배분액은 거래의 사용 가능한 금액을 초과할 수 없음"
// 과, 같은 원리로 청구 쪽도 초과 배분을 막는다(청구 금액 이상 받을 이유가
// 없다) — 두 한도 모두 ACTIVE 배분 합계 기준으로 확인한다. 트랜잭션
// 안에서 다시 조회해 확인하므로 동시 요청으로 한도를 넘기는 경쟁 상태를
// 피한다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id: transactionId } = await params;
  const transaction = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!transaction) {
    return NextResponse.redirect(new URL("/transactions", request.url));
  }

  const formData = await request.formData();
  const invoiceIdRaw = formData.get("invoiceId");
  const amountRaw = formData.get("amount");

  if (typeof invoiceIdRaw !== "string" || !invoiceIdRaw || typeof amountRaw !== "string" || !amountRaw) {
    return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=invalid`, request.url));
  }
  const amountCheck = Number(amountRaw);
  if (!Number.isFinite(amountCheck) || amountCheck <= 0) {
    return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=invalid_amount`, request.url));
  }

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceIdRaw } });
  if (!invoice) {
    return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=invalid_invoice`, request.url));
  }
  if (invoice.status !== "CONFIRMED") {
    return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=invoice_not_confirmed`, request.url));
  }

  try {
    await prisma.$transaction(async (tx) => {
      const [invoiceAllocated, transactionAllocated] = await Promise.all([
        tx.allocation.aggregate({
          where: { invoiceId: invoiceIdRaw, status: "ACTIVE" },
          _sum: { amount: true },
        }),
        tx.allocation.aggregate({
          where: { transactionId, status: "ACTIVE" },
          _sum: { amount: true },
        }),
      ]);
      const invoiceRemaining = Number(invoice.amount) - Number(invoiceAllocated._sum.amount ?? 0);
      const transactionRemaining = Number(transaction.amount) - Number(transactionAllocated._sum.amount ?? 0);
      if (amountCheck > invoiceRemaining) {
        throw new Error("exceeds_invoice");
      }
      if (amountCheck > transactionRemaining) {
        throw new Error("exceeds_transaction");
      }

      const created = await tx.allocation.create({
        data: {
          transactionId,
          invoiceId: invoiceIdRaw,
          amount: amountRaw,
          createdBy: active.account.id,
        },
      });
      await tx.auditLog.create({
        data: {
          entityType: "Allocation",
          entityId: created.id,
          action: "CREATE",
          actorAccountId: active.account.id,
          afterData: { transactionId, invoiceId: invoiceIdRaw, amount: amountRaw },
        },
      });
      return created;
    });
    return NextResponse.redirect(new URL(`/transactions/${transactionId}`, request.url));
  } catch (error) {
    if (error instanceof Error && error.message === "exceeds_invoice") {
      return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=exceeds_invoice`, request.url));
    }
    if (error instanceof Error && error.message === "exceeds_transaction") {
      return NextResponse.redirect(
        new URL(`/transactions/${transactionId}?error=exceeds_transaction`, request.url),
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return NextResponse.redirect(new URL(`/transactions/${transactionId}?error=invalid`, request.url));
    }
    throw error;
  }
}
