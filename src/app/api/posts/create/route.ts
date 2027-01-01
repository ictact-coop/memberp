import { NextResponse } from "next/server";
import { PostKind, Visibility } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { canPublishForOrgUnit } from "@/lib/member-post-roles";
import { activityVisibilityWhere } from "@/lib/visibility";
import { nextDisplayId } from "@/lib/display-id";

// FR-27 공유글 작성. 회의 분류 라운드의 결정-회의 검증과 같은 원칙으로,
// 폼이 보여주는 선택지(게시 권한 있는 단위만)를 서버에서 다시 검증한다 —
// 요청을 조작해 권한 없는 단위로 게시하는 것까지 막는다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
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
  const intent = formData.get("intent");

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
    return NextResponse.redirect(new URL("/posts/new?error=invalid", request.url));
  }
  const kind = kindRaw as PostKind;
  const organizationSubjectId = organizationSubjectIdRaw;

  const orgUnit = await prisma.subject.findUnique({ where: { id: organizationSubjectId } });
  if (!orgUnit || orgUnit.type !== "ORG_UNIT" || orgUnit.archivedAt) {
    return NextResponse.redirect(new URL("/posts/new?error=invalid_org_unit", request.url));
  }
  if (!(await canPublishForOrgUnit(active.account.id, organizationSubjectId))) {
    return NextResponse.redirect(new URL("/posts/new?error=forbidden", request.url));
  }

  const occurredAt =
    typeof occurredAtRaw === "string" && occurredAtRaw ? new Date(occurredAtRaw) : null;
  const startsAt = typeof startsAtRaw === "string" && startsAtRaw ? new Date(startsAtRaw) : null;
  const endsAt = typeof endsAtRaw === "string" && endsAtRaw ? new Date(endsAtRaw) : null;

  if (kind === "EVENT" && !startsAt) {
    return NextResponse.redirect(new URL("/posts/new?error=missing_schedule", request.url));
  }
  if (startsAt && endsAt && endsAt < startsAt) {
    return NextResponse.redirect(new URL("/posts/new?error=invalid_dates", request.url));
  }

  const relatedActivityId =
    typeof relatedActivityIdRaw === "string" && relatedActivityIdRaw ? relatedActivityIdRaw : null;
  if (relatedActivityId) {
    const visibilityWhere = await activityVisibilityWhere(active.account.id);
    const activity = await prisma.activity.findFirst({
      where: { id: relatedActivityId, ...visibilityWhere },
    });
    if (!activity) {
      return NextResponse.redirect(new URL("/posts/new?error=invalid_activity", request.url));
    }
  }

  const audience: Visibility =
    typeof audienceRaw === "string" && (Object.values(Visibility) as string[]).includes(audienceRaw)
      ? (audienceRaw as Visibility)
      : "TEAM";

  const isPublish = intent === "publish";
  const now = new Date();

  const post = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "POST");
    const created = await tx.memberPost.create({
      data: {
        displayId,
        kind,
        organizationSubjectId,
        title: title.trim(),
        body: body.trim(),
        occurredAt,
        startsAt,
        endsAt,
        eventStatus: kind === "EVENT" ? "SCHEDULED" : null,
        audience,
        location: typeof locationRaw === "string" && locationRaw.trim() ? locationRaw.trim() : null,
        sourceUrl: typeof sourceUrlRaw === "string" && sourceUrlRaw.trim() ? sourceUrlRaw.trim() : null,
        relatedActivityId,
        authorAccountId: active.account.id,
        publicationState: isPublish ? "PUBLISHED" : "DRAFT",
        publishedAt: isPublish ? now : null,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "MemberPost",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: {
          kind,
          organizationSubjectId,
          title: created.title,
          audience,
          publicationState: created.publicationState,
        },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/posts/${post.id}`, request.url));
}
