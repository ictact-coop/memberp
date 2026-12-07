import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { INDICATOR_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { INDICATOR_EVIDENCE_LEVEL_BADGE_TONE, INDICATOR_EVIDENCE_LEVEL_LABELS } from "@/lib/indicator-labels";
import { AUTO_INDICATOR_METRIC_LABELS, PERIOD_INDEPENDENT_AUTO_METRICS } from "@/lib/indicator-auto-metrics";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "기간·값·증거 수준을 모두 입력하세요.",
  invalid_period: "종료일은 시작일보다 빠를 수 없습니다.",
  invalid_value: "값을 숫자로 입력하세요.",
  auto_metric_unavailable: "지금은 이 자동 지표를 계산할 수 없습니다(집계 대상이 없어 분모가 0입니다).",
  already_revised: "이미 정정된 측정값입니다. 최신 측정값을 정정하세요.",
};

// 지표 상세 — FR-18. 정의(산식·단위)와 그 정의에 쌓인 측정값 전체를 보여준다.
export default async function IndicatorDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { id } = await params;
  const { error } = await searchParams;

  const definition = await prisma.indicatorDefinition.findUnique({
    where: { id },
    include: {
      measurements: {
        orderBy: { periodStart: "desc" },
        include: { revisionOf: { select: { displayId: true } } },
      },
    },
  });
  if (!definition) {
    notFound();
  }

  const canManage = await hasAnyRole(active.account.id, INDICATOR_ROLES);
  // supersededById는 Activity와 같은 원칙으로 평범한 문자열 컬럼이다(진짜
  // Prisma 관계가 아니다) — "무엇으로 대체됐는지" 표시용 displayId는 같은
  // 정의 안에 이미 불러온 목록에서 바로 찾는다, 추가 쿼리 없이.
  const measurementDisplayIdById = new Map(definition.measurements.map((m) => [m.id, m.displayId]));

  return (
    <section>
      <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
        <Link href="/indicators">지표 목록</Link>
      </p>
      <h1 style={{ fontSize: 20, marginBottom: 8 }}>
        {definition.name} <span style={{ fontSize: 14, color: "var(--color-text-muted)" }}>({definition.unit})</span>
      </h1>

      <div className="card">
        <p style={{ color: "var(--color-text-muted)", margin: 0 }}>
          {definition.code}
          {definition.autoMetric && (
            <span className="badge badge-blue" style={{ marginLeft: 8 }}>
              자동 집계: {AUTO_INDICATOR_METRIC_LABELS[definition.autoMetric]}
            </span>
          )}
        </p>
        <p style={{ margin: "8px 0 0" }}>{definition.formula}</p>
      </div>

      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)", marginTop: 12 }}>{ERROR_MESSAGES[error]}</p>
      )}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>측정값 ({definition.measurements.length})</h2>
      {definition.measurements.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>등록된 측정값이 없습니다.</p>
      ) : (
        <ul className="card-list">
          {definition.measurements.map((m) => (
            <li key={m.id} id={m.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {m.displayId} · {m.periodStart.toISOString().slice(0, 10)} ~ {m.periodEnd.toISOString().slice(0, 10)}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                {Number(m.value).toLocaleString("ko-KR")} {m.unitSnapshot}{" "}
                <span className={`badge ${INDICATOR_EVIDENCE_LEVEL_BADGE_TONE[m.evidenceLevel]}`}>
                  {INDICATOR_EVIDENCE_LEVEL_LABELS[m.evidenceLevel]}
                </span>
                {m.supersededById && <span className="badge badge-gray" style={{ marginLeft: 6 }}>정정됨</span>}
              </div>
              {m.revisionOf && (
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  정정 이력: {m.revisionOf.displayId}를 대체
                </div>
              )}
              {m.supersededById && (
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  → {measurementDisplayIdById.get(m.supersededById) ?? "알 수 없음"}(으)로 대체됨
                </div>
              )}
              {m.scopeNote && (
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>집계 대상: {m.scopeNote}</div>
              )}
              {m.note && <p style={{ fontSize: 13, margin: "4px 0 0" }}>{m.note}</p>}
              {canManage && !m.supersededById && (
                <p style={{ marginTop: 8, marginBottom: 0 }}>
                  <Link
                    href={`/indicators/measurements/${m.id}/revise`}
                    style={{ fontSize: 13, fontWeight: 600 }}
                  >
                    정정 →
                  </Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 24 }}>측정값 등록</h2>
          <form method="POST" action={`/api/indicators/${definition.id}/measurements/create`} className="card">
            {definition.autoMetric && (
              <p className="notice-banner" style={{ marginBottom: 12 }}>
                이 지표는 자동 계산됩니다 — 기간을 입력하면 시스템이 기존 데이터에서
                직접 값을 계산해 등록합니다({PERIOD_INDEPENDENT_AUTO_METRICS.has(definition.autoMetric)
                  ? "다만 이 지표는 기간과 무관하게 항상 '지금' 기준으로 계산됩니다 — 기간은 언제 쟀는지 기록용입니다"
                  : "증거 수준은 자동으로 '직접 측정·로그'로 기록됩니다"}
                ).
              </p>
            )}

            <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
              <div style={{ flex: 1 }}>
                <label htmlFor="periodStart" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                  기간 시작
                </label>
                <input
                  id="periodStart"
                  name="periodStart"
                  type="date"
                  required
                  style={{ width: "100%", padding: 10, fontSize: 16 }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label htmlFor="periodEnd" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                  기간 종료
                </label>
                <input
                  id="periodEnd"
                  name="periodEnd"
                  type="date"
                  required
                  style={{ width: "100%", padding: 10, fontSize: 16 }}
                />
              </div>
            </div>

            {!definition.autoMetric && (
              <>
                <label htmlFor="value" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                  값({definition.unit})
                </label>
                <input
                  id="value"
                  name="value"
                  type="number"
                  step="0.01"
                  required
                  style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
                />

                <label htmlFor="evidenceLevel" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
                  증거 수준
                </label>
                <select
                  id="evidenceLevel"
                  name="evidenceLevel"
                  required
                  style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
                >
                  {Object.entries(INDICATOR_EVIDENCE_LEVEL_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </>
            )}

            <label htmlFor="scopeNote" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              집계 대상(선택)
            </label>
            <input
              id="scopeNote"
              name="scopeNote"
              placeholder="예: 전체 조합원, OO사업 참여자"
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
            />

            <label htmlFor="note" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              메모(선택)
            </label>
            <textarea
              id="note"
              name="note"
              rows={2}
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
            />

            <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
              {definition.autoMetric ? "자동 계산해서 등록" : "측정값 등록"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
