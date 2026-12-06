import { NextResponse } from "next/server";
import { Visibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";

// 공개범위 결정(FR-17 "검토 → 공개범위 결정") — 검토 대기(PENDING_REVIEW)를
// 벗어나는 전이만 다룬다. 나중에 공개범위를 다시 좁히거나 넓히는 것도
// 같은 라우트로 처리한다(별도 "재검토" 상태를 두지 않는다 — 공개범위
// 자체가 이미 세 단계라 그걸로 충분하다).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DELIVERABLE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const { id } = await params;
  const deliverable = await prisma.deliverable.findUnique({ where: { id } });
  if (!deliverable) {
    return NextResponse.redirect(new URL("/deliverables", request.url));
  }

  const formData = await request.formData();
  const visibilityRaw = formData.get("visibility");
  const isValidVisibility =
    typeof visibilityRaw === "string" &&
    (Object.values(Visibility) as string[]).includes(visibilityRaw) &&
    visibilityRaw !== "PENDING_REVIEW";
  if (!isValidVisibility) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=invalid_visibility`, request.url));
  }

  await prisma.$transaction([
    prisma.deliverable.update({
      where: { id },
      data: { visibility: visibilityRaw as Visibility, updatedBy: active.account.id },
    }),
    prisma.auditLog.create({
      data: {
        entityType: "Deliverable",
        entityId: id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        reason: "공개범위 결정",
        beforeData: { visibility: deliverable.visibility },
        afterData: { visibility: visibilityRaw },
      },
    }),
  ]);

  return NextResponse.redirect(new URL(`/deliverables/${id}`, request.url));
}
