import { notFound, redirect } from "next/navigation";
import type { ContributionEvidenceLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { generateToken } from "@/lib/auth/crypto";
import {
  CONTRIBUTION_TYPE_LABELS,
  COMPENSATION_BASIS_LABELS,
  EVIDENCE_LEVEL_LABELS,
} from "@/lib/contribution-labels";
import { ATTACHMENT_ACCEPT_ATTR, ATTACHMENT_MAX_SIZE_BYTES } from "@/lib/attachment-storage";
import { activityVisibilityWhere } from "@/lib/visibility";

const ERROR_MESSAGES: Record<string, string> = {
  no_subject: "계정에 연결된 사람 정보가 없습니다. 사무국에 문의하세요.",
  invalid: "요청을 처리할 수 없습니다. 다시 시도하세요.",
  forbidden: "본인이 작성한 기여만 수정할 수 있습니다.",
  target_required: "제출하려면 활동 또는 상담·수요를 선택해야 합니다.",
  invalid_task: "선택한 세부 활동(할 일)을 확인할 수 없습니다. 같은 활동의 할 일만 고를 수 있습니다.",
  description_required: "제출하려면 한 일을 입력해야 합니다.",
  invalid_minutes: "시간은 0 이상의 숫자여야 합니다.",
  locked: "제출·확인된 기여에는 첨부파일을 추가·삭제할 수 없습니다.",
  attachment_required: "첨부할 파일을 선택하세요.",
  attachment_too_large: `첨부파일은 ${Math.floor(ATTACHMENT_MAX_SIZE_BYTES / 1024 / 1024)}MB 이하만 가능합니다.`,
  attachment_type: "이미지·PDF·문서(Word/Excel/PowerPoint)·압축(ZIP)·마크다운/텍스트 파일만 첨부할 수 있습니다.",
  invalid_url: "참조 링크는 한 줄에 하나씩, http(s):// 로 시작하는 주소만 적을 수 있습니다.",
};

function todayInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// 기여 작성 = "기록하기" (FR-06). 세 가지 진입 경로를 한 화면에서 처리한다:
// 1) 새로 작성 2) ?id=로 임시저장·보완요청 상태를 이어 작성 3) ?reviseOf=로 확인된
// 기여의 새 버전을 시작(BR-03) — 각각 initial 값만 다르고 폼·제출 로직은 동일하다.
export default async function NewContributionPage({
  searchParams,
}: {
  searchParams: Promise<{
    id?: string;
    reviseOf?: string;
    activityId?: string;
    taskId?: string;
    error?: string;
  }>;
}) {
  const active = await requireActiveSession();
  const { id, reviseOf, activityId, taskId: taskIdParam, error } = await searchParams;

  if (!active.account.subjectId) {
    return (
      <section>
        <h1 style={{ fontSize: 20 }}>기록하기</h1>
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES.no_subject}</p>
      </section>
    );
  }
  const subjectId = active.account.subjectId;

  let heading = "오늘 한 일을 남겨주세요";
  let initial = {
    contributionId: null as string | null,
    submissionKey: generateToken(),
    revisionOfId: null as string | null,
    // /my/participation의 "이 활동으로 기록하기", 활동 상세의 "이 업무로
    // 기록하기" 링크에서 넘어온 경우 미리 선택해둔다.
    target: activityId ? `activity:${activityId}` : "",
    taskId: taskIdParam ?? (null as string | null),
    performedDate: todayInputValue(new Date()),
    contributionType: "TIME",
    minutes: "",
    compensationBasis: "UNCONFIRMED",
    description: "",
    evidenceLevel: "SELF_REPORTED" as ContributionEvidenceLevel,
    referenceUrls: "",
    tagIds: [] as string[],
  };

  if (id) {
    const existing = await prisma.contribution.findUnique({
      where: { id },
      include: { classifications: { select: { classificationId: true } } },
    });
    if (!existing || existing.contributorSubjectId !== subjectId) notFound();
    if (existing.status !== "DRAFT" && existing.status !== "NEEDS_REVISION") {
      redirect("/my/contributions");
    }
    heading = existing.status === "NEEDS_REVISION" ? "보완해서 다시 제출하세요" : "이어 작성하기";
    initial = {
      contributionId: existing.id,
      submissionKey: existing.submissionKey,
      revisionOfId: existing.revisionOfId,
      target: existing.activityId
        ? `activity:${existing.activityId}`
        : existing.needId
          ? `need:${existing.needId}`
          : "",
      taskId: existing.taskId,
      performedDate: todayInputValue(existing.performedDate),
      contributionType: existing.contributionType,
      minutes: existing.minutes?.toString() ?? "",
      compensationBasis: existing.compensationBasis,
      description: existing.description ?? "",
      evidenceLevel: existing.evidenceLevel,
      referenceUrls: existing.referenceUrls.join("\n"),
      tagIds: existing.classifications.map((link) => link.classificationId),
    };
  } else if (reviseOf) {
    const original = await prisma.contribution.findUnique({
      where: { id: reviseOf },
      include: { classifications: { select: { classificationId: true } } },
    });
    if (!original || original.contributorSubjectId !== subjectId || original.status !== "CONFIRMED") {
      notFound();
    }
    heading = "정정할 내용을 입력하세요";
    initial = {
      contributionId: null,
      submissionKey: generateToken(),
      revisionOfId: original.id,
      target: original.activityId
        ? `activity:${original.activityId}`
        : original.needId
          ? `need:${original.needId}`
          : "",
      taskId: original.taskId,
      performedDate: todayInputValue(original.performedDate),
      contributionType: original.contributionType,
      minutes: original.minutes?.toString() ?? "",
      compensationBasis: original.compensationBasis,
      description: original.description ?? "",
      evidenceLevel: "SELF_REPORTED" as ContributionEvidenceLevel,
      referenceUrls: original.referenceUrls.join("\n"),
      tagIds: original.classifications.map((link) => link.classificationId),
    };
  }

  // 세부 활동(할 일) 선택지는 활동이 이미 정해졌을 때만 보여준다 — 이 화면은
  // 전부 서버 렌더링이라(자바스크립트로 활동 선택에 맞춰 할 일 목록을 다시
  // 불러오는 것이 없다), "활동 또는 상담·수요" 드롭다운에서 방금 고른 값에는
  // 반응하지 못한다. 대신 활동 상세의 "이 업무로 기록하기"·내 참여의 "이
  // 활동으로 기록하기" 링크로 들어오거나(둘 다 activityId를 쿼리로 넘긴다),
  // 이어 작성·정정처럼 이미 활동이 정해진 기록을 열 때만 그 활동의 할 일을
  // 보여준다.
  const resolvedActivityId = initial.target.startsWith("activity:")
    ? initial.target.slice("activity:".length)
    : null;

  // FR-25(가시성 필터 적용 라운드): 기록 대상 활동 목록도 제목·존재 정보가
  // 새어 나가지 않도록 /activities 목록과 같은 가시성 필터를 쓴다.
  const activityVisibility = await activityVisibilityWhere(active.account.id);

  const [activities, needs, tasks, attachments, tagOptions] = await Promise.all([
    prisma.activity.findMany({
      where: { archivedAt: null, supersededByActivityId: null, ...activityVisibility },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, title: true },
    }),
    prisma.need.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, title: true },
    }),
    resolvedActivityId
      ? prisma.task.findMany({
          where: { activityId: resolvedActivityId, status: { not: "CANCELLED" } },
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true },
        })
      : Promise.resolve([]),
    initial.contributionId
      ? prisma.attachment.findMany({
          where: { contributionId: initial.contributionId, deletedAt: null },
          orderBy: { uploadedAt: "asc" },
        })
      : Promise.resolve([]),
    // 편집 체크박스에는 활성 태그 전부에, 이미 이 기여에 붙어 있는데 그사이
    // 사용 중지된 태그가 있으면 그것도 더해 보여준다(활동 태그와 같은 원칙).
    prisma.classification.findMany({
      where: {
        domain: "CONTRIBUTION_TAG",
        OR: [{ active: true }, { id: { in: initial.tagIds } }],
      },
      orderBy: { label: "asc" },
    }),
  ]);
  // id로 들어온 이상 위에서 이미 DRAFT/NEEDS_REVISION 상태만 통과시켰으므로
  // (그 외 상태는 위에서 redirect), 여기 도달했다면 항상 첨부를 추가·삭제할 수 있다.
  const canEditAttachments = initial.contributionId !== null;

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>{heading}</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}
      {initial.revisionOfId && (
        <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
          확인된 기존 기록을 정정하는 새 버전입니다. 제출해 확인되면 이전 값을 대체합니다.
        </p>
      )}

      <form method="POST" action="/api/contributions/save" className="card">
        <input type="hidden" name="submissionKey" value={initial.submissionKey} />
        {initial.revisionOfId && (
          <input type="hidden" name="revisionOfId" value={initial.revisionOfId} />
        )}

        <label htmlFor="target" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          활동 또는 상담·수요
        </label>
        <select
          id="target"
          name="target"
          defaultValue={initial.target}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택 안 함 (임시저장만 가능)</option>
          {activities.map((activity) => (
            <option key={activity.id} value={`activity:${activity.id}`}>
              [활동] {activity.title}
            </option>
          ))}
          {needs.map((need) => (
            <option key={need.id} value={`need:${need.id}`}>
              [상담] {need.title}
            </option>
          ))}
        </select>

        {resolvedActivityId && tasks.length > 0 && (
          <>
            <label htmlFor="taskId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              세부 활동(할 일) — 선택
            </label>
            <select
              id="taskId"
              name="taskId"
              defaultValue={initial.taskId ?? ""}
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
            >
              <option value="">선택 안 함(활동 전체에 대한 기록)</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </>
        )}

        <label htmlFor="performedDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          날짜
        </label>
        <input
          id="performedDate"
          name="performedDate"
          type="date"
          defaultValue={initial.performedDate}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="description" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          한 일
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={initial.description}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="contributionType" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          기여 유형
        </label>
        <select
          id="contributionType"
          name="contributionType"
          defaultValue={initial.contributionType}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          {Object.entries(CONTRIBUTION_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <label htmlFor="minutes" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          시간(분) — 모르면 비워두세요
        </label>
        <input
          id="minutes"
          name="minutes"
          type="number"
          min={0}
          inputMode="numeric"
          defaultValue={initial.minutes}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="compensationBasis" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          유·무급
        </label>
        <select
          id="compensationBasis"
          name="compensationBasis"
          defaultValue={initial.compensationBasis}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        >
          {Object.entries(COMPENSATION_BASIS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        {tagOptions.length > 0 && (
          <fieldset style={{ border: "1px solid #e0e0e0", padding: 10, marginBottom: 12 }}>
            <legend style={{ fontSize: 14 }}>태그</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {tagOptions.map((option) => (
                <label key={option.id} style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
                  <input
                    type="checkbox"
                    name="tagIds"
                    value={option.id}
                    defaultChecked={initial.tagIds.includes(option.id)}
                  />
                  {option.label}
                  {!option.active && " (사용 중지됨)"}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <label htmlFor="referenceUrls" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          참조 링크 — 한 줄에 하나씩
        </label>
        <textarea
          id="referenceUrls"
          name="referenceUrls"
          rows={3}
          defaultValue={initial.referenceUrls}
          placeholder={"https://example.com/문서"}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16, boxSizing: "border-box" }}
        />

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="submit"
            name="intent"
            value="draft"
            style={{ flex: 1, padding: "10px 16px", fontSize: 16 }}
          >
            임시저장
          </button>
          <button
            type="submit"
            name="intent"
            value="submit"
            style={{ flex: 1, padding: "10px 16px", fontSize: 16, fontWeight: 700 }}
          >
            제출
          </button>
        </div>
      </form>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>증빙 첨부</h2>
      {!canEditAttachments ? (
        <p className="card" style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
          첨부파일은 먼저 임시저장한 뒤, 내 기여 목록의 "이어 작성" 화면에서 추가할 수 있습니다.
        </p>
      ) : (
        <div className="card">
          <span className="badge badge-blue">{EVIDENCE_LEVEL_LABELS[initial.evidenceLevel]}</span>
          {attachments.length === 0 ? (
            <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 0 }}>
              아직 첨부한 파일이 없습니다.
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, marginTop: 10 }}>
              {attachments.map((attachment) => (
                <li key={attachment.id} style={{ fontSize: 14, marginBottom: 6 }}>
                  <a href={`/api/attachments/${attachment.id}/download`} style={{ fontWeight: 600 }}>
                    {attachment.fileName}
                  </a>{" "}
                  <form
                    method="POST"
                    action={`/api/attachments/${attachment.id}/delete`}
                    style={{ display: "inline" }}
                  >
                    <button
                      type="submit"
                      className="btn-outline"
                      style={{ fontSize: 12, padding: "2px 8px" }}
                    >
                      삭제
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form
            method="POST"
            action={`/api/contributions/${initial.contributionId}/attachments`}
            encType="multipart/form-data"
            style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}
          >
            <input type="file" name="file" accept={ATTACHMENT_ACCEPT_ATTR} />
            <button type="submit" style={{ padding: "6px 12px", fontSize: 14 }}>
              첨부
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
