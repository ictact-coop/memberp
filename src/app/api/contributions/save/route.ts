import { NextResponse } from "next/server";
import { CompensationBasis, ContributionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { nextDisplayId } from "@/lib/display-id";

// target 필드는 "activity:<id>" 또는 "need:<id>" 형태의 단일 선택값을 인코딩한다 —
// 활동/필요 두 목록을 하나의 드롭다운으로 합쳐 "1분 기록"의 단순함을 지킨다.
function parseTarget(raw: FormDataEntryValue | null): { activityId: string | null; needId: string | null } {
  if (typeof raw !== "string" || !raw) return { activityId: null, needId: null };
  const [kind, refId] = raw.split(":");
  if (kind === "activity" && refId) return { activityId: refId, needId: null };
  if (kind === "need" && refId) return { activityId: null, needId: refId };
  return { activityId: null, needId: null };
}

// 참조 링크 — Activity와 같은 원칙(태그·참조 링크 라운드): 한 줄에 하나씩, http(s)://
// 로 시작하는 주소만 받고 중복은 제거한다.
const MAX_REFERENCE_URLS = 20;
function parseReferenceUrls(raw: FormDataEntryValue | null): string[] | "invalid" {
  if (typeof raw !== "string") return [];
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.some((line) => !/^https?:\/\//i.test(line))) return "invalid";
  if (lines.length > MAX_REFERENCE_URLS) return "invalid";
  return Array.from(new Set(lines));
}

export async function POST(request: Request) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (!active.account.subjectId) {
    return NextResponse.redirect(new URL("/my/contributions/new?error=no_subject", request.url));
  }
  const contributorSubjectId = active.account.subjectId;

  const formData = await request.formData();
  const intent = formData.get("intent");
  const submissionKey = formData.get("submissionKey");
  const revisionOfIdRaw = formData.get("revisionOfId");

  if (typeof submissionKey !== "string" || !submissionKey) {
    return NextResponse.redirect(new URL("/my/contributions/new?error=invalid", request.url));
  }

  const { activityId, needId } = parseTarget(formData.get("target"));

  // 세부 활동(할 일) 선택 — 그 Task가 실제로 이 기여의 activityId에 속할 때만
  // 받는다. 폼 자체는 활동이 선택됐을 때만 그 활동의 할 일 목록을 보여주지만,
  // 요청을 조작해 다른 활동의 taskId를 끼워 넣는 것까지 막으려면 서버에서도
  // 다시 확인해야 한다.
  const taskIdRaw = formData.get("taskId");
  let taskId: string | null = null;
  if (typeof taskIdRaw === "string" && taskIdRaw) {
    if (!activityId) {
      return NextResponse.redirect(new URL("/my/contributions/new?error=invalid_task", request.url));
    }
    const task = await prisma.task.findUnique({ where: { id: taskIdRaw } });
    if (!task || task.activityId !== activityId) {
      return NextResponse.redirect(new URL("/my/contributions/new?error=invalid_task", request.url));
    }
    taskId = task.id;
  }

  const performedDateRaw = formData.get("performedDate");
  const performedDate =
    typeof performedDateRaw === "string" && performedDateRaw ? new Date(performedDateRaw) : new Date();

  const contributionTypeRaw = formData.get("contributionType");
  const contributionType =
    typeof contributionTypeRaw === "string" &&
    (Object.values(ContributionType) as string[]).includes(contributionTypeRaw)
      ? (contributionTypeRaw as ContributionType)
      : ContributionType.TIME;

  const minutesRaw = formData.get("minutes");
  let minutes: number | null = null;
  if (typeof minutesRaw === "string" && minutesRaw.trim() !== "") {
    const parsed = Number(minutesRaw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return NextResponse.redirect(new URL("/my/contributions/new?error=invalid_minutes", request.url));
    }
    minutes = Math.round(parsed);
  }

  const compensationBasisRaw = formData.get("compensationBasis");
  const compensationBasis =
    typeof compensationBasisRaw === "string" &&
    (Object.values(CompensationBasis) as string[]).includes(compensationBasisRaw)
      ? (compensationBasisRaw as CompensationBasis)
      : CompensationBasis.UNCONFIRMED;

  const descriptionRaw = formData.get("description");
  const description = typeof descriptionRaw === "string" ? descriptionRaw.trim() : "";

  const referenceUrls = parseReferenceUrls(formData.get("referenceUrls"));
  if (referenceUrls === "invalid") {
    return NextResponse.redirect(new URL("/my/contributions/new?error=invalid_url", request.url));
  }

  // 태그 — 실제로 존재하고 활성 상태인 CONTRIBUTION_TAG 분류만 인정한다
  // (Activity 분류 태깅 라우트와 같은 원칙).
  const submittedTagIds = new Set(
    formData.getAll("tagIds").filter((v): v is string => typeof v === "string"),
  );
  const validTags =
    submittedTagIds.size > 0
      ? await prisma.classification.findMany({
          where: { id: { in: Array.from(submittedTagIds) }, domain: "CONTRIBUTION_TAG", active: true },
          select: { id: true },
        })
      : [];
  const tagIds = validTags.map((tag) => tag.id);

  const isSubmit = intent === "submit";

  // BR-01: 제출에는 활동 또는 필요 연결이 필요하다. 임시저장은 없어도 된다.
  if (isSubmit && !activityId && !needId) {
    return NextResponse.redirect(new URL("/my/contributions/new?error=target_required", request.url));
  }
  if (isSubmit && !description) {
    return NextResponse.redirect(new URL("/my/contributions/new?error=description_required", request.url));
  }

  const fields = {
    activityId,
    needId,
    taskId,
    performedDate,
    contributionType,
    minutes,
    compensationBasis,
    description: description || null,
    referenceUrls,
  };

  const existing = await prisma.contribution.findUnique({ where: { submissionKey } });

  if (existing) {
    if (existing.contributorSubjectId !== contributorSubjectId) {
      return NextResponse.redirect(new URL("/my/contributions/new?error=forbidden", request.url));
    }
    if (existing.status !== "DRAFT" && existing.status !== "NEEDS_REVISION") {
      // BR-06: 이미 처리된 제출을 다시 눌러도 새 레코드를 만들지 않고 조용히 넘어간다.
      return NextResponse.redirect(new URL("/my/contributions", request.url));
    }
    await prisma.$transaction(async (tx) => {
      await tx.contribution.update({
        where: { id: existing.id },
        data: {
          ...fields,
          status: isSubmit ? "SUBMITTED" : existing.status,
          submittedAt: isSubmit ? new Date() : existing.submittedAt,
        },
      });
      const currentLinks = await tx.contributionClassification.findMany({
        where: { contributionId: existing.id },
      });
      const currentTagIds = new Set(currentLinks.map((link) => link.classificationId));
      const toAdd = tagIds.filter((tagId) => !currentTagIds.has(tagId));
      const toRemoveLinkIds = currentLinks
        .filter((link) => !tagIds.includes(link.classificationId))
        .map((link) => link.id);
      if (toRemoveLinkIds.length > 0) {
        await tx.contributionClassification.deleteMany({ where: { id: { in: toRemoveLinkIds } } });
      }
      if (toAdd.length > 0) {
        await tx.contributionClassification.createMany({
          data: toAdd.map((classificationId) => ({ contributionId: existing.id, classificationId })),
        });
      }
    });
    return NextResponse.redirect(new URL("/my/contributions", request.url));
  }

  const revisionOfId = typeof revisionOfIdRaw === "string" && revisionOfIdRaw ? revisionOfIdRaw : null;
  if (revisionOfId) {
    const original = await prisma.contribution.findUnique({ where: { id: revisionOfId } });
    if (!original || original.contributorSubjectId !== contributorSubjectId || original.status !== "CONFIRMED") {
      return NextResponse.redirect(new URL("/my/contributions/new?error=invalid", request.url));
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "CONT");
      const created = await tx.contribution.create({
        data: {
          displayId,
          submissionKey,
          contributorSubjectId,
          authorAccountId: active.account.id,
          revisionOfId,
          ...fields,
          status: isSubmit ? "SUBMITTED" : "DRAFT",
          submittedAt: isSubmit ? new Date() : null,
        },
      });
      if (tagIds.length > 0) {
        await tx.contributionClassification.createMany({
          data: tagIds.map((classificationId) => ({ contributionId: created.id, classificationId })),
        });
      }
    });
  } catch (error) {
    // BR-06/AT-04: 제출 버튼을 거의 동시에 두 번 눌러 두 요청이 모두 "아직 없음"을
    // 보고 각자 생성을 시도하면, 나중 요청은 submissionKey 유일 제약 위반(P2002)으로
    // 실패한다 — 오류가 아니라 이미 처리된 제출로 취급한다.
    const isUniqueViolation =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002";
    if (!isUniqueViolation) throw error;
  }

  return NextResponse.redirect(new URL("/my/contributions", request.url));
}
