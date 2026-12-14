import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";

// 활동 참조 링크 저장 — 활동 정보 수정과 같은 권한·잠금 규칙(책임자만, 종료·
// 취소된 활동은 불가). 분류 태깅(classify)과 달리 체크박스가 아니라 텍스트
// 영역 한 줄에 하나씩 URL을 받아 통째로 교체한다(태그·참조 링크 라운드).
const MAX_URLS = 20;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ activityId: string }> },
) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { activityId } = await params;
  const activity = await prisma.activity.findUnique({ where: { id: activityId } });
  if (!activity) {
    return NextResponse.redirect(new URL("/activities", request.url));
  }
  if (activity.managerAccountId !== active.account.id) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=forbidden`, request.url));
  }
  if (activity.status === "CLOSED" || activity.status === "CANCELLED") {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=locked`, request.url));
  }

  const formData = await request.formData();
  const raw = formData.get("referenceUrls");
  if (typeof raw !== "string") {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid`, request.url));
  }

  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const invalid = lines.some((line) => !/^https?:\/\//i.test(line));
  if (invalid) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid_url`, request.url));
  }
  if (lines.length > MAX_URLS) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=too_many_urls`, request.url));
  }
  const referenceUrls = Array.from(new Set(lines));

  await prisma.$transaction(async (tx) => {
    await tx.activity.update({ where: { id: activityId }, data: { referenceUrls } });
    await tx.auditLog.create({
      data: {
        entityType: "Activity",
        entityId: activityId,
        action: "UPDATE",
        actorAccountId: active.account.id,
        beforeData: { referenceUrls: activity.referenceUrls },
        afterData: { referenceUrls },
        reason: "참조 링크 수정",
      },
    });
  });

  return NextResponse.redirect(new URL(`/activities/${activityId}`, request.url));
}
