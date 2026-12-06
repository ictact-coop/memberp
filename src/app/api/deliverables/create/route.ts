import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 결과물 등록(FR-17) — v1.0 §4 "결과물 등록 → 검토 → 공개범위 결정 → 재사용"
// 그대로, 등록 시점엔 공개범위를 정하지 않는다(스키마 기본값 PENDING_REVIEW).
// 새 버전을 등록할 때는 previousVersionId로 이전 버전을 가리킨다(선택).
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DELIVERABLE_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const titleRaw = formData.get("title");
  const typeClassificationIdRaw = formData.get("typeClassificationId");
  const authorSubjectIdRaw = formData.get("authorSubjectId");
  const versionRaw = formData.get("version");
  const activityIdRaw = formData.get("activityId");
  const descriptionRaw = formData.get("description");
  const licenseNoteRaw = formData.get("licenseNote");
  const previousVersionIdRaw = formData.get("previousVersionId");

  if (
    typeof titleRaw !== "string" ||
    !titleRaw.trim() ||
    typeof typeClassificationIdRaw !== "string" ||
    !typeClassificationIdRaw ||
    typeof authorSubjectIdRaw !== "string" ||
    !authorSubjectIdRaw ||
    typeof versionRaw !== "string" ||
    !versionRaw.trim()
  ) {
    return NextResponse.redirect(new URL("/deliverables/new?error=invalid", request.url));
  }

  const typeClassification = await prisma.classification.findUnique({
    where: { id: typeClassificationIdRaw },
  });
  if (!typeClassification || typeClassification.domain !== "DELIVERABLE_TYPE" || !typeClassification.active) {
    return NextResponse.redirect(new URL("/deliverables/new?error=invalid_type", request.url));
  }

  const author = await prisma.subject.findUnique({ where: { id: authorSubjectIdRaw } });
  if (!author || author.archivedAt) {
    return NextResponse.redirect(new URL("/deliverables/new?error=invalid_author", request.url));
  }

  const activityId = typeof activityIdRaw === "string" && activityIdRaw ? activityIdRaw : null;
  if (activityId) {
    const activity = await prisma.activity.findUnique({ where: { id: activityId } });
    if (!activity) {
      return NextResponse.redirect(new URL("/deliverables/new?error=invalid_activity", request.url));
    }
  }

  const previousVersionId =
    typeof previousVersionIdRaw === "string" && previousVersionIdRaw ? previousVersionIdRaw : null;
  if (previousVersionId) {
    const previous = await prisma.deliverable.findUnique({ where: { id: previousVersionId } });
    if (!previous) {
      return NextResponse.redirect(new URL("/deliverables/new?error=invalid_previous_version", request.url));
    }
  }

  const deliverable = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "DLV");
    const created = await tx.deliverable.create({
      data: {
        displayId,
        title: titleRaw.trim(),
        typeClassificationId: typeClassificationIdRaw,
        authorSubjectId: authorSubjectIdRaw,
        activityId,
        version: versionRaw.trim(),
        description: typeof descriptionRaw === "string" && descriptionRaw.trim() ? descriptionRaw.trim() : null,
        licenseNote: typeof licenseNoteRaw === "string" && licenseNoteRaw.trim() ? licenseNoteRaw.trim() : null,
        previousVersionId,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Deliverable",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { title: created.title, authorSubjectId: authorSubjectIdRaw, version: created.version },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/deliverables/${deliverable.id}`, request.url));
}
