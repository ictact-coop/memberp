import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";

// 출석 등록(FR-16) — 활동 업무(Task)와 같은 권한·잠금 규칙: 그 활동의
// 책임자만, 종료·취소된 활동은 새 출석을 추가할 수 없다. 참여자는 등록된
// 사람(participantSubjectId) 또는 과정 내 식별자(courseIdentifier) 중
// 정확히 하나로 받는다 — 둘 다 비거나 둘 다 채우면 거부한다(DB에서도
// 같은 제약을 한 번 더 둠).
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
  const participantSubjectIdRaw = formData.get("participantSubjectId");
  const courseIdentifierRaw = formData.get("courseIdentifier");
  const attendedAtRaw = formData.get("attendedAt");
  const noteRaw = formData.get("note");

  const participantSubjectId =
    typeof participantSubjectIdRaw === "string" && participantSubjectIdRaw ? participantSubjectIdRaw : null;
  const courseIdentifier =
    typeof courseIdentifierRaw === "string" && courseIdentifierRaw.trim() ? courseIdentifierRaw.trim() : null;
  if ((participantSubjectId ? 1 : 0) + (courseIdentifier ? 1 : 0) !== 1) {
    return NextResponse.redirect(
      new URL(`/activities/${activityId}?error=invalid_participant`, request.url),
    );
  }
  if (participantSubjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: participantSubjectId } });
    if (!subject) {
      return NextResponse.redirect(
        new URL(`/activities/${activityId}?error=invalid_participant`, request.url),
      );
    }
  }

  if (typeof attendedAtRaw !== "string" || !attendedAtRaw) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid_attendance`, request.url));
  }
  const attendedAt = new Date(attendedAtRaw);
  if (Number.isNaN(attendedAt.getTime())) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid_attendance`, request.url));
  }

  try {
    await prisma.attendance.create({
      data: {
        activityId,
        participantSubjectId,
        courseIdentifier,
        attendedAt,
        note: typeof noteRaw === "string" && noteRaw.trim() ? noteRaw.trim() : null,
        createdBy: active.account.id,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.redirect(
        new URL(`/activities/${activityId}?error=duplicate_attendance`, request.url),
      );
    }
    throw err;
  }

  return NextResponse.redirect(new URL(`/activities/${activityId}`, request.url));
}
