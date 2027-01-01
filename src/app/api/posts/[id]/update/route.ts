import { NextResponse } from "next/server";
import { PostKind, Visibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";
import { activityVisibilityWhere } from "@/lib/visibility";

// FR-27 공유글 수정. 작성(create)과 같은 필드 검증을 쓴다. 게시 상태
// (publicationState)는 여기서 바꾸지 않는다 — 별도 게시·철회 API 몫이다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const post = await prisma.memberPost.findUnique({ where: { id } });
  if (!post) {
    return NextResponse.redirect(new URL("/posts", request.url));
  }
  const isAuthor = post.authorAccountId === active.account.id;
  if (!isAuthor && !(await canPublishForOrgUnit(active.account.id, post.organizationSubjectId))) {
    return NextResponse.redirect(new URL(`/posts/${id}/edit?error=forbidden`, request.url));
  }
  if (post.publicationState === "WITHDRAWN") {
    return NextResponse.redirect(new URL(`/posts/${id}/edit?error=locked`, request.url));
  }

  const formData = await request.formData();
  const kindRaw = formData.get("kind");
  const organizationSubjectIdRaw = formData.get("organizationSubjectId");
  const title = formData.get("title");
  const body = formData.get("body");
  const occurredAtRaw = formData.get("occurredAt");
  const startsAtRaw = formData.get("startsAt");
  const endsAtRaw = formData.get("endsAt");
  const locationRaw = formData.get("location");
  const sourceUrlRaw = formData.get("sourceUrl");
  const relatedActivityIdRaw = formData.get("relatedActivityId");
  const audienceRaw = formData.get("audience");

  const isValidKind = typeof kindRaw === "string" && (Object.values(PostKind) as string[]).includes(kindRaw);
  if (
    !isValidKind ||
    typeof organizationSubjectIdRaw !== "string" ||
    !organizationSubjectIdRaw ||
    typeof title !== "string" ||
    !title.trim() ||
    typeof body !== "string" ||
    !body.trim()
  ) {
    return NextResponse.redirect(new URL(`/posts/${id}/edit?error=invalid`, request.url));
  }
  const kind = kindRaw as PostKind;
  const organizationSubjectId = organizationSubjectIdRaw;

  if (organizationSubjectId !== post.organizationSubjectId) {
    const orgUnit = await prisma.subject.findUnique({ where: { id: organizationSubjectId } });
    if (!orgUnit || orgUnit.type !== "ORG_UNIT" || orgUnit.archivedAt) {
      return NextResponse.redirect(new URL(`/posts/${id}/edit?error=invalid_org_unit`, request.url));
    }
    if (!(await canPublishForOrgUnit(active.account.id, organizationSubjectId))) {
      return NextResponse.redirect(new URL(`/posts/${id}/edit?error=forbidden`, request.url));
    }
  }

  const occurredAt =
    typeof occurredAtRaw === "string" && occurredAtRaw ? new Date(occurredAtRaw) : null;
  const startsAt = typeof startsAtRaw === "string" && startsAtRaw ? new Date(startsAtRaw) : null;
  const endsAt = typeof endsAtRaw === "string" && endsAtRaw ? new Date(endsAtRaw) : null;

  if (kind === "EVENT" && !startsAt) {
    return NextResponse.redirect(new URL(`/posts/${id}/edit?error=missing_schedule`, request.url));
  }
  if (startsAt && endsAt && endsAt < startsAt) {
    return NextResponse.redirect(new URL(`/posts/${id}/edit?error=invalid_dates`, request.url));
  }

  const relatedActivityId =
    typeof relatedActivityIdRaw === "string" && relatedActivityIdRaw ? relatedActivityIdRaw : null;
  if (relatedActivityId) {
    const visibilityWhere = await activityVisibilityWhere(active.account.id);
    const activity = await prisma.activity.findFirst({ where: { id: relatedActivityId, ...visibilityWhere } });
    if (!activity) {
      return NextResponse.redirect(new URL(`/posts/${id}/edit?error=invalid_activity`, request.url));
    }
  }

  const audience: Visibility =
    typeof audienceRaw === "string" && (Object.values(Visibility) as string[]).includes(audienceRaw)
      ? (audienceRaw as Visibility)
      : post.audience;

  await prisma.$transaction(async (tx) => {
    await tx.memberPost.update({
      where: { id },
      data: {
        kind,
        organizationSubjectId,
        title: title.trim(),
        body: body.trim(),
        occurredAt,
        startsAt,
        endsAt,
        eventStatus: kind === "EVENT" ? (post.eventStatus ?? "SCHEDULED") : null,
        audience,
        location: typeof locationRaw === "string" && locationRaw.trim() ? locationRaw.trim() : null,
        sourceUrl: typeof sourceUrlRaw === "string" && sourceUrlRaw.trim() ? sourceUrlRaw.trim() : null,
        relatedActivityId,
        updatedBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberPost",
        entityId: id,
        action: "UPDATE",
        actorAccountId: active.account.id,
        beforeData: {
          kind: post.kind,
          organizationSubjectId: post.organizationSubjectId,
          title: post.title,
          audience: post.audience,
        },
        afterData: { kind, organizationSubjectId, title: title.trim(), audience },
      },
    });
  });

  return NextResponse.redirect(new URL(`/posts/${id}`, request.url));
}
