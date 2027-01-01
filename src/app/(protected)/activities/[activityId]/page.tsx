import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import {
  ASSIGNMENT_ROLE_OPTIONS,
  ASSIGNMENT_STATUS_LABELS,
  REOPENABLE_ASSIGNMENT_STATUSES,
} from "@/lib/assignment-labels";
import { ACTIVITY_STATUS_BADGE_TONE, ACTIVITY_STATUS_LABELS, MISSION_LABELS } from "@/lib/activity-labels";
import {
  ACTIVITY_TRANSITION_LABELS,
  ACTIVITY_TRANSITION_REASON_LABELS,
  availableActivityTransitions,
} from "@/lib/activity-status";
import { ATTACHMENT_ACCEPT_ATTR, ATTACHMENT_MAX_SIZE_BYTES } from "@/lib/attachment-storage";
import { TASK_STATUS_BADGE_TONE, TASK_STATUS_LABELS } from "@/lib/task-labels";
import {
  SELF_SERVICE_TASK_ACTIONS,
  TASK_TRANSITION_LABELS,
  availableTaskTransitions,
} from "@/lib/task-status";
import { EVALUATION_TIMING_LABELS } from "@/lib/education-labels";
import { activityVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "요청을 처리할 수 없습니다.",
  already_applied: "이미 신청했거나 참여 중인 활동입니다.",
  forbidden: "담당 활동의 신청만 처리할 수 있습니다.",
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  reason_required: "사유를 입력해야 합니다.",
  missing_planned_dates: "승인 요청 전에 시작·종료 예정일을 먼저 채워야 합니다.",
  locked: "종료·취소된 활동은 수정할 수 없습니다. 수정은 정정 이력으로 남겨야 합니다.",
  not_locked: "진행 중인 활동은 정정 이력이 아니라 활동 정보 수정을 쓰세요.",
  already_revised: "이미 정정된 활동입니다. 최신 버전을 보여드립니다.",
  attachment_required: "첨부할 파일을 선택하세요.",
  attachment_too_large: `첨부파일은 ${Math.floor(ATTACHMENT_MAX_SIZE_BYTES / 1024 / 1024)}MB 이하만 가능합니다.`,
  attachment_type: "이미지·PDF·문서(Word/Excel/PowerPoint)·압축(ZIP)·마크다운/텍스트 파일만 첨부할 수 있습니다.",
  invalid_task: "업무 제목을 입력하세요.",
  invalid_assignee: "선택한 담당자 계정을 확인할 수 없습니다.",
  invalid_participant: "참여자를 등록된 사람 또는 직접 입력 중 하나로만 입력하세요.",
  invalid_attendance: "출석 일시를 입력하세요.",
  duplicate_attendance: "이미 등록된 참여자의 출석입니다(과정 내 중복).",
  invalid_evaluation: "평가 시점(사전/사후)을 선택하세요.",
  invalid_score: "점수를 숫자로 입력하세요.",
  duplicate_evaluation: "이미 같은 시점(사전/사후)으로 응답한 참여자입니다.",
  invalid_url: "참조 링크는 한 줄에 하나씩, http(s):// 로 시작하는 주소만 적을 수 있습니다.",
  too_many_urls: "참조 링크는 20개까지만 등록할 수 있습니다.",
};

