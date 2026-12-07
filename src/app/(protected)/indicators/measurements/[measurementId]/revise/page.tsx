import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { INDICATOR_ROLES, requireRole } from "@/lib/auth/roles";
import { INDICATOR_EVIDENCE_LEVEL_LABELS } from "@/lib/indicator-labels";
import { PERIOD_INDEPENDENT_AUTO_METRICS } from "@/lib/indicator-auto-metrics";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "기간·값·증거 수준을 모두 입력하세요.",
  invalid_period: "종료일은 시작일보다 빠를 수 없습니다.",
  invalid_value: "값을 숫자로 입력하세요.",
  auto_metric_unavailable: "지금은 이 자동 지표를 계산할 수 없습니다(집계 대상이 없어 분모가 0입니다).",
};

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// 측정값 정정 이력 만들기 — 활동 정정 이력(/activities/[id]/revise)과 같은
// 패턴. 원본 측정값의 등록 화면과 같은 필드를 원본 값으로 미리 채워 보여주고,
// 제출하면 원본을 대체하는 새 측정값 행이 만들어진다(API가 supersededById를
// 채운다). 이미 정정된(대체된) 원본에서는 지표 상세로 돌려보낸다.
export default async function ReviseIndicatorMeasurementPage({
  params,
  searchParams,
}: {
  params: Promise<{ measurementId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(INDICATOR_ROLES);
  const { measurementId } = await params;
  const { error } = await searchParams;

  const original = await prisma.indicatorMeasurement.findUnique({
    where: { id: measurementId },
    include: { definition: true },
  });
  if (!original) {
    notFound();
  }
  if (original.supersededById) {
    redirect(`/indicators/${original.definitionId}?error=already_revised`);
  }

  const isAutoMetric = original.definition.autoMetric !== null;

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>측정값 정정</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        {original.definition.name} · {original.displayId}를 대체하는 새 측정값을 만듭니다. 원본은
        그대로 남고 "정정됨"으로 표시됩니다.
      </p>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form
        method="POST"
        action={`/api/indicators/measurements/${original.id}/revise`}
        className="card"
      >
        {isAutoMetric && original.definition.autoMetric && (
          <p className="notice-banner" style={{ marginBottom: 12 }}>
            이 지표는 자동 계산됩니다 — 기간을 입력하면 시스템이 기존 데이터에서
            직접 값을 다시 계산해 등록합니다({PERIOD_INDEPENDENT_AUTO_METRICS.has(original.definition.autoMetric)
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
              defaultValue={toDateInputValue(original.periodStart)}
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
              defaultValue={toDateInputValue(original.periodEnd)}
              style={{ width: "100%", padding: 10, fontSize: 16 }}
            />
          </div>
        </div>

        {!isAutoMetric && (
          <>
            <label htmlFor="value" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              값({original.definition.unit})
            </label>
            <input
              id="value"
              name="value"
              type="number"
              step="0.01"
              required
              defaultValue={original.value.toString()}
              style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
            />

            <label htmlFor="evidenceLevel" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
              증거 수준
            </label>
            <select
              id="evidenceLevel"
              name="evidenceLevel"
              required
              defaultValue={original.evidenceLevel}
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
          defaultValue={original.scopeNote ?? ""}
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
          defaultValue={original.note ?? ""}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        />

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }}>
          정정값 등록
        </button>
      </form>
    </section>
  );
}
