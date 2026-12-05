import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { RESOURCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 자원 등록(FR-21) — 등록 시점엔 항상 AVAILABLE이다. 대여·수리·폐기는 등록
// 후 상태 전이(transition)로만 바꾼다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, RESOURCE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const nameRaw = formData.get("name");
  const descriptionRaw = formData.get("description");
  const acquiredAtRaw = formData.get("acquiredAt");

  if (typeof nameRaw !== "string" || !nameRaw.trim()) {
    return NextResponse.redirect(new URL("/resources/new?error=invalid", request.url));
  }
  const name = nameRaw.trim();
  const description = typeof descriptionRaw === "string" && descriptionRaw.trim() ? descriptionRaw.trim() : null;

  const acquiredAt = typeof acquiredAtRaw === "string" && acquiredAtRaw ? new Date(acquiredAtRaw) : null;
  if (acquiredAt && Number.isNaN(acquiredAt.getTime())) {
    return NextResponse.redirect(new URL("/resources/new?error=invalid", request.url));
  }

  const resource = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "RES");
    const created = await tx.resource.create({
      data: {
        displayId,
        name,
        description,
        acquiredAt,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Resource",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { name, description, acquiredAt },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/resources/${resource.id}`, request.url));
}
