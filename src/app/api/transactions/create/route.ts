import { NextResponse } from "next/server";
import { TransactionDirection } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 거래(입출금) 등록(FR-20) — 실제로 통장에 들어오거나 나간 돈 자체를
// 기록한다. 어느 청구에 쓸지는 등록 시점에 정하지 않는다 — 배분은 별도
// 단계(/api/transactions/[id]/allocations/create)다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const directionRaw = formData.get("direction");
  const amountRaw = formData.get("amount");
  const occurredAtRaw = formData.get("occurredAt");
  const methodRaw = formData.get("method");
  const externalReferenceRaw = formData.get("externalReference");
  const noteRaw = formData.get("note");

  const isValidDirection =
    typeof directionRaw === "string" && (Object.values(TransactionDirection) as string[]).includes(directionRaw);
  if (!isValidDirection || typeof amountRaw !== "string" || !amountRaw || typeof occurredAtRaw !== "string" || !occurredAtRaw) {
    return NextResponse.redirect(new URL("/transactions/new?error=invalid", request.url));
  }
  const amountCheck = Number(amountRaw);
  if (!Number.isFinite(amountCheck) || amountCheck < 0) {
    return NextResponse.redirect(new URL("/transactions/new?error=invalid_amount", request.url));
  }
  const occurredAt = new Date(occurredAtRaw);
  if (Number.isNaN(occurredAt.getTime())) {
    return NextResponse.redirect(new URL("/transactions/new?error=invalid", request.url));
  }

  const transaction = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "TXN");
    const created = await tx.transaction.create({
      data: {
        displayId,
        direction: directionRaw as TransactionDirection,
        amount: amountRaw,
        occurredAt,
        method: typeof methodRaw === "string" && methodRaw.trim() ? methodRaw.trim() : null,
        externalReference:
          typeof externalReferenceRaw === "string" && externalReferenceRaw.trim()
            ? externalReferenceRaw.trim()
            : null,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Transaction",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { direction: directionRaw, amount: amountRaw, occurredAt },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/transactions/${transaction.id}`, request.url));
}
