import { NextResponse } from "next/server";
import { IndicatorEvidenceLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { INDICATOR_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";
import { AutoMetricUnavailableError, computeAutoIndicatorValue } from "@/lib/indicator-auto-metrics";

// 측정값 정정 — Activity의 정정 이력(revisionOfId/supersededByActivityId)과
// 같은 패턴이다: 원본을 직접 고치지 않고 원본을 가리키는 새 측정값 행을
// 만든 뒤, 원본에 supersededById를 채워 "더 이상 현재 기록이 아님"을
// 표시한다. 자동 지표(definition.autoMetric)는 측정값 등록(create)과
// 똑같이 서버가 값을 다시 계산하고 evidenceLevel을 EXTERNAL_RECORD로
// 고정한다 — 정정이라고 다른 경로를 타지 않는다.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ measurementId: string }> },
) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, INDICATOR_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { measurementId } = await params;
  const original = await prisma.indicatorMeasurement.findUnique({
    where: { id: measurementId },
    include: { definition: true },
  });
  if (!original) {
    return NextResponse.redirect(new URL("/indicators", request.url));
  }
  const definitionId = original.definitionId;
  if (original.supersededById) {
    return NextResponse.redirect(
      new URL(`/indicators/${definitionId}?error=already_revised`, request.url),
    );
  }

  const formData = await request.formData();
  const periodStartRaw = formData.get("periodStart");
  const periodEndRaw = formData.get("periodEnd");
  const scopeNoteRaw = formData.get("scopeNote");
  const noteRaw = formData.get("note");

  if (typeof periodStartRaw !== "string" || !periodStartRaw || typeof periodEndRaw !== "string" || !periodEndRaw) {
    return NextResponse.redirect(
      new URL(`/indicators/measurements/${measurementId}/revise?error=invalid`, request.url),
    );
  }

  const periodStart = new Date(periodStartRaw);
  const periodEnd = new Date(periodEndRaw);
  if (
    Number.isNaN(periodStart.getTime()) ||
    Number.isNaN(periodEnd.getTime()) ||
    periodEnd < periodStart
  ) {
    return NextResponse.redirect(
      new URL(`/indicators/measurements/${measurementId}/revise?error=invalid_period`, request.url),
    );
  }

  let value: number;
  let evidenceLevel: IndicatorEvidenceLevel;

  if (original.definition.autoMetric) {
    try {
      value = await computeAutoIndicatorValue(original.definition.autoMetric, periodStart, periodEnd);
    } catch (err) {
      if (err instanceof AutoMetricUnavailableError) {
        return NextResponse.redirect(
          new URL(`/indicators/measurements/${measurementId}/revise?error=auto_metric_unavailable`, request.url),
        );
      }
      throw err;
    }
    evidenceLevel = "EXTERNAL_RECORD";
  } else {
    const valueRaw = formData.get("value");
    const evidenceLevelRaw = formData.get("evidenceLevel");
    const isValidEvidenceLevel =
      typeof evidenceLevelRaw === "string" &&
      (Object.values(IndicatorEvidenceLevel) as string[]).includes(evidenceLevelRaw);

    if (typeof valueRaw !== "string" || !valueRaw || !isValidEvidenceLevel) {
      return NextResponse.redirect(
        new URL(`/indicators/measurements/${measurementId}/revise?error=invalid`, request.url),
      );
    }
    const valueCheck = Number(valueRaw);
    if (!Number.isFinite(valueCheck)) {
      return NextResponse.redirect(
        new URL(`/indicators/measurements/${measurementId}/revise?error=invalid_value`, request.url),
      );
    }
    value = valueCheck;
    evidenceLevel = evidenceLevelRaw as IndicatorEvidenceLevel;
  }

  const revision = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "IND");
    const created = await tx.indicatorMeasurement.create({
      data: {
        displayId,
        definitionId,
        periodStart,
        periodEnd,
        value,
        evidenceLevel,
        scopeNote: typeof scopeNoteRaw === "string" && scopeNoteRaw.trim() ? scopeNoteRaw.trim() : null,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        formulaSnapshot: original.definition.formula,
        unitSnapshot: original.definition.unit,
        revisionOfId: original.id,
        createdBy: active.account.id,
      },
    });

    await tx.indicatorMeasurement.update({
      where: { id: original.id },
      data: { supersededById: created.id },
    });
    await tx.auditLog.create({
      data: {
        entityType: "IndicatorMeasurement",
        entityId: original.id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        reason: `정정 이력: ${displayId}로 대체됨`,
        beforeData: { supersededById: null },
        afterData: { supersededById: created.id },
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "IndicatorMeasurement",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        reason: `정정 이력: ${original.displayId}를 대체하며 생성됨`,
        afterData: { definitionId, periodStart, periodEnd, value, evidenceLevel },
      },
    });

    return created;
  });

  return NextResponse.redirect(new URL(`/indicators/${definitionId}#${revision.id}`, request.url));
}
