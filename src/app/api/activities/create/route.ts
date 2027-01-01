import { NextResponse } from "next/server";
import { ActivityManagementType, Mission, Visibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { ACTIVITY_OPERATIONS_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// FR-04 활동 등록. v0.1 A01은 관리유형·미션(1개 이상)·목적·책임자까지
// 필수로 뒀었지만, "활동명만 필수로 해 달라"는 요청으로 나머지는 선택이
// 됐다 — DB 칼럼 자체는 여전히 NOT NULL이라 비워 보내면 저장할 값을
// 여기서 채운다: 목적은 빈 문자열, 유형은 잘못됐거나 없으면 ORG_ACTIVITY,
// 미션은 0개, 책임자는 등록한 본인. 새 활동은 항상 "기획" 상태로
// 시작한다(BR: 승인 절차를 건너뛰고 곧바로 진행/완료 상태로 만들 수
// 없다) — 그래서 상태는 폼 입력을 받지 않는다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, ACTIVITY_OPERATIONS_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const title = formData.get("title");
  const purpose = formData.get("purpose");
  const managementTypeRaw = formData.get("managementType");
  const managerAccountId = formData.get("managerAccountId");
  const visibilityRaw = formData.get("visibility");
  const missionValues = formData.getAll("missions");
  const plannedStartDateRaw = formData.get("plannedStartDate");
  const plannedEndDateRaw = formData.get("plannedEndDate");
  const parentActivityIdRaw = formData.get("parentActivityId");
  const budgetBaselineRaw = formData.get("budgetBaseline");

  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.redirect(new URL("/activities/new?error=invalid", request.url));
  }

  const purposeValue = typeof purpose === "string" ? purpose.trim() : "";

  const managementType: ActivityManagementType =
    typeof managementTypeRaw === "string" &&
    (Object.values(ActivityManagementType) as string[]).includes(managementTypeRaw)
      ? (managementTypeRaw as ActivityManagementType)
      : "ORG_ACTIVITY";

  const missions = missionValues.filter(
    (value): value is string =>
      typeof value === "string" && (Object.values(Mission) as string[]).includes(value),
  ) as Mission[];

  // 책임자를 고르지 않으면 등록한 본인이 책임자가 된다 — managerAccountId는
  // DB에서 여전히 필수(NOT NULL)라 "아무도 없음"은 저장할 수 없다.
  let managerId = active.account.id;
  if (typeof managerAccountId === "string" && managerAccountId) {
    const manager = await prisma.account.findUnique({ where: { id: managerAccountId } });
    if (!manager) {
      return NextResponse.redirect(new URL("/activities/new?error=invalid_manager", request.url));
    }
    managerId = manager.id;
  }

  const visibility: Visibility =
    typeof visibilityRaw === "string" && (Object.values(Visibility) as string[]).includes(visibilityRaw)
      ? (visibilityRaw as Visibility)
      : "TEAM";

  const plannedStartDate =
    typeof plannedStartDateRaw === "string" && plannedStartDateRaw ? new Date(plannedStartDateRaw) : null;
  const plannedEndDate =
    typeof plannedEndDateRaw === "string" && plannedEndDateRaw ? new Date(plannedEndDateRaw) : null;
  if (plannedStartDate && plannedEndDate && plannedEndDate < plannedStartDate) {
    return NextResponse.redirect(new URL("/activities/new?error=invalid_dates", request.url));
  }

  const parentActivityId =
    typeof parentActivityIdRaw === "string" && parentActivityIdRaw ? parentActivityIdRaw : null;
  if (parentActivityId) {
    const parent = await prisma.activity.findUnique({ where: { id: parentActivityId } });
    if (!parent) {
      return NextResponse.redirect(new URL("/activities/new?error=invalid_parent", request.url));
    }
  }

  const budgetBaseline =
    typeof budgetBaselineRaw === "string" && budgetBaselineRaw ? budgetBaselineRaw : null;
  if (budgetBaseline && (Number.isNaN(Number(budgetBaseline)) || Number(budgetBaseline) < 0)) {
    return NextResponse.redirect(new URL("/activities/new?error=invalid_budget", request.url));
  }

  const activity = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "ACT");
    return tx.activity.create({
      data: {
        displayId,
        title: title.trim(),
        purpose: purposeValue,
        managementType,
        missions,
        managerAccountId: managerId,
        visibility,
        plannedStartDate,
        plannedEndDate,
        parentActivityId,
        budgetBaseline,
        status: "PLANNING",
        createdBy: active.account.id,
      },
    });
  });

  return NextResponse.redirect(new URL(`/activities/${activity.id}`, request.url));
}
