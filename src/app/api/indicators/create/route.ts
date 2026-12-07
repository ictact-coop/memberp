import { NextResponse } from "next/server";
import { AutoIndicatorMetric, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { INDICATOR_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 지표 정의 등록(FR-18) — 재사용 가능한 지표 "종류"를 만든다. 실제 수치는
// 이 정의에 딸린 측정값(IndicatorMeasurement)으로 따로 기록한다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, INDICATOR_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const codeRaw = formData.get("code");
  const nameRaw = formData.get("name");
  const formulaRaw = formData.get("formula");
  const unitRaw = formData.get("unit");
  const autoMetricRaw = formData.get("autoMetric");

  if (
    typeof codeRaw !== "string" ||
    !codeRaw.trim() ||
    typeof nameRaw !== "string" ||
    !nameRaw.trim() ||
    typeof formulaRaw !== "string" ||
    !formulaRaw.trim() ||
    typeof unitRaw !== "string" ||
    !unitRaw.trim()
  ) {
    return NextResponse.redirect(new URL("/indicators/new?error=invalid", request.url));
  }

  const isValidAutoMetric =
    typeof autoMetricRaw === "string" &&
    (Object.values(AutoIndicatorMetric) as string[]).includes(autoMetricRaw);
  if (typeof autoMetricRaw === "string" && autoMetricRaw !== "" && !isValidAutoMetric) {
    return NextResponse.redirect(new URL("/indicators/new?error=invalid_auto_metric", request.url));
  }

  try {
    await prisma.indicatorDefinition.create({
      data: {
        code: codeRaw.trim().toUpperCase().replace(/\s+/g, "_"),
        name: nameRaw.trim(),
        formula: formulaRaw.trim(),
        unit: unitRaw.trim(),
        autoMetric: isValidAutoMetric ? (autoMetricRaw as AutoIndicatorMetric) : null,
        createdBy: active.account.id,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.redirect(new URL("/indicators/new?error=duplicate", request.url));
    }
    throw err;
  }

  return NextResponse.redirect(new URL("/indicators", request.url));
}
