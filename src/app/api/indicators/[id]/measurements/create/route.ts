import { NextResponse } from "next/server";
import { IndicatorEvidenceLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { INDICATOR_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 측정값 등록(FR-18) — 등록 시점의 정의(산식·단위)를 그대로 복사해 둔다
// (formulaSnapshot/unitSnapshot) — BR-14 "확정 보고서는 지표 정의·집계
// 기준·생성 시점을 함께 보존". 추정치(ESTIMATED)도 그대로 등록할 수
// 있다 — 분리는 저장을 막는 게 아니라 evidenceLevel로 구분해 보여주는
// 쪽으로 한다(AT-11).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, INDICATOR_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id: definitionId } = await params;
  const definition = await prisma.indicatorDefinition.findUnique({ where: { id: definitionId } });
  if (!definition) {
    return NextResponse.redirect(new URL("/indicators", request.url));
  }

  const formData = await request.formData();
  const periodStartRaw = formData.get("periodStart");
  const periodEndRaw = formData.get("periodEnd");
  const valueRaw = formData.get("value");
  const evidenceLevelRaw = formData.get("evidenceLevel");
  const scopeNoteRaw = formData.get("scopeNote");
  const noteRaw = formData.get("note");

  const isValidEvidenceLevel =
    typeof evidenceLevelRaw === "string" &&
    (Object.values(IndicatorEvidenceLevel) as string[]).includes(evidenceLevelRaw);

  if (
    typeof periodStartRaw !== "string" ||
    !periodStartRaw ||
    typeof periodEndRaw !== "string" ||
    !periodEndRaw ||
    typeof valueRaw !== "string" ||
    !valueRaw ||
    !isValidEvidenceLevel
  ) {
    return NextResponse.redirect(new URL(`/indicators/${definitionId}?error=invalid`, request.url));
  }

  const periodStart = new Date(periodStartRaw);
  const periodEnd = new Date(periodEndRaw);
  if (
    Number.isNaN(periodStart.getTime()) ||
    Number.isNaN(periodEnd.getTime()) ||
    periodEnd < periodStart
  ) {
    return NextResponse.redirect(new URL(`/indicators/${definitionId}?error=invalid_period`, request.url));
  }

  const valueCheck = Number(valueRaw);
  if (!Number.isFinite(valueCheck)) {
    return NextResponse.redirect(new URL(`/indicators/${definitionId}?error=invalid_value`, request.url));
  }

  await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "IND");
    const measurement = await tx.indicatorMeasurement.create({
      data: {
        displayId,
        definitionId,
        periodStart,
        periodEnd,
        value: valueRaw,
        evidenceLevel: evidenceLevelRaw as IndicatorEvidenceLevel,
        scopeNote: typeof scopeNoteRaw === "string" && scopeNoteRaw.trim() ? scopeNoteRaw.trim() : null,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        formulaSnapshot: definition.formula,
        unitSnapshot: definition.unit,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "IndicatorMeasurement",
        entityId: measurement.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { definitionId, periodStart, periodEnd, value: valueRaw, evidenceLevel: evidenceLevelRaw },
      },
    });
  });

  return NextResponse.redirect(new URL(`/indicators/${definitionId}`, request.url));
}
