import type { AutoIndicatorMetric } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// 지표 자동 집계 — v1.0 §9 "초기 지표" 중 기존 데이터에서 그대로 계산해낼
// 수 있는 8개를 여기 한 곳에 모았다(학습 변화는 제외 — 사전·사후 응답을
// 짝지어야 해서 별도 라운드로 남겼다, docs "아직 없는 것" 참고). 사회적
// 자산 현황(/social-assets)이 이미 쓰고 있는 것과 같은 산식을 그대로
// 재사용한다 — 두 화면이 "같은 숫자를 다르게 계산"하는 일이 없도록.
export const AUTO_INDICATOR_METRIC_LABELS: Record<AutoIndicatorMetric, string> = {
  VOLUNTEER_PARTICIPANTS: "자원활동 참여자 수(기간, 명)",
  VOLUNTEER_MINUTES: "자원활동 시간(기간, 분)",
  MEMBER_PARTICIPATION_RATE: "조합원 참여율(기간, %)",
  EXPERTISE_CONTRIBUTION_COUNT: "전문역량 기여 건수(기간, 건)",
  EXPERTISE_CONTRIBUTION_MINUTES: "전문역량 기여 시간(기간, 분)",
  PARTNER_ORGANIZATION_COUNT: "협력단체 수(기간, 곳)",
  DELIVERABLE_REUSE_COUNT: "지식 재사용 건수(기간, 건)",
  AVAILABLE_RESOURCE_COUNT: "자원 가용성(지금 기준, 개)",
  CONTRIBUTION_CONCENTRATION_RATE: "운영 집중도(최근 12개월 기준, %)",
};

// 기간과 무관하게 항상 "지금" 기준으로 계산하는 자산류 지표 — 측정값의
// periodStart/periodEnd는 "언제 쟀는지"만 기록할 뿐, 값 자체는 그 기간을
// 보지 않는다(자산은 흐름이 아니라 잔액이라는 설계를 그대로 따른다 — 사회적
// 자산 현황의 "축적된 자산" 창과 같은 원칙).
export const PERIOD_INDEPENDENT_AUTO_METRICS: ReadonlySet<AutoIndicatorMetric> = new Set([
  "AVAILABLE_RESOURCE_COUNT",
  "CONTRIBUTION_CONCENTRATION_RATE",
] satisfies AutoIndicatorMetric[]);

// "분모 0이면 미산출"(v0.1 §2.5)처럼 계산 자체가 불가능한 경우에 던진다 —
// 0이나 NaN을 조용히 저장하는 대신 측정값 등록 자체를 막는다.
export class AutoMetricUnavailableError extends Error {}

export async function computeAutoIndicatorValue(
  metric: AutoIndicatorMetric,
  periodStart: Date,
  periodEnd: Date,
): Promise<number> {
  switch (metric) {
    case "VOLUNTEER_PARTICIPANTS": {
      const rows = await prisma.contribution.findMany({
        where: {
          performedDate: { gte: periodStart, lte: periodEnd },
          status: "CONFIRMED",
          compensationBasis: "UNPAID_CONSENT",
        },
        select: { contributorSubjectId: true },
      });
      return new Set(rows.map((r) => r.contributorSubjectId)).size;
    }

    case "VOLUNTEER_MINUTES": {
      const agg = await prisma.contribution.aggregate({
        where: {
          performedDate: { gte: periodStart, lte: periodEnd },
          status: "CONFIRMED",
          compensationBasis: "UNPAID_CONSENT",
        },
        _sum: { minutes: true },
      });
      return agg._sum.minutes ?? 0;
    }

    case "MEMBER_PARTICIPATION_RATE": {
      const [periodContributions, qualifiedMembers] = await Promise.all([
        prisma.contribution.findMany({
          where: { performedDate: { gte: periodStart, lte: periodEnd }, status: "CONFIRMED" },
          select: { contributorSubjectId: true },
        }),
        prisma.subject.findMany({
          where: { type: "PERSON", account: { status: { not: "PENDING" }, createdAt: { lte: periodEnd } } },
          select: { id: true },
        }),
      ]);
      const participantIds = new Set(periodContributions.map((c) => c.contributorSubjectId));
      const denominator = qualifiedMembers.length;
      if (denominator === 0) {
        throw new AutoMetricUnavailableError(
          "자격 유효 조합원이 없어 조합원 참여율을 계산할 수 없습니다(분모 0).",
        );
      }
      const numerator = qualifiedMembers.filter((m) => participantIds.has(m.id)).length;
      return (numerator / denominator) * 100;
    }

    case "EXPERTISE_CONTRIBUTION_COUNT": {
      return prisma.contribution.count({
        where: {
          performedDate: { gte: periodStart, lte: periodEnd },
          status: "CONFIRMED",
          expertiseArea: { not: null },
        },
      });
    }

    case "EXPERTISE_CONTRIBUTION_MINUTES": {
      const agg = await prisma.contribution.aggregate({
        where: {
          performedDate: { gte: periodStart, lte: periodEnd },
          status: "CONFIRMED",
          expertiseArea: { not: null },
        },
        _sum: { minutes: true },
      });
      return agg._sum.minutes ?? 0;
    }

    case "PARTNER_ORGANIZATION_COUNT": {
      const relationships = await prisma.relationship.findMany({
        where: { startDate: { gte: periodStart, lte: periodEnd } },
        select: {
          fromSubject: { select: { id: true, type: true } },
          toSubject: { select: { id: true, type: true } },
        },
      });
      const orgIds = new Set<string>();
      for (const r of relationships) {
        if (r.fromSubject.type !== "PERSON") orgIds.add(r.fromSubject.id);
        if (r.toSubject.type !== "PERSON") orgIds.add(r.toSubject.id);
      }
      return orgIds.size;
    }

    case "DELIVERABLE_REUSE_COUNT": {
      return prisma.deliverableReuse.count({
        where: { reusedAt: { gte: periodStart, lte: periodEnd } },
      });
    }

    case "AVAILABLE_RESOURCE_COUNT": {
      return prisma.resource.count({ where: { status: "AVAILABLE" } });
    }

    case "CONTRIBUTION_CONCENTRATION_RATE": {
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      const rows = await prisma.contribution.findMany({
        where: { status: "CONFIRMED", performedDate: { gte: twelveMonthsAgo } },
        select: { contributorSubjectId: true, minutes: true },
      });
      const minutesBySubject = new Map<string, number>();
      for (const r of rows) {
        minutesBySubject.set(r.contributorSubjectId, (minutesBySubject.get(r.contributorSubjectId) ?? 0) + (r.minutes ?? 0));
      }
      const total = Array.from(minutesBySubject.values()).reduce((a, b) => a + b, 0);
      if (total === 0) {
        throw new AutoMetricUnavailableError(
          "최근 12개월간 확인된 기여시간이 없어 운영 집중도를 계산할 수 없습니다(분모 0).",
        );
      }
      const top3 = Array.from(minutesBySubject.values())
        .sort((a, b) => b - a)
        .slice(0, 3)
        .reduce((a, b) => a + b, 0);
      return (top3 / total) * 100;
    }
  }
}
