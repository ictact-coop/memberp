import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { nextDisplayId } from "@/lib/display-id";

// 회의·결정 등록(FR-15). "이행 확인"은 별도 상태 없이 연결된 Task로 본다
// (Decision 모델 주석 참고) — 등록 시점에는 안건·결정문·결정 주체·일자만 받는다.
export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DECISION_ROLES))) {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  const formData = await request.formData();
  const agendaRaw = formData.get("agenda");
  const resolutionRaw = formData.get("resolution");
  const basisRaw = formData.get("basis");
  const decisionBodySubjectIdRaw = formData.get("decisionBodySubjectId");
  const decidedAtRaw = formData.get("decidedAt");
  const activityIdRaw = formData.get("activityId");

  if (
    typeof agendaRaw !== "string" ||
    !agendaRaw.trim() ||
    typeof resolutionRaw !== "string" ||
    !resolutionRaw.trim() ||
    typeof decidedAtRaw !== "string" ||
    !decidedAtRaw
  ) {
    return NextResponse.redirect(new URL("/decisions/new?error=invalid", request.url));
  }
  const decidedAt = new Date(decidedAtRaw);
  if (Number.isNaN(decidedAt.getTime())) {
    return NextResponse.redirect(new URL("/decisions/new?error=invalid", request.url));
  }

  const decisionBodySubjectId =
    typeof decisionBodySubjectIdRaw === "string" && decisionBodySubjectIdRaw
      ? decisionBodySubjectIdRaw
      : null;
  if (decisionBodySubjectId) {
    const subject = await prisma.subject.findUnique({ where: { id: decisionBodySubjectId } });
    if (!subject || subject.archivedAt) {
      return NextResponse.redirect(new URL("/decisions/new?error=invalid_body", request.url));
    }
  }

  if (typeof activityIdRaw !== "string" || !activityIdRaw) {
    return NextResponse.redirect(new URL("/decisions/new?error=meeting_required", request.url));
  }
  const activityId = activityIdRaw;
  // 모든 결정은 회의와 연결돼야 한다(회의 분류 라운드) — 폼이 이미 회의로
  // 분류된 활동만 선택지로 보여주지만, 요청을 조작해 분류 안 된 활동이나
  // 없는 id를 끼워 넣는 것까지 막으려면 서버에서도 다시 확인해야 한다.
  const activity = await prisma.activity.findUnique({
    where: { id: activityId },
    include: { classifications: { include: { classification: true } } },
  });
  const isMeeting = activity?.classifications.some(
    (link) => link.classification.domain === "ACTIVITY_MEETING",
  );
  if (!activity || !isMeeting) {
    return NextResponse.redirect(new URL("/decisions/new?error=invalid_activity", request.url));
  }

  const decision = await prisma.$transaction(async (tx) => {
    const displayId = await nextDisplayId(tx, "DEC");
    const created = await tx.decision.create({
      data: {
        displayId,
        agenda: agendaRaw.trim(),
        resolution: resolutionRaw.trim(),
        basis: typeof basisRaw === "string" && basisRaw.trim() ? basisRaw.trim() : null,
        decisionBodySubjectId,
        decidedAt,
        activityId,
        createdBy: active.account.id,
      },
    });
    await tx.auditLog.create({
      data: {
        entityType: "Decision",
        entityId: created.id,
        action: "CREATE",
        actorAccountId: active.account.id,
        afterData: { agenda: created.agenda, decisionBodySubjectId, decidedAt, activityId },
      },
    });
    return created;
  });

  return NextResponse.redirect(new URL(`/decisions/${decision.id}`, request.url));
}
