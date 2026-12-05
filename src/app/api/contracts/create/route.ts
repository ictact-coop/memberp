import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 계약 등록(FR-19). 계약 자체에는 승인 절차를 두지 않는다 — 이미 합의·
// 서명된 계약을 기록하는 것이라고 보고(실제 승인이 필요한 쪽은 그 계약에
// 딸린 청구서다), FINANCE_ROLES가 바로 등록할 수 있다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, FINANCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const counterpartSubjectIdRaw = formData.get("counterpartSubjectId");
  const titleRaw = formData.get("title");
  const contractAmountRaw = formData.get("contractAmount");
  const startDateRaw = formData.get("startDate");
  const endDateRaw = formData.get("endDate");
  const activityIdRaw = formData.get("activityId");
  const noteRaw = formData.get("note");

  if (
    typeof counterpartSubjectIdRaw !== "string" ||
    !counterpartSubjectIdRaw ||
    typeof titleRaw !== "string" ||
    !titleRaw.trim() ||
    typeof contractAmountRaw !== "string" ||
    !contractAmountRaw
  ) {
    return NextResponse.redirect(new URL("/contracts/new?error=invalid", request.url));
  }
  // Need.budgetMin/budgetMax와 같은 원칙으로, 부동소수점 반올림 오차를
  // 피하기 위해 숫자로 변환하지 않고 원본 문자열을 그대로 Prisma Decimal에
  // 넘긴다 — 유효성 검사용으로만 Number()를 쓴다.
  const contractAmountCheck = Number(contractAmountRaw);
  if (!Number.isFinite(contractAmountCheck) || contractAmountCheck < 0) {
    return NextResponse.redirect(new URL("/contracts/new?error=invalid_amount", request.url));
  }
  const contractAmount = contractAmountRaw;

  const counterpart = await prisma.subject.findUnique({ where: { id: counterpartSubjectIdRaw } });
  if (!counterpart || counterpart.archivedAt) {
    return NextResponse.redirect(new URL("/contracts/new?error=invalid_counterpart", request.url));
  }

  const startDate = typeof startDateRaw === "string" && startDateRaw ? new Date(startDateRaw) : null;
  const endDate = typeof endDateRaw === "string" && endDateRaw ? new Date(endDateRaw) : null;
  if (
    (startDate && Number.isNaN(startDate.getTime())) ||
    (endDate && Number.isNaN(endDate.getTime())) ||
    (startDate && endDate && endDate < startDate)
  ) {
    return NextResponse.redirect(new URL("/contracts/new?error=invalid_dates", request.url));
  }

  const activityId = typeof activityIdRaw === "string" && activityIdRaw ? activityIdRaw : null;
  if (activityId) {
    const activity = await prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) {
      return NextResponse.redirect(new URL("/contracts/new?error=invalid_activity", request.url));
    }
  }

  const contract = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "CTR");
    const created = await tx.contract.create({
      data: {
        displayId,
        counterpartSubjectId: counterpartSubjectIdRaw,
        activityId,
        title: titleRaw.trim(),
        contractAmount,
        startDate,
        endDate,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Contract",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { title: created.title, contractAmount, counterpartSubjectId: counterpartSubjectIdRaw },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/contracts/${contract.id}`, request.url));
}
