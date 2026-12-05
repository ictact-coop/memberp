import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { RESOURCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { RESOURCE_STATUS_BADGE_TONE, RESOURCE_STATUS_LABELS } from "@/lib/resource-labels";
import { RESOURCE_TRANSITION_LABELS, availableResourceTransitions } from "@/lib/resource-status";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_transition: "지금 상태에서는 그 처리를 할 수 없습니다.",
  reason_required: "사유를 입력해야 합니다.",
  missing_holder: "대여자를 선택하세요.",
  invalid_holder: "선택한 대여자를 확인할 수 없습니다.",
};

// 자원 상세 — FR-21. 전체 변경 이력은 별도 테이블 없이 감사기록 화면에서 본다
// (Resource 모델 주석 참고) — RESOURCE_ROLES 보유자에게만 그 링크를 보여준다
// (/admin/audit-log 자체가 같은 역할 게이트라 접근 자격이 맞아떨어진다).
export default async function ResourceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { id } = await params;
  const { error } = await searchParams;

  const resource = await prisma.resource.findUnique({
    where: { id },
    include: { currentHolder: { select: { id: true, displayId: true, name: true } } },
  });
  if (!resource) {
    notFound();
  }

  const canManage = await hasAnyRole(active.account.id, RESOURCE_ROLES);
  const subjects =
    canManage && resource.status === "AVAILABLE"
      ? await prisma.subject.findMany({
          where: { archivedAt: null },
          orderBy: { name: "asc" },
          take: 300,
          select: { id: true, displayId: true, name: true },
        })
      : [];

  const transitions = availableResourceTransitions(resource.status);

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/resources">자원 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>{resource.name}</h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: "0 0 10px" }}>
          {resource.displayId}{" "}
          <span className={`badge ${RESOURCE_STATUS_BADGE_TONE[resource.status]}`}>
            {RESOURCE_STATUS_LABELS[resource.status]}
          </span>
        </p>
        {resource.description && <p style={{ margin: "0 0 10px" }}>{resource.description}</p>}
        <dl style={{ margin: 0, fontSize: 13, color: "var(--color-text-muted)" }}>
          {resource.acquiredAt && (
            <>
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>확보일</dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {resource.acquiredAt.toISOString().slice(0, 10)}
              </dd>
              <br />
            </>
          )}
          {resource.currentHolder && (
            <>
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>대여자</dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {resource.currentHolder.displayId} · {resource.currentHolder.name}
                {resource.expectedReturnDate &&
                  ` (반납 예정일: ${resource.expectedReturnDate.toISOString().slice(0, 10)})`}
              </dd>
              <br />
            </>
          )}
          {resource.disposedAt && (
            <>
              <dt style={{ display: "inline", fontWeight: 600, color: "var(--color-text)" }}>폐기</dt>
              <dd style={{ display: "inline", margin: "0 0 0 6px" }}>
                {resource.disposedAt.toISOString().slice(0, 10)} — {resource.disposeReason}
              </dd>
            </>
          )}
        </dl>
        {canManage && (
          <p style={{ marginTop: 12, marginBottom: 0 }}>
            <Link
              href={`/admin/audit-log?entityType=Resource&entityId=${resource.id}`}
              style={{ fontSize: 13, fontWeight: 600 }}
            >
              이 자원 변경 이력 →
            </Link>
          </p>
        )}
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      {canManage && transitions.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 16 }}>상태 변경</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {transitions.map((transitionAction) => (
              <form
                key={transitionAction}
                method="POST"
                action={`/api/resources/${resource.id}/transition`}
                className="card"
                style={{ padding: 12 }}
              >
                <input type="hidden" name="action" value={transitionAction} />
                {transitionAction === "lend" && (
                  <>
                    <label
                      htmlFor="holderSubjectId"
                      style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                    >
                      대여자
                    </label>
                    <select
                      id="holderSubjectId"
                      name="holderSubjectId"
                      required
                      style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                    >
                      <option value="">선택하세요</option>
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.displayId} · {subject.name}
                        </option>
                      ))}
                    </select>
                    <label
                      htmlFor="expectedReturnDate"
                      style={{ display: "block", fontSize: 12, marginBottom: 4 }}
                    >
                      반납 예정일(선택)
                    </label>
                    <input
                      id="expectedReturnDate"
                      name="expectedReturnDate"
                      type="date"
                      style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                    />
                  </>
                )}
                {transitionAction === "dispose" && (
                  <>
                    <label htmlFor="reason" style={{ display: "block", fontSize: 12, marginBottom: 4 }}>
                      폐기 사유
                    </label>
                    <textarea
                      id="reason"
                      name="reason"
                      required
                      rows={2}
                      style={{ width: 220, padding: 6, fontSize: 14, marginBottom: 6 }}
                    />
                  </>
                )}
                <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
                  {RESOURCE_TRANSITION_LABELS[transitionAction]}
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
