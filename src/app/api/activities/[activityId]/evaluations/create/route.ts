import { NextResponse } from "next/server";
import { EvaluationTiming, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";

// 평가 등록(FR-16) — 출석과 같은 권한·잠금·참여자 식별 규칙을 쓴다. 같은
// 참여자가 같은 시점(사전/사후)에 두 번 응답하는 것은 막는다(DB 부분
// 유일 인덱스) — "학습 변화"(초기 지표)가 참여자당 사전 1건·사후 1건을
// 전제로 짝짓기 때문이다. BR-09·AT-10 "교육 출석을 자원활동 시간으로
// 자동 전환하지 않음"은 여기서도 Contribution을 만드는 코드를 두지
// 않는 것으로 지킨다.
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
  const timingRaw = formData.get("timing");
  const scoreRaw = formData.get("score");
  const responseTextRaw = formData.get("responseText");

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

  const isValidTiming =
    typeof timingRaw === "string" && (Object.values(EvaluationTiming) as string[]).includes(timingRaw);
  if (!isValidTiming) {
    return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid_evaluation`, request.url));
  }

  let score: string | null = null;
  if (typeof scoreRaw === "string" && scoreRaw.trim()) {
    const scoreCheck = Number(scoreRaw);
    if (!Number.isFinite(scoreCheck)) {
      return NextResponse.redirect(new URL(`/activities/${activityId}?error=invalid_score`, request.url));
    }
    score = scoreRaw;
  }

  try {
    await prisma.evaluation.create({
      data: {
        activityId,
        participantSubjectId,
        courseIdentifier,
        timing: timingRaw as EvaluationTiming,
        score,
        responseText:
          typeof responseTextRaw === "string" && responseTextRaw.trim() ? responseTextRaw.trim() : null,
        createdBy: active.account.id,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.redirect(
        new URL(`/activities/${activityId}?error=duplicate_evaluation`, request.url),
      );
    }
    throw err;
  }

  return NextResponse.redirect(new URL(`/activities/${activityId}`, request.url));
}
