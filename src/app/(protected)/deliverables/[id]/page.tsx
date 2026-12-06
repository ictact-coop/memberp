import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { VISIBILITY_LABELS } from "@/lib/activity-labels";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_visibility: "공개범위를 선택하세요.",
  invalid: "관련 활동을 선택하세요.",
  invalid_activity: "선택한 활동을 확인할 수 없습니다.",
  duplicate_reuse: "이 활동은 이미 재사용 사례로 등록돼 있습니다.",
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

  const deliverable = await prisma.deliverable.findUnique({
    where: { id },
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
    </section>
  );
}