// 활동 상세 — FR-04, FR-05(참여 신청·배치)
export default async function ActivityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ activityId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { activityId } = await params;
  const { error } = await searchParams;

  // FR-25(가시성 필터 적용 라운드): 목록(/activities)과 같은 where 조각을
  // 그대로 재사용한다 — 허용되지 않는 열람은 존재를 드러내지 않도록 404와
  // 구분 없이 처리한다.
  const visibilityWhere = await activityVisibilityWhere(active.account.id);
  const activity = await prisma.activity.findFirst({
    where: { id: activityId, ...visibilityWhere },
    include: {
      assignments: {
        include: { subject: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
      parentActivity: { select: { id: true, displayId: true, title: true } },
      childActivities: {
        where: { archivedAt: null },
        orderBy: { createdAt: "desc" },
        select: { id: true, displayId: true, title: true },
      },
      revisionOf: { select: { id: true, displayId: true, title: true } },
      revisions: { select: { id: true, displayId: true, title: true } },
      classifications: { include: { classification: true } },
      tasks: { orderBy: { createdAt: "desc" } },
      attendances: { include: { participantSubject: { select: { name: true } } }, orderBy: { attendedAt: "desc" } },
      evaluations: { include: { participantSubject: { select: { name: true } } }, orderBy: { submittedAt: "desc" } },
    },
  });

  if (!activity) {
    notFound();
  }

  const isManager = activity.managerAccountId === active.account.id;
  // 결재 위임(v0.1 §4.10): approverAccountId가 있고 지금 승인 대기 상태면 승인·
  // 반려는 위임받은 계정 몫이다 — 책임자 본인은 자기 결재를 할 수 없다.
  const isApprover = activity.approverAccountId !== null && activity.approverAccountId === active.account.id;
  const isDelegatedApprovalPending =
    activity.status === "PENDING_APPROVAL" && activity.approverAccountId !== null;
  const canManageStatus = isDelegatedApprovalPending ? isApprover : isManager;
  const approverAccount =
    activity.approverAccountId && (isManager || isApprover)
      ? await prisma.account.findUnique({
          where: { id: activity.approverAccountId },
          select: { email: true, phone: true },
        })
      : null;
  const myAssignment = active.account.subjectId
    ? activity.assignments.find((assignment) => assignment.subjectId === active.account.subjectId)
    : undefined;
  const canApply = !myAssignment || REOPENABLE_ASSIGNMENT_STATUSES.includes(myAssignment.status);

  const pendingForManager = activity.assignments.filter((assignment) => assignment.status === "PROPOSED");
  const rosterForManager = activity.assignments.filter(
    (assignment) => assignment.status === "ACCEPTED" || assignment.status === "IN_PROGRESS",
  );

  // 첨부는 책임자만 다룬다(다운로드 권한과 같은 원칙) — 목록 자체를 다른 사람에게는
  // 보여주지 않는다.
  const attachments = isManager
    ? await prisma.attachment.findMany({
        where: { entityType: "ACTIVITY", entityId: activity.id, deletedAt: null },
        orderBy: { uploadedAt: "desc" },
      })
    : [];
  const isLocked = activity.status === "CLOSED" || activity.status === "CANCELLED";
  const canEditAttachments = !isLocked;
  const supersededBy = activity.revisions[0];

  const currentServiceTags = activity.classifications
    .map((link) => link.classification)
    .filter((c) => c.domain === "ACTIVITY_SERVICE");
  // 편집 체크박스에는 활성 분류 전부에, 이미 이 활동에 붙어 있는데 그사이
  // 사용 중지된 분류가 있으면 그것도 더해 보여준다 — 안 하면 체크박스에서
  // 사라진 채로 저장 시 조용히 태그가 떨어져 나가게 된다(분류 관리 화면의
  // "사용 중지" 개념과 같은 원칙: 지운 게 아니라 새로 고를 수 없을 뿐).
  const serviceClassificationOptions = isManager && !isLocked
    ? await prisma.classification.findMany({
        where: {
          domain: "ACTIVITY_SERVICE",
          OR: [{ active: true }, { id: { in: currentServiceTags.map((c) => c.id) } }],
        },
        orderBy: { label: "asc" },
      })
    : [];

  // 활동 태그 — 서비스 분류와 같은 원칙, domain만 다르다(태그·참조 링크 라운드).
  const currentActivityTags = activity.classifications
    .map((link) => link.classification)
    .filter((c) => c.domain === "ACTIVITY_TAG");
  const activityTagOptions = isManager && !isLocked
    ? await prisma.classification.findMany({
        where: {
          domain: "ACTIVITY_TAG",
          OR: [{ active: true }, { id: { in: currentActivityTags.map((c) => c.id) } }],
        },
        orderBy: { label: "asc" },
      })
    : [];

  // 회의 분류 — 같은 원칙, domain만 다르다(회의 분류 라운드). 이 domain이 붙은
  // 활동은 "회의"로 취급돼 회의·결정 화면에 나오고, 새 결정을 등록할 때
  // 반드시 이 중 하나를 골라야 한다(Decision.activityId 필수화).
  const currentMeetingTags = activity.classifications
    .map((link) => link.classification)
    .filter((c) => c.domain === "ACTIVITY_MEETING");
  const meetingClassificationOptions = isManager && !isLocked
    ? await prisma.classification.findMany({
        where: {
          domain: "ACTIVITY_MEETING",
          OR: [{ active: true }, { id: { in: currentMeetingTags.map((c) => c.id) } }],
        },
        orderBy: { label: "asc" },
      })
    : [];

  // 업무 담당자 선택형·표시용 라벨. 선택형은 활성 계정만 보여주고, 표시는
  // (비활성화된 뒤에도 알아볼 수 있게) 이미 배정된 담당자까지 함께 조회한다.
  const assignableAccounts = isManager
    ? await prisma.account.findMany({
        where: { status: "ACTIVE" },
        orderBy: { email: "asc" },
        select: { id: true, email: true, phone: true },
      })
    : [];
  const assignedAccountIds = Array.from(
    new Set(activity.tasks.map((task) => task.assigneeAccountId).filter((id): id is string => id !== null)),
  );
  const assigneeAccounts =
    isManager && assignedAccountIds.length > 0
      ? await prisma.account.findMany({
          where: { id: { in: assignedAccountIds } },
          select: { id: true, email: true, phone: true },
        })
      : [];
  const assigneeLabelById = new Map(assigneeAccounts.map((a) => [a.id, a.email ?? a.phone ?? a.id]));

  // 업무 담당자 자가 처리: 책임자가 아니어도 자신이 배정된 업무는 볼 수 있고,
  // "시작"·"완료"만 스스로 처리할 수 있다(task-status.ts의
  // SELF_SERVICE_TASK_ACTIONS·Task 모델 주석 참고). 책임자는 여전히 전체
  // 업무 목록·등록 폼을 본다.
  const myAssignedTasks = activity.tasks.filter((task) => task.assigneeAccountId === active.account.id);
  const showTasksSection = isManager || myAssignedTasks.length > 0;
  const visibleTasks = isManager ? activity.tasks : myAssignedTasks;

  // 출석·평가 참여자 선택형 — 등록된 사람(Subject)이거나, 없으면 과정 내
  // 식별자를 직접 입력한다(Attendance/Evaluation 모델 주석 참고).
  const participantSubjects = isManager
    ? await prisma.subject.findMany({
        where: { archivedAt: null },
        orderBy: { name: "asc" },
        take: 300,
        select: { id: true, displayId: true, name: true },
      })
    : [];

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{activity.displayId}</p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{activity.title}</h1>

      {supersededBy && (
        <p className="notice-banner">
          이 활동 정보는 정정되었습니다.{" "}
          <Link href={`/activities/${supersededBy.id}`}>최신 버전({supersededBy.displayId}) 보기 →</Link>
        </p>
      )}
      {activity.revisionOf && (
        <p className="notice-banner">
          이 활동은{" "}
          <Link href={`/activities/${activity.revisionOf.id}`}>
            {activity.revisionOf.displayId} · {activity.revisionOf.title}
          </Link>
          의 정정본입니다.
        </p>
      )}
      {(supersededBy || activity.revisionOf) && (
        <p style={{ marginBottom: 16 }}>
          <Link href={`/activities/${activity.id}/lineage`} style={{ fontSize: 13, fontWeight: 600 }}>
            정정 계보 전체 보기 →
          </Link>
        </p>
      )}

      <div className="card">
        <span className={`badge ${ACTIVITY_STATUS_BADGE_TONE[activity.status]}`}>
          {ACTIVITY_STATUS_LABELS[activity.status]}
        </span>
        <p style={{ color: "var(--color-text-muted)", margin: "10px 0" }}>{activity.purpose}</p>
        <dl style={{ margin: 0, fontSize: 13, color: "var(--color-text-muted)" }}>
          <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>미션</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
            {activity.missions.map((mission) => MISSION_LABELS[mission]).join(", ") || "미지정"}
          </dd>
          <br />
          <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>참여 배정</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{activity.assignments.length}건</dd>
          {activity.parentActivity && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                상위 활동
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                <Link href={`/activities/${activity.parentActivity.id}`}>
                  {activity.parentActivity.displayId} · {activity.parentActivity.title}
                </Link>
              </dd>
            </>
          )}
          {activity.budgetBaseline !== null && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>예산</dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {Number(activity.budgetBaseline).toLocaleString("ko-KR")}원
              </dd>
            </>
          )}
          {approverAccount && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                결재 위임
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {approverAccount.email ?? approverAccount.phone}
                {isApprover ? " (나)" : ""}
              </dd>
            </>
          )}
          {activity.closeEvaluationNote && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                종료 평가
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{activity.closeEvaluationNote}</dd>
            </>
          )}
        </dl>
        {isManager && !isLocked && (
          <p style={{ marginBottom: 0 }}>
            <Link href={`/activities/${activity.id}/edit`} style={{ fontSize: 13, fontWeight: 600 }}>
              활동 정보 수정 →
            </Link>
          </p>
        )}
        {isManager && isLocked && !supersededBy && (
          <p style={{ marginBottom: 0 }}>
            <Link href={`/activities/${activity.id}/revise`} style={{ fontSize: 13, fontWeight: 600 }}>
              정정 이력 만들기 →
            </Link>
          </p>
        )}
        {isManager && (
          <p style={{ marginBottom: 0, marginTop: 6 }}>
            <Link
              href={`/my/audit-log?entityType=Activity&entityId=${activity.id}`}
              style={{ fontSize: 13, fontWeight: 600 }}
            >
              이 활동 변경 이력 →
            </Link>
          </p>
        )}
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>서비스 분류</h2>
      <div className="card">
        {currentServiceTags.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: 0 }}>
            아직 붙은 분류가 없습니다.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: isManager && !isLocked ? 10 : 0 }}>
            {currentServiceTags.map((tag) => (
              <span key={tag.id} className="badge badge-gray">
                {tag.label}
                {!tag.active && " (사용 중지됨)"}
              </span>
            ))}
          </div>
        )}
        {isManager && !isLocked && (
          <form method="POST" action={`/api/activities/${activity.id}/classify`}>
            <input type="hidden" name="domain" value="ACTIVITY_SERVICE" />
            {serviceClassificationOptions.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                등록된 서비스 분류가 없습니다. 관리자에게 등록을 요청하세요.
              </p>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                {serviceClassificationOptions.map((option) => (
                  <label key={option.id} style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
                    <input
                      type="checkbox"
                      name="classificationIds"
                      value={option.id}
                      defaultChecked={currentServiceTags.some((tag) => tag.id === option.id)}
                    />
                    {option.label}
                    {!option.active && " (사용 중지됨)"}
                  </label>
                ))}
              </div>
            )}
            {serviceClassificationOptions.length > 0 && (
              <button type="submit" style={{ padding: "6px 12px", fontSize: 13 }}>
                분류 저장
              </button>
            )}
          </form>
        )}
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>태그</h2>
      <div className="card">
        {currentActivityTags.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: 0 }}>
            아직 붙은 태그가 없습니다.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: isManager && !isLocked ? 10 : 0 }}>
            {currentActivityTags.map((tag) => (
              <span key={tag.id} className="badge badge-gray">
                {tag.label}
                {!tag.active && " (사용 중지됨)"}
              </span>
            ))}
          </div>
        )}
        {isManager && !isLocked && (
          <form method="POST" action={`/api/activities/${activity.id}/classify`}>
            <input type="hidden" name="domain" value="ACTIVITY_TAG" />
            {activityTagOptions.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                등록된 태그가 없습니다. 관리자에게 등록을 요청하세요.
              </p>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                {activityTagOptions.map((option) => (
                  <label key={option.id} style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
                    <input
                      type="checkbox"
                      name="classificationIds"
                      value={option.id}
                      defaultChecked={currentActivityTags.some((tag) => tag.id === option.id)}
                    />
                    {option.label}
                    {!option.active && " (사용 중지됨)"}
                  </label>
                ))}
              </div>
            )}
            {activityTagOptions.length > 0 && (
              <button type="submit" style={{ padding: "6px 12px", fontSize: 13 }}>
                태그 저장
              </button>
            )}
          </form>
        )}
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>회의</h2>
      <div className="card">
        {currentMeetingTags.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: 0 }}>
            이 활동은 회의로 분류돼 있지 않습니다. 회의로 분류해야 이 활동을 결정의 회의로 고를 수 있습니다.
          </p>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: isManager && !isLocked ? 10 : 0 }}>
            {currentMeetingTags.map((tag) => (
              <span key={tag.id} className="badge badge-blue">
                {tag.label}
                {!tag.active && " (사용 중지됨)"}
              </span>
            ))}
          </div>
        )}
        {isManager && !isLocked && (
          <form method="POST" action={`/api/activities/${activity.id}/classify`}>
            <input type="hidden" name="domain" value="ACTIVITY_MEETING" />
            {meetingClassificationOptions.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                등록된 회의 분류가 없습니다. 관리자에게 등록을 요청하세요.
              </p>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
                {meetingClassificationOptions.map((option) => (
                  <label key={option.id} style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}>
                    <input
                      type="checkbox"
                      name="classificationIds"
                      value={option.id}
                      defaultChecked={currentMeetingTags.some((tag) => tag.id === option.id)}
                    />
                    {option.label}
                    {!option.active && " (사용 중지됨)"}
                  </label>
                ))}
              </div>
            )}
            {meetingClassificationOptions.length > 0 && (
              <button type="submit" style={{ padding: "6px 12px", fontSize: 13 }}>
                회의 분류 저장
              </button>
            )}
          </form>
        )}
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>참조 링크</h2>
      <div className="card">
        {activity.referenceUrls.length === 0 ? (
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: 0 }}>
            아직 등록된 참조 링크가 없습니다.
          </p>
        ) : (
          <ul style={{ margin: "0 0 10px", paddingLeft: 18, fontSize: 13 }}>
            {activity.referenceUrls.map((url) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {url}
                </a>
              </li>
            ))}
          </ul>
        )}
        {isManager && !isLocked && (
          <form method="POST" action={`/api/activities/${activity.id}/reference-links`}>
            <textarea
              name="referenceUrls"
              rows={4}
              placeholder={"https://example.com/문서\nhttps://example.com/회의록"}
              defaultValue={activity.referenceUrls.join("\n")}
              style={{ width: "100%", fontSize: 13, boxSizing: "border-box" }}
            />
            <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 10px" }}>
              한 줄에 하나씩 http(s):// 로 시작하는 주소를 적으세요.
            </p>
            <button type="submit" style={{ padding: "6px 12px", fontSize: 13 }}>
              참조 링크 저장
            </button>
          </form>
        )}
      </div>

      {showTasksSection && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>
            {isManager ? `업무 (${activity.tasks.length})` : `내가 담당한 업무 (${myAssignedTasks.length})`}
          </h2>
          {visibleTasks.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)" }}>등록된 업무가 없습니다.</p>
          ) : (
            <ul className="card-list">
              {visibleTasks.map((task) => {
                const isAssignee = task.assigneeAccountId === active.account.id;
                const allowedActions = availableTaskTransitions(task.status).filter(
                  (action) => isManager || (isAssignee && SELF_SERVICE_TASK_ACTIONS.includes(action)),
                );
                return (
                  <li key={task.id} className="card">
                    <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{task.displayId}</div>
                    <div style={{ fontWeight: 600, margin: "2px 0" }}>
                      {task.title}{" "}
                      <span className={`badge ${TASK_STATUS_BADGE_TONE[task.status]}`}>
                        {TASK_STATUS_LABELS[task.status]}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                      담당:{" "}
                      {task.assigneeAccountId
                        ? isAssignee && !isManager
                          ? "나"
                          : assigneeLabelById.get(task.assigneeAccountId) ?? "알 수 없음"
                        : "미배정"}
                      {task.dueDate && ` · 기한: ${task.dueDate.toISOString().slice(0, 10)}`}
                    </div>
                    {task.description && (
                      <p style={{ fontSize: 13, margin: "6px 0 0" }}>{task.description}</p>
                    )}
                    {task.cancelReason && (
                      <p style={{ fontSize: 12, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
                        취소 사유: {task.cancelReason}
                      </p>
                    )}
                    {task.status !== "CANCELLED" && (
                      <p style={{ fontSize: 13, margin: "6px 0 0" }}>
                        <Link
                          href={`/my/contributions/new?activityId=${activity.id}&taskId=${task.id}`}
                          style={{ fontWeight: 600 }}
                        >
                          이 업무로 기록하기 →
                        </Link>
                      </p>
                    )}
                    {allowedActions.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                        {allowedActions.map((transitionAction) => (
                          <form key={transitionAction} method="POST" action={`/api/tasks/${task.id}/transition`}>
                            <input type="hidden" name="action" value={transitionAction} />
                            {transitionAction === "cancel" && (
                              <input
                                type="text"
                                name="reason"
                                placeholder="취소 사유"
                                required
                                style={{ fontSize: 12, padding: "2px 6px", marginRight: 4 }}
                              />
                            )}
                            <button type="submit" style={{ fontSize: 12, padding: "2px 8px" }}>
                              {TASK_TRANSITION_LABELS[transitionAction]}
                            </button>
                          </form>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {isManager && !isLocked && (
            <form method="POST" action={`/api/activities/${activity.id}/tasks/create`} className="card">
              <label htmlFor="task-title" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                새 업무 제목
              </label>
              <input
                id="task-title"
                name="title"
                required
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />

              <label htmlFor="task-description" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                설명(선택)
              </label>
              <textarea
                id="task-description"
                name="description"
                rows={2}
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />

              <label htmlFor="assigneeAccountId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                담당자(선택)
              </label>
              <select
                id="assigneeAccountId"
                name="assigneeAccountId"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              >
                <option value="">미배정</option>
                {assignableAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.email ?? account.phone}
                  </option>
                ))}
              </select>

              <label htmlFor="task-dueDate" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                기한(선택)
              </label>
              <input
                id="task-dueDate"
                name="dueDate"
                type="date"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
              />

              <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
                업무 등록
              </button>
            </form>
          )}
        </>
      )}

      {isManager && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>출석 ({activity.attendances.length})</h2>
          {activity.attendances.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)" }}>등록된 출석이 없습니다.</p>
          ) : (
            <ul className="card-list">
              {activity.attendances.map((attendance) => (
                <li key={attendance.id} className="card">
                  <div style={{ fontWeight: 600 }}>
                    {attendance.participantSubject?.name ?? attendance.courseIdentifier}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                    {attendance.attendedAt.toISOString().slice(0, 10)}
                    {attendance.note && ` · ${attendance.note}`}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!isLocked && (
            <form
              method="POST"
              action={`/api/activities/${activity.id}/attendances/create`}
              className="card"
            >
              <label htmlFor="attendance-participantSubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                등록된 참여자(선택)
              </label>
              <select
                id="attendance-participantSubjectId"
                name="participantSubjectId"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              >
                <option value="">선택 안 함</option>
                {participantSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.displayId} · {subject.name}
                  </option>
                ))}
              </select>

              <label htmlFor="attendance-courseIdentifier" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                또는 과정 내 식별자(선택 — 등록 안 된 참여자, 예: 이름+연락처)
              </label>
              <input
                id="attendance-courseIdentifier"
                name="courseIdentifier"
                placeholder="예: 홍길동 010-1234-5678"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: -8, marginBottom: 12 }}>
                위 둘 중 하나만 입력하세요.
              </p>

              <label htmlFor="attendedAt" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                출석일
              </label>
              <input
                id="attendedAt"
                name="attendedAt"
                type="date"
                required
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />

              <label htmlFor="attendance-note" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                메모(선택)
              </label>
              <input
                id="attendance-note"
                name="note"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
              />

              <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
                출석 등록
              </button>
            </form>
          )}

          <h2 style={{ fontSize: 16, marginTop: 24 }}>평가 ({activity.evaluations.length})</h2>
          {activity.evaluations.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)" }}>등록된 평가가 없습니다.</p>
          ) : (
            <ul className="card-list">
              {activity.evaluations.map((evaluation) => (
                <li key={evaluation.id} className="card">
                  <div style={{ fontWeight: 600 }}>
                    {evaluation.participantSubject?.name ?? evaluation.courseIdentifier}{" "}
                    <span className="badge badge-gray">{EVALUATION_TIMING_LABELS[evaluation.timing]}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                    {evaluation.submittedAt.toISOString().slice(0, 10)}
                    {evaluation.score !== null && ` · 점수: ${Number(evaluation.score)}`}
                  </div>
                  {evaluation.responseText && (
                    <p style={{ fontSize: 13, margin: "4px 0 0" }}>{evaluation.responseText}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!isLocked && (
            <form
              method="POST"
              action={`/api/activities/${activity.id}/evaluations/create`}
              className="card"
            >
              <label htmlFor="evaluation-participantSubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                등록된 참여자(선택)
              </label>
              <select
                id="evaluation-participantSubjectId"
                name="participantSubjectId"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              >
                <option value="">선택 안 함</option>
                {participantSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.displayId} · {subject.name}
                  </option>
                ))}
              </select>

              <label htmlFor="evaluation-courseIdentifier" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                또는 과정 내 식별자(선택)
              </label>
              <input
                id="evaluation-courseIdentifier"
                name="courseIdentifier"
                placeholder="예: 홍길동 010-1234-5678"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: -8, marginBottom: 12 }}>
                위 둘 중 하나만 입력하세요.
              </p>

              <label htmlFor="timing" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                시점
              </label>
              <select
                id="timing"
                name="timing"
                required
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              >
                {Object.entries(EVALUATION_TIMING_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <label htmlFor="score" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                점수(선택)
              </label>
              <input
                id="score"
                name="score"
                type="number"
                step="0.01"
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
              />

              <label htmlFor="responseText" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                응답 내용(선택)
              </label>
              <textarea
                id="responseText"
                name="responseText"
                rows={2}
                style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
              />

              <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
                평가 등록
              </button>
            </form>
          )}
        </>
      )}

      {activity.childActivities.length > 0 && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>하위 활동</h2>
          <ul className="card-list">
            {activity.childActivities.map((child) => (
              <li key={child.id} className="card" style={{ padding: 12 }}>
                <Link href={`/activities/${child.id}`} style={{ fontWeight: 600 }}>
                  {child.displayId} · {child.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {isManager && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>첨부파일</h2>
          <div className="card">
            {attachments.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 0 }}>
                아직 첨부한 파일이 없습니다.
              </p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0 }}>
                {attachments.map((attachment) => (
                  <li key={attachment.id} style={{ fontSize: 14, marginBottom: 6 }}>
                    <a href={`/api/attachments/${attachment.id}/download`} style={{ fontWeight: 600 }}>
                      {attachment.fileName}
                    </a>{" "}
                    {canEditAttachments && (
                      <form
                        method="POST"
                        action={`/api/attachments/${attachment.id}/delete`}
                        style={{ display: "inline" }}
                      >
                        <button type="submit" className="btn-outline" style={{ fontSize: 12, padding: "2px 8px" }}>
                          삭제
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {canEditAttachments && (
              <form
                method="POST"
                action={`/api/activities/${activity.id}/attachments`}
                encType="multipart/form-data"
                style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}
              >
                <input
                  type="file"
                  name="file"
                  accept={ATTACHMENT_ACCEPT_ATTR}
                />
                <button type="submit" style={{ padding: "6px 12px", fontSize: 14 }}>
                  첨부
                </button>
              </form>
            )}
          </div>
        </>
      )}

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      {isManager && !canManageStatus && (
        <p className="card" style={{ color: "var(--color-text-muted)", marginTop: 16 }}>
          이 활동은 {approverAccount?.email ?? approverAccount?.phone}에게 결재를 위임했습니다. 승인·반려
          대기 중입니다.
        </p>
      )}

      {canManageStatus && (
        <div style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>상태 관리</h2>
          {availableActivityTransitions(activity.status).length === 0 ? (
            <p className="card" style={{ color: "var(--color-text-muted)" }}>
              {activity.status === "CLOSED"
                ? "종료된 활동입니다. 수정은 정정 이력으로 남겨야 합니다."
                : "취소된 활동입니다."}
            </p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {availableActivityTransitions(activity.status).map((transitionAction) => {
                const reasonLabel = ACTIVITY_TRANSITION_REASON_LABELS[transitionAction];
                return (
                  <form
                    key={transitionAction}
                    method="POST"
                    action={`/api/activities/${activity.id}/transition`}
                    className="card"
                    style={{ padding: 12 }}
                  >
                    <input type="hidden" name="action" value={transitionAction} />
                    {reasonLabel && (
                      <>
                        <label
                          htmlFor={`reason-${transitionAction}`}
                          style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                        >
                          {reasonLabel}
                        </label>
                        <textarea
                          id={`reason-${transitionAction}`}
                          name="reason"
                          required
                          rows={2}
                          style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                        />
                      </>
                    )}
                    {transitionAction === "hold" && (
                      <>
                        <label
                          htmlFor="reviewDate"
                          style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                        >
                          재검토일 (선택)
                        </label>
                        <input
                          id="reviewDate"
                          name="reviewDate"
                          type="date"
                          style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                        />
                      </>
                    )}
                    <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                      {ACTIVITY_TRANSITION_LABELS[transitionAction]}
                    </button>
                  </form>
                );
              })}
            </div>
          )}
        </div>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>내 참여</h2>
      {supersededBy ? (
        <p style={{ color: "var(--color-text-muted)" }}>
          정정된 활동입니다. 최신 버전에서 참여 현황을 확인하세요.
        </p>
      ) : !active.account.subjectId ? (
        <p style={{ color: "var(--color-danger)" }}>계정에 연결된 사람 정보가 없어 신청할 수 없습니다.</p>
      ) : myAssignment && !canApply ? (
        <div className="card">
          <p style={{ margin: 0 }}>
            {ASSIGNMENT_STATUS_LABELS[myAssignment.status]} · 역할: {myAssignment.role}
          </p>
          {myAssignment.status === "PROPOSED" && (
            <form
              method="POST"
              action={`/api/activity-assignments/${myAssignment.id}/withdraw`}
              style={{ marginTop: 8 }}
            >
              <button type="submit" className="btn-outline" style={{ padding: "8px 14px", fontSize: 14 }}>
                신청 철회
              </button>
            </form>
          )}
        </div>
      ) : (
        <form method="POST" action="/api/activity-assignments/apply" className="card">
          <input type="hidden" name="activityId" value={activity.id} />
          <label htmlFor="role" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            역할
          </label>
          <select
            id="role"
            name="role"
            defaultValue={ASSIGNMENT_ROLE_OPTIONS[0]}
            style={{ padding: 10, fontSize: 16, marginBottom: 12, marginRight: 8 }}
          >
            {ASSIGNMENT_ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
            참여 신청
          </button>
        </form>
      )}

      {isManager && !supersededBy && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>신청 대기 ({pendingForManager.length})</h2>
          {pendingForManager.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)" }}>대기 중인 신청이 없습니다.</p>
          ) : (
            <ul className="card-list">
              {pendingForManager.map((assignment) => (
                <li key={assignment.id} className="card">
                  {assignment.subject.name} · {assignment.role}
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <form method="POST" action={`/api/activity-assignments/${assignment.id}/accept`}>
                      <button type="submit" style={{ padding: "6px 12px", fontSize: 14 }}>
                        수락
                      </button>
                    </form>
                    <form method="POST" action={`/api/activity-assignments/${assignment.id}/reject`}>
                      <button
                        type="submit"
                        className="btn-outline"
                        style={{ padding: "6px 12px", fontSize: 14 }}
                      >
                        거절
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h2 style={{ fontSize: 16, marginTop: 24 }}>참여 중 ({rosterForManager.length})</h2>
          {rosterForManager.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)" }}>참여 중인 사람이 없습니다.</p>
          ) : (
            <ul className="card-list">
              {rosterForManager.map((assignment) => (
                <li key={assignment.id} className="card">
                  {assignment.subject.name} · {assignment.role} · {ASSIGNMENT_STATUS_LABELS[assignment.status]}
                  <form method="POST" action={`/api/activity-assignments/${assignment.id}/end`}>
                    <button
                      type="submit"
                      className="btn-outline"
                      style={{ padding: "6px 12px", fontSize: 14, marginTop: 8 }}
                    >
                      종료 처리
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {!supersededBy && (
        <p style={{ fontSize: 13, marginTop: 24 }}>
          <a href={`/my/contributions/new?activityId=${activity.id}`} style={{ fontWeight: 600 }}>
            기여 작성 →
          </a>
        </p>
      )}
    </section>
  );
}
