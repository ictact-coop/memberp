import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 재사용 사례 등록(FR-17 "재사용 활동 연결") — 그 결과물이 원 활동 외에
// 다른 활동에서도 쓰였다는 기록. 같은 결과물·활동 조합은 유일해야 한다
// (두 번째 등록은 이미 쓰고 있다는 뜻이라 의미가 없다).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DELIVERABLE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id: deliverableId } = await params;
  const deliverable = await prisma.deliverable.findUnique({ where: { id: deliverableId } });
  if (!deliverable) {
    return NextResponse.redirect(new URL("/deliverables", request.url));
  }

  const formData = await request.formData();
  const activityIdRaw = formData.get("activityId");
  const noteRaw = formData.get("note");

  if (typeof activityIdRaw !== "string" || !activityIdRaw) {
    return NextResponse.redirect(new URL(`/deliverables/${deliverableId}?error=invalid`, request.url));
  }
  const activity = await prisma.activity.findUnique({ where: { id: activityIdRaw } });
  if (!activity) {
    return NextResponse.redirect(new URL(`/deliverables/${deliverableId}?error=invalid_activity`, request.url));
  }

  try {
    await prisma.deliverableReuse.create({
      data: {
        deliverableId,
        activityId: activityIdRaw,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        createdBy: active.account.id,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.redirect(new URL(`/deliverables/${deliverableId}?error=duplicate_reuse`, request.url));
    }
    throw err;
  }

  return NextResponse.redirect(new URL(`/deliverables/${deliverableId}`, request.url));
}
