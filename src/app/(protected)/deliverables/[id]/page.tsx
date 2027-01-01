import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";
import { ATTACHMENT_ACCEPT_ATTR, ATTACHMENT_MAX_SIZE_BYTES } from "@/lib/attachment-storage";
import { deliverableVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_visibility: "공개범위를 선택하세요.",
  invalid: "관련 활동을 선택하세요.",
  invalid_activity: "선택한 활동을 확인할 수 없습니다.",
  duplicate_reuse: "이 활동은 이미 재사용 사례로 등록돼 있습니다.",
  forbidden: "담당자만 처리할 수 있습니다.",
  locked: "보관된 결과물은 수정할 수 없습니다.",
  attachment_required: "첨부할 파일을 선택하세요.",
  attachment_too_large: `첨부파일은 ${Math.floor(ATTACHMENT_MAX_SIZE_BYTES / 1024 / 1024)}MB 이하만 가능합니다.`,
  attachment_type: "이미지·PDF·문서(Word/Excel/PowerPoint)·압축(ZIP)·마크다운/텍스트 파일만 첨부할 수 있습니다.",
};

const REVIEWABLE_VISIBILITIES = ["MEMBER", "TEAM", "RESTRICTED"] as const;

// 결과물 상세 — FR-17. 공개범위 결정과 재사용 사례 등록을 여기서 처리한다.
export default async function DeliverableDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { id } = await params;
  const { error } = await searchParams;

  // FR-25(가시성 필터 적용 라운드): 활동·상담 상세와 같은 원칙 — 허용되지
  // 않으면 존재를 드러내지 않도록 404와 구분 없이 처리한다.
  const visibilityWhere = await deliverableVisibilityWhere(active.account.id);
  const deliverable = await prisma.deliverable.findFirst({
    where: { id, ...visibilityWhere },
    include: {
      typeClassification: { select: { label: true } },
      authorSubject: { select: { id: true, displayId: true, name: true } },
      activity: { select: { id: true, displayId: true, title: true } },
      previousVersion: { select: { id: true, displayId: true, title: true, version: true } },
      nextVersions: { select: { id: true, displayId: true, title: true, version: true } },
      reuses: {
        include: { activity: { select: { id: true, displayId: true, title: true } } },
        orderBy: { reusedAt: "desc" },
      },
    },
  });
  if (!deliverable) {
    notFound();
  }

  const canManage = await hasAnyRole(active.account.id, DELIVERABLE_ROLES);
  const reusableActivities = canManage
    ? await prisma.activity.findMany({
        where: { archivedAt: null, id: { notIn: deliverable.reuses.map((r) => r.activityId) } },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: { id: true, displayId: true, title: true },
      })
    : [];
  // 첨부는 활동·상담과 같은 원칙으로 담당 권한(DELIVERABLE_ROLES) 보유자만
  // 다룬다 — 목록 자체도 다른 사람에게는 보여주지 않는다.
  const attachments = canManage
    ? await prisma.attachment.findMany({
        where: { entityType: "DELIVERABLE", entityId: deliverable.id, deletedAt: null },
        orderBy: { uploadedAt: "desc" },
      })
    : [];
  const canEditAttachments = canManage && !deliverable.archivedAt;

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/deliverables">결과물 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{deliverable.title}</h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px" }}>
          {deliverable.displayId} · {deliverable.typeClassification.label} · v{deliverable.version} ·{" "}
          <span className="badge badge-gray">{VISIBILITY_LABELS[deliverable.visibility]}</span>
        </p>
        <p style={{ margin: 0 }}>
          작성자:{" "}
          <Link href={`/admin/subjects/${deliverable.authorSubject.id}`}>
            {deliverable.authorSubject.displayId} · {deliverable.authorSubject.name}
          </Link>
        </p>
        {deliverable.activity && (
          <p style={{ margin: "8px 0 0" }}>
            관련 활동:{" "}
            <Link href={`/activities/${deliverable.activity.id}`}>
              {deliverable.activity.displayId} · {deliverable.activity.title}
            </Link>
          </p>
        )}
        {deliverable.description && <p style={{ margin: "8px 0 0" }}>{deliverable.description}</p>}
        {deliverable.licenseNote && (
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "8px 0 0" }}>
            사용권: {deliverable.licenseNote}
          </p>
        )}
        {deliverable.previousVersion && (
          <p style={{ fontSize: 13, margin: "8px 0 0" }}>
            이전 버전:{" "}
            <Link href={`/deliverables/${deliverable.previousVersion.id}`}>
              {deliverable.previousVersion.displayId} · {deliverable.previousVersion.title} (v
              {deliverable.previousVersion.version})
            </Link>
          </p>
        )}
        {deliverable.nextVersions.length > 0 && (
          <p style={{ fontSize: 13, margin: "4px 0 0" }}>
            다음 버전:{" "}
            {deliverable.nextVersions.map((next, i) => (
              <span key={next.id}>
                {i > 0 && ", "}
                <Link href={`/deliverables/${next.id}`}>v{next.version}</Link>
              </span>
            ))}
          </p>
        )}
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      {canManage && deliverable.visibility === "PENDING_REVIEW" && (
        <div style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>공개범위 결정</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {REVIEWABLE_VISIBILITIES.map((visibility) => (
              <form key={visibility} method="POST" action={`/api/deliverables/${deliverable.id}/review`}>
                <input type="hidden" name="visibility" value={visibility} />
                <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                  {VISIBILITY_LABELS[visibility]}로 결정
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
      {canManage && deliverable.visibility !== "PENDING_REVIEW" && (
        <div style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>공개범위 다시 결정</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {REVIEWABLE_VISIBILITIES.filter((v) => v !== deliverable.visibility).map((visibility) => (
              <form key={visibility} method="POST" action={`/api/deliverables/${deliverable.id}/review`}>
                <input type="hidden" name="visibility" value={visibility} />
                <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                  {VISIBILITY_LABELS[visibility]}(으)로 변경
                </button>
              </form>
            ))}
          </div>
        </div>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>재사용 사례 ({deliverable.reuses.length})</h2>
      {deliverable.reuses.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>등록된 재사용 사례가 없습니다.</p>
      ) : (
        <ul className="card-list">
          {deliverable.reuses.map((reuse) => (
            <li key={reuse.id} className="card">
              <Link href={`/activities/${reuse.activity.id}`} style={{ fontWeight: 600 }}>
                {reuse.activity.displayId} · {reuse.activity.title}
              </Link>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {reuse.reusedAt.toISOString().slice(0, 10)}
                {reuse.note && ` · ${reuse.note}`}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canManage && (
        <form method="POST" action={`/api/deliverables/${deliverable.id}/reuses/create`} className="card">
          <label htmlFor="activityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            재사용한 활동
          </label>
          <select
            id="activityId"
            name="activityId"
            required
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          >
            <option value="">선택하세요</option>
            {reusableActivities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                {activity.displayId} · {activity.title}
              </option>
            ))}
          </select>

          <label htmlFor="note" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            메모(선택)
          </label>
          <input
            id="note"
            name="note"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
          />

          <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
            재사용 사례 등록
          </button>
        </form>
      )}

      {canManage && (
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
                action={`/api/deliverables/${deliverable.id}/attachments`}
                encType="multipart/form-data"
                style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}
              >
                <input type="file" name="file" accept={ATTACHMENT_ACCEPT_ATTR} />
                <button type="submit" style={{ padding: "6px 12px", fontSize: 14 }}>
                  첨부
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </section>
  );
}
