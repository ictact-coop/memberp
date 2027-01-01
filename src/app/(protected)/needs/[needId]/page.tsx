import { notFound } from "next/navigation";
import Link from "next/link";
import { NeedCloseType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { ACTIVITY_OPERATIONS_ROLES, hasAnyRole } from "@/lib/auth/roles";
import {
  NEED_CHANNEL_LABELS,
  NEED_CLOSE_TYPE_LABELS,
  NEED_STATUS_BADGE_TONE,
  NEED_STATUS_LABELS,
} from "@/lib/need-labels";
import { NEED_TRANSITION_LABELS, availableNeedTransitions } from "@/lib/need-status";
import { ATTACHMENT_ACCEPT_ATTR, ATTACHMENT_MAX_SIZE_BYTES } from "@/lib/attachment-storage";
import { needVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "담당 상담·수요만 처리할 수 있습니다.",
  locked: "사업화·종결된 상담·수요는 수정할 수 없습니다.",
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  reason_required: "사유를 입력해야 합니다.",
  missing_next_action_date: "다음 행동일을 먼저 채워야 합니다.",
  missing_proposal_fields: "대상(수혜)과 다음 행동(대안)을 먼저 채워야 합니다.",
  missing_activity: "연결할 활동을 선택해야 합니다.",
  invalid_activity: "선택한 활동을 확인할 수 없습니다.",
  invalid_beneficiary: "선택한 대상을 확인할 수 없습니다.",
  invalid_close_type: "종결 유형을 선택해야 합니다.",
  attachment_required: "첨부할 파일을 선택하세요.",
  attachment_too_large: `첨부파일은 ${Math.floor(ATTACHMENT_MAX_SIZE_BYTES / 1024 / 1024)}MB 이하만 가능합니다.`,
  attachment_type: "이미지·PDF·문서(Word/Excel/PowerPoint)·압축(ZIP)·마크다운/텍스트 파일만 첨부할 수 있습니다.",
};

// 상담·수요 상세 — FR-08. v0.1 §3.1 상태 전이를 담당자(assigneeAccountId)만 처리한다
// (활동 상태 전이와 같은 원칙).
export default async function NeedDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ needId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { needId } = await params;
  const { error } = await searchParams;

  // FR-25(가시성 필터 적용 라운드): 활동 상세와 같은 원칙 — 허용되지
  // 않으면 존재를 드러내지 않도록 404와 구분 없이 처리한다.
  const visibilityWhere = await needVisibilityWhere(active.account.id);
  const need = await prisma.need.findFirst({
    where: { id: needId, ...visibilityWhere },
    include: {
      raisedBySubject: { select: { name: true } },
      beneficiarySubject: { select: { name: true } },
      activityLinks: { include: { activity: { select: { displayId: true, title: true } } } },
      _count: { select: { contributions: true } },
      followsUpOn: { select: { id: true, displayId: true, title: true } },
      followUps: { select: { id: true, displayId: true, title: true, status: true } },
    },
  });
  if (!need) {
    notFound();
  }

  const isAssignee = need.assigneeAccountId === active.account.id;
  const canCreateNeeds = await hasAnyRole(active.account.id, ACTIVITY_OPERATIONS_ROLES);
  const actions = availableNeedTransitions(need.status);

  const [activities, subjects] = await Promise.all([
    actions.includes("convert")
      ? prisma.activity.findMany({
          where: { archivedAt: null, supersededByActivityId: null },
          orderBy: { createdAt: "desc" },
          select: { id: true, displayId: true, title: true },
        })
      : Promise.resolve([]),
    actions.includes("propose") && !need.beneficiarySubjectId
      ? prisma.subject.findMany({
          where: { archivedAt: null },
          orderBy: { name: "asc" },
          take: 200,
          select: { id: true, displayId: true, name: true },
        })
      : Promise.resolve([]),
  ]);

  // 첨부는 담당자만 다룬다(다운로드 권한과 같은 원칙) — 목록 자체를 다른 사람에게는
  // 보여주지 않는다.
  const attachments = isAssignee
    ? await prisma.attachment.findMany({
        where: { entityType: "NEED", entityId: need.id, deletedAt: null },
        orderBy: { uploadedAt: "desc" },
      })
    : [];
  const canEditAttachments = need.status !== "CLOSED" && need.status !== "CONVERTED";

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{need.displayId}</p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{need.title}</h1>
      {need.followsUpOn && (
        <p className="notice-banner">
          이 상담·수요는{" "}
          <Link href={`/needs/${need.followsUpOn.id}`}>
            {need.followsUpOn.displayId} · {need.followsUpOn.title}
          </Link>
          의 후속입니다.
        </p>
      )}
      {canCreateNeeds && need.status === "CLOSED" && (
        <p>
          <Link href={`/needs/new?followsUpOnNeedId=${need.id}`} style={{ fontSize: 13, fontWeight: 600 }}>
            후속 상담·수요 만들기 →
          </Link>
        </p>
      )}
      {isAssignee && need.status !== "CLOSED" && need.status !== "CONVERTED" && (
        <p>
          <Link href={`/needs/${need.id}/edit`} style={{ fontSize: 13, fontWeight: 600 }}>
            상담·수요 정보 수정 →
          </Link>
        </p>
      )}
      {isAssignee && (
        <p>
          <Link
            href={`/my/audit-log?entityType=Need&entityId=${need.id}`}
            style={{ fontSize: 13, fontWeight: 600 }}
          >
            이 상담·수요 변경 이력 →
          </Link>
        </p>
      )}

      <div className="card">
        <span className={`badge ${NEED_STATUS_BADGE_TONE[need.status]}`}>
          {NEED_STATUS_LABELS[need.status]}
        </span>
        <p style={{ color: "var(--color-text-muted)", margin: "10px 0" }}>{need.content}</p>
        <dl style={{ margin: 0, fontSize: 13, color: "var(--color-text-muted)", lineHeight: 1.9 }}>
          <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>접수 경로</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{NEED_CHANNEL_LABELS[need.channel]}</dd>
          <br />
          <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>접수일</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
            {need.receivedAt.toISOString().slice(0, 10)}
          </dd>
          {need.raisedBySubject && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                제기한 사람·단체
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{need.raisedBySubject.name}</dd>
            </>
          )}
          {need.beneficiarySubject && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                대상(수혜) 사람·단체
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{need.beneficiarySubject.name}</dd>
            </>
          )}
          {need.nextAction && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                다음 행동(대안)
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{need.nextAction}</dd>
            </>
          )}
          {need.nextActionDate && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                다음 행동일
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {need.nextActionDate.toISOString().slice(0, 10)}
              </dd>
            </>
          )}
          {need.closeType && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                종결 유형
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {NEED_CLOSE_TYPE_LABELS[need.closeType]}
              </dd>
            </>
          )}
          {need.closeReason && (
            <>
              <br />
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>
                종결 사유
              </dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{need.closeReason}</dd>
            </>
          )}
          <br />
          <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>관련 기여</dt>
          <dd style={{ display: "inline", margin: "0 0 0 6px" }}>{need._count.contributions}건</dd>
        </dl>
      </div>

      {need.activityLinks.length > 0 && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>연결된 활동</h2>
          <ul className="card-list">
            {need.activityLinks.map((link) => (
              <li key={link.id} className="card" style={{ padding: 12 }}>
                <Link href={`/activities/${link.activityId}`} style={{ fontWeight: 600 }}>
                  {link.activity.displayId} · {link.activity.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {need.followUps.length > 0 && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>후속 상담·수요</h2>
          <ul className="card-list">
            {need.followUps.map((followUp) => (
              <li key={followUp.id} className="card" style={{ padding: 12 }}>
                <Link href={`/needs/${followUp.id}`} style={{ fontWeight: 600 }}>
                  {followUp.displayId} · {followUp.title}
                </Link>{" "}
                <span className={`badge ${NEED_STATUS_BADGE_TONE[followUp.status]}`}>
                  {NEED_STATUS_LABELS[followUp.status]}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {isAssignee && (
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
                action={`/api/needs/${need.id}/attachments`}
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

      {isAssignee && (
        <div style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>상태 관리</h2>
          {actions.length === 0 ? (
            <p className="card" style={{ color: "var(--color-text-muted)" }}>
              {need.status === "CONVERTED" ? "사업화되어 더 진행할 처리가 없습니다." : "종결된 상담·수요입니다."}
            </p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {actions.map((action) => (
                <form
                  key={action}
                  method="POST"
                  action={`/api/needs/${need.id}/transition`}
                  className="card"
                  style={{ padding: 12 }}
                >
                  <input type="hidden" name="action" value={action} />

                  {action === "review" && !need.nextActionDate && (
                    <>
                      <label
                        htmlFor="nextActionDate"
                        style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                      >
                        다음 행동일
                      </label>
                      <input
                        id="nextActionDate"
                        name="nextActionDate"
                        type="date"
                        required
                        style={{ width: 200, padding: 6, fontSize: 14, marginBottom: 6 }}
                      />
                    </>
                  )}

                  {action === "propose" && !need.beneficiarySubjectId && (
                    <>
                      <label
                        htmlFor="beneficiarySubjectId"
                        style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                      >
                        대상(수혜) 사람·단체
                      </label>
                      <select
                        id="beneficiarySubjectId"
                        name="beneficiarySubjectId"
                        required
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      >
                        {subjects.map((subject) => (
                          <option key={subject.id} value={subject.id}>
                            {subject.displayId} · {subject.name}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  {action === "propose" && !need.nextAction && (
                    <>
                      <label htmlFor="nextAction" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                        다음 행동(대안)
                      </label>
                      <input
                        id="nextAction"
                        name="nextAction"
                        required
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      />
                    </>
                  )}

                  {action === "convert" && (
                    <>
                      <label htmlFor="activityId" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                        연결할 활동
                      </label>
                      <select
                        id="activityId"
                        name="activityId"
                        required
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      >
                        {activities.map((activity) => (
                          <option key={activity.id} value={activity.id}>
                            {activity.displayId} · {activity.title}
                          </option>
                        ))}
                      </select>
                    </>
                  )}

                  {action === "hold" && (
                    <>
                      <label htmlFor="reason-hold" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                        보류 사유
                      </label>
                      <textarea
                        id="reason-hold"
                        name="reason"
                        required
                        rows={2}
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      />
                      <label htmlFor="reviewDate" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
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

                  {action === "close" && (
                    <>
                      <label htmlFor="closeType" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                        종결 유형
                      </label>
                      <select
                        id="closeType"
                        name="closeType"
                        required
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      >
                        {Object.values(NeedCloseType).map((value) => (
                          <option key={value} value={value}>
                            {NEED_CLOSE_TYPE_LABELS[value]}
                          </option>
                        ))}
                      </select>
                      <label htmlFor="reason-close" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                        종결 사유
                      </label>
                      <textarea
                        id="reason-close"
                        name="reason"
                        required
                        rows={2}
                        style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                      />
                    </>
                  )}

                  <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                    {NEED_TRANSITION_LABELS[action]}
                  </button>
                </form>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
