import Link from "next/link";
import type { CompensationBasis, ResourceStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { RESOURCE_STATUS_LABELS } from "@/lib/resource-labels";
import { COMPENSATION_BASIS_LABELS } from "@/lib/contribution-labels";

function formatRate(numerator: number, denominator: number): string {
  if (denominator === 0) return "미산출(분모 0)";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function defaultPeriod(): { from: Date; to: Date } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 90);
  return { from, to };
}

// 사회적 자산 현황 — FR-23(R4) 1~3단계: 자원활동·전문역량·공동자원·
// 협력관계·지식콘텐츠·조합원 참여.
// v1.0 §9 "사회적 회계는 활동 기록을 집계하는 체계이고, 사회적 자산은 그
// 활동을 통해 형성되어 이후에도 활용할 수 있는 역량·관계·지식·자원을
// 관리하는 체계다"를 그대로 화면으로 옮긴다 — 영역마다 "활동 실적"(이
// 기간에 확인된 것)과 "축적된 자산"(지금 시점에 활용 가능한 것)을
// 나란히 구별해 보여준다. 새 쓰기 모델은 없다 — Contribution·Resource에
// 이미 쌓인 데이터를 그때그때 집계하는 읽기 전용 화면이다.
export default async function SocialAssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireActiveSession();
  const { from: fromRaw, to: toRaw } = await searchParams;

  const defaults = defaultPeriod();
  const from = fromRaw ? new Date(fromRaw) : defaults.from;
  const to = toRaw ? new Date(toRaw) : defaults.to;
  const periodWhere = { performedDate: { gte: from, lte: to } };

  // 자원활동 — 실적: 기간 내 확인된 무급 기여자 수(중복 제거)·시간 합계
  // (v1.0 §9 "자원활동 참여자 수"·"자원활동 시간" 초기 지표).
  const [volunteerContributions, volunteerMinutesAgg] = await Promise.all([
    prisma.contribution.findMany({
      where: { ...periodWhere, status: "CONFIRMED", compensationBasis: "UNPAID_CONSENT" },
      select: { contributorSubjectId: true },
    }),
    prisma.contribution.aggregate({
      where: { ...periodWhere, status: "CONFIRMED", compensationBasis: "UNPAID_CONSENT" },
      _sum: { minutes: true },
    }),
  ]);
  const volunteerParticipantCount = new Set(volunteerContributions.map((c) => c.contributorSubjectId)).size;
  const volunteerMinutes = volunteerMinutesAgg._sum.minutes ?? 0;

  // 자원활동 — 자산: 최근 12개월 내 확인된 무급 기여가 있는 사람 =
  // "지속적으로 참여할 수 있는 기반"(v1.0 §9). 보고기간과는 별개로 항상
  // "지금 기준 최근 12개월"로 고정한다 — 자산(stock)은 보고기간(flow)과
  // 다른 창을 보는 게 맞다.
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
  const activeVolunteers = await prisma.contribution.findMany({
    where: {
      status: "CONFIRMED",
      compensationBasis: "UNPAID_CONSENT",
      performedDate: { gte: twelveMonthsAgo },
    },
    select: { contributorSubjectId: true },
  });
  const activeVolunteerBase = new Set(activeVolunteers.map((c) => c.contributorSubjectId)).size;

  // 전문역량 — 실적: 기간 내 역량 유형별 확인된 기여 건수·시간
  const expertiseContributions = await prisma.contribution.findMany({
    where: { ...periodWhere, status: "CONFIRMED", expertiseArea: { not: null } },
    select: { expertiseArea: true, minutes: true },
  });
  const expertisePeriodStats = new Map<string, { count: number; minutes: number }>();
  for (const c of expertiseContributions) {
    const area = c.expertiseArea as string;
    const stat = expertisePeriodStats.get(area) ?? { count: 0, minutes: 0 };
    stat.count += 1;
    stat.minutes += c.minutes ?? 0;
    expertisePeriodStats.set(area, stat);
  }

  // 전문역량 — 자산: 전체 기간 확인된 기여 기준, 역량별 보유 인원(중복 제거)
  // = "활용 가능한 역량과 경험"(v1.0 §9)
  const allExpertiseContributions = await prisma.contribution.findMany({
    where: { status: "CONFIRMED", expertiseArea: { not: null } },
    select: { expertiseArea: true, contributorSubjectId: true },
  });
  const expertiseRoster = new Map<string, Set<string>>();
  for (const c of allExpertiseContributions) {
    const area = c.expertiseArea as string;
    const set = expertiseRoster.get(area) ?? new Set<string>();
    set.add(c.contributorSubjectId);
    expertiseRoster.set(area, set);
  }

  // 공동자원 — 실적: 기간 내 확보·폐기 건수(v1.0 §9 "장비 확보·수리·재사용"
  // 중 수리는 시점별 이력을 따로 저장하지 않아 이 집계에는 포함하지
  // 않는다 — 감사기록에서 개별로는 확인 가능).
  const [acquiredInPeriod, disposedInPeriod, resourcesByStatus] = await Promise.all([
    prisma.resource.count({ where: { acquiredAt: { gte: from, lte: to } } }),
    prisma.resource.count({ where: { disposedAt: { gte: from, lte: to } } }),
    prisma.resource.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const resourceStatusCounts = new Map(resourcesByStatus.map((r) => [r.status, r._count._all]));

  // 협력관계 — 실적: 보고기간 내 새로 맺어진 관계 중 상대가 단체(ORGANIZATION·
  // ORG_UNIT·TEAM, PERSON 제외)인 것의 중복 제거 수(v1.0 §9 "협력단체 수:
  // 실제 공동 활동이 확인된 단체의 중복 제거 수"). Relationship은 방향이
  // 있어(fromSubject→toSubject) 양쪽 다 확인해야 어느 쪽에 단체가 왔는지
  // 놓치지 않는다.
  const relationshipsInPeriod = await prisma.relationship.findMany({
    where: { startDate: { gte: from, lte: to } },
    select: {
      fromSubject: { select: { id: true, type: true } },
      toSubject: { select: { id: true, type: true } },
    },
  });
  const orgPartnersInPeriod = new Set<string>();
  for (const r of relationshipsInPeriod) {
    if (r.fromSubject.type !== "PERSON") orgPartnersInPeriod.add(r.fromSubject.id);
    if (r.toSubject.type !== "PERSON") orgPartnersInPeriod.add(r.toSubject.id);
  }

  // 협력관계 — 자산: "지속 중인 협력 관계"(v1.0 §9) = 지금 종료되지 않은
  // 관계에 등장하는 단체, 관계 유형별로도 함께 센다.
  const now = new Date();
  const activeRelationships = await prisma.relationship.findMany({
    where: { OR: [{ endDate: null }, { endDate: { gte: now } }] },
    select: {
      fromSubject: { select: { id: true, type: true } },
      toSubject: { select: { id: true, type: true } },
      classification: { select: { label: true } },
    },
  });
  const activeOrgPartners = new Set<string>();
  const activeOrgPartnersByType = new Map<string, Set<string>>();
  for (const r of activeRelationships) {
    for (const side of [r.fromSubject, r.toSubject]) {
      if (side.type === "PERSON") continue;
      activeOrgPartners.add(side.id);
      const set = activeOrgPartnersByType.get(r.classification.label) ?? new Set<string>();
      set.add(side.id);
      activeOrgPartnersByType.set(r.classification.label, set);
    }
  }

  // 지식·콘텐츠 — 실적: 보고기간 내 신규 결과물 등록 건수 + 재사용 사례
  // 등록 건수(v1.0 §9 "지식 재사용: 기존 결과물을 다른 활동에서 사용한
  // 사례"). 자산: "재사용 가능한 결과물"(공개범위가 결정된, 즉 검토
  // 대기가 아닌 것) 수.
  const [newDeliverablesInPeriod, reusesInPeriod, reusableDeliverables] = await Promise.all([
    prisma.deliverable.count({ where: { createdAt: { gte: from, lte: to }, archivedAt: null } }),
    prisma.deliverableReuse.count({ where: { reusedAt: { gte: from, lte: to } } }),
    prisma.deliverable.count({ where: { archivedAt: null, visibility: { not: "PENDING_REVIEW" } } }),
  ]);

  // 조합원 참여 — 실적: 기간 내 확인된 기여의 참여 실인원·보상 기준별
  // 시간(v0.1 §2.5 "참여 자산"의 "유급·무급·혼합 기여시간"). "실행 기록"은
  // Contribution 한 건을 가리키되, 활동/필요 XOR 제약과 같은 원칙으로
  // activityId·needId 중 있는 쪽으로 식별해 "동일 회의에서 두 역할 수행은
  // 1회"(v0.1 §2.5 반복 참여율 주석)를 구현한다.
  const periodContributions = await prisma.contribution.findMany({
    where: { ...periodWhere, status: "CONFIRMED" },
    select: {
      contributorSubjectId: true,
      activityId: true,
      needId: true,
      minutes: true,
      compensationBasis: true,
    },
  });
  const participantIdsInPeriod = new Set(periodContributions.map((c) => c.contributorSubjectId));
  const minutesByBasis = new Map<CompensationBasis, number>();
  for (const c of periodContributions) {
    minutesByBasis.set(c.compensationBasis, (minutesByBasis.get(c.compensationBasis) ?? 0) + (c.minutes ?? 0));
  }
  const executionKeysBySubject = new Map<string, Set<string>>();
  for (const c of periodContributions) {
    const key = c.activityId ?? c.needId ?? "__none__";
    const set = executionKeysBySubject.get(c.contributorSubjectId) ?? new Set<string>();
    set.add(key);
    executionKeysBySubject.set(c.contributorSubjectId, set);
  }
  let repeatParticipantCount = 0;
  for (const keys of executionKeysBySubject.values()) {
    if (keys.size >= 2) repeatParticipantCount += 1;
  }

  // 조합원 참여 — "조합원 참여율"의 분모(v0.1 §2.5 "기간 중 자격 유효
  // 인원"): PENDING(초대만 받고 아직 가입을 완료하지 않은 상태)을 제외한
  // 계정을 가진 사람 중, 그 계정이 보고기간 종료일 이전에 만들어진 경우로
  // 근사한다 — 계정 상태가 바뀐 정확한 시점은 따로 기록하지 않아(Account에
  // withdrawnAt 같은 필드가 없음) 완전한 "기간 중" 재구성은 불가능하지만,
  // 이렇게 하면 "탈퇴 전 참여 인정"(이미 탈퇴한 사람도 분모에 남아 있다가
  // 탈퇴 전 기여가 있으면 분자에도 반영됨)은 그대로 성립한다.
  const qualifiedMembers = await prisma.subject.findMany({
    where: { type: "PERSON", account: { status: { not: "PENDING" }, createdAt: { lte: to } } },
    select: { id: true },
  });
  const qualifiedMemberIds = qualifiedMembers.map((s) => s.id);
  const qualifiedParticipantCount = qualifiedMemberIds.filter((id) => participantIdsInPeriod.has(id)).length;

  // 조합원 참여 — 자산: "기여 집중도"(v0.1 §2.5, 최근 12개월 — 공동자원·
  // 자원활동과 같은 고정창 원칙)와 "3개월 이상 미참여자"(v1.0 §6.1 참여
  // 자산의 감소·위험 신호). 집중도는 상위 3인의 비율만 보여주고 누구인지는
  // 밝히지 않는다 — "공개 순위 아님; 담당자 과부하 점검"(v0.1 §2.5 주석)
  // 이기 때문이다.
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  const [last12MonthsContributions, threeMonthsActiveContributions] = await Promise.all([
    prisma.contribution.findMany({
      where: { status: "CONFIRMED", performedDate: { gte: twelveMonthsAgo } },
      select: { contributorSubjectId: true, minutes: true },
    }),
    prisma.contribution.findMany({
      where: { status: "CONFIRMED", performedDate: { gte: threeMonthsAgo } },
      select: { contributorSubjectId: true },
    }),
  ]);
  const minutesBySubject12m = new Map<string, number>();
  for (const c of last12MonthsContributions) {
    minutesBySubject12m.set(c.contributorSubjectId, (minutesBySubject12m.get(c.contributorSubjectId) ?? 0) + (c.minutes ?? 0));
  }
  const totalMinutes12m = Array.from(minutesBySubject12m.values()).reduce((a, b) => a + b, 0);
  const top3Minutes12m = Array.from(minutesBySubject12m.values())
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((a, b) => a + b, 0);
  const recentlyActiveIds = new Set(threeMonthsActiveContributions.map((c) => c.contributorSubjectId));
  const inactive3mCount = qualifiedMemberIds.filter((id) => !recentlyActiveIds.has(id)).length;

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>사회적 자산 현황</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        영역별로 "활동 실적"(보고기간 동안 확인된 것)과 "축적된 자산"(지금 활용 가능한 것)을
        구별해 봅니다.
      </p>

      <form method="GET" className="card" style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
        <div>
          <label htmlFor="from" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            보고기간 시작
          </label>
          <input
            id="from"
            name="from"
            type="date"
            defaultValue={toDateInputValue(from)}
            style={{ padding: 8, fontSize: 14 }}
          />
        </div>
        <div>
          <label htmlFor="to" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            보고기간 종료
          </label>
          <input
            id="to"
            name="to"
            type="date"
            defaultValue={toDateInputValue(to)}
            style={{ padding: 8, fontSize: 14 }}
          />
        </div>
        <button type="submit" style={{ padding: "8px 14px", fontSize: 14 }}>
          조회
        </button>
      </form>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>자원활동</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간)</p>
        <p style={{ margin: 0 }}>
          확인된 무급 기여자 {volunteerParticipantCount.toLocaleString("ko-KR")}명 · 기여시간{" "}
          {volunteerMinutes.toLocaleString("ko-KR")}분
        </p>
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (최근 12개월 기준)</p>
        <p style={{ margin: 0 }}>
          지속적으로 참여 가능한 기반 {activeVolunteerBase.toLocaleString("ko-KR")}명
        </p>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>전문역량</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간, 역량 유형별)</p>
        {expertisePeriodStats.size === 0 ? (
          <p style={{ color: "var(--color-text-muted)", margin: 0 }}>보고기간 내 기록이 없습니다.</p>
        ) : (
          <ul style={{ margin: "0 0 12px", paddingLeft: 20 }}>
            {Array.from(expertisePeriodStats.entries()).map(([area, stat]) => (
              <li key={area}>
                {area}: {stat.count}건 · {stat.minutes.toLocaleString("ko-KR")}분
              </li>
            ))}
          </ul>
        )}
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (전체 기간, 역량 보유 인원)</p>
        {expertiseRoster.size === 0 ? (
          <p style={{ color: "var(--color-text-muted)", margin: 0 }}>등록된 기록이 없습니다.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {Array.from(expertiseRoster.entries()).map(([area, subjectIds]) => (
              <li key={area}>
                {area}: {subjectIds.size}명
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>공동자원</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간)</p>
        <p style={{ margin: 0 }}>
          확보 {acquiredInPeriod.toLocaleString("ko-KR")}건 · 폐기 {disposedInPeriod.toLocaleString("ko-KR")}건
        </p>
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (현재 상태별 수량)</p>
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {(Object.keys(RESOURCE_STATUS_LABELS) as ResourceStatus[]).map((status) => (
            <li key={status}>
              {RESOURCE_STATUS_LABELS[status]}: {(resourceStatusCounts.get(status) ?? 0).toLocaleString("ko-KR")}건
            </li>
          ))}
        </ul>
        <p style={{ marginTop: 12 }}>
          <Link href="/resources" style={{ fontSize: 13, fontWeight: 600 }}>
            자원 목록에서 상세 확인 →
          </Link>
        </p>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>협력관계</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간)</p>
        <p style={{ margin: 0 }}>
          공동 활동이 확인된 단체 {orgPartnersInPeriod.size.toLocaleString("ko-KR")}곳
        </p>
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (지금, 관계 유형별)</p>
        {activeOrgPartnersByType.size === 0 ? (
          <p style={{ color: "var(--color-text-muted)", margin: 0 }}>지속 중인 협력 관계가 없습니다.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {Array.from(activeOrgPartnersByType.entries()).map(([typeLabel, orgIds]) => (
              <li key={typeLabel}>
                {typeLabel}: {orgIds.size}곳
              </li>
            ))}
          </ul>
        )}
        <p style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 8, marginBottom: 0 }}>
          지속 중인 협력 관계 전체: {activeOrgPartners.size.toLocaleString("ko-KR")}곳
        </p>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>지식·콘텐츠</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간)</p>
        <p style={{ margin: 0 }}>
          신규 결과물 {newDeliverablesInPeriod.toLocaleString("ko-KR")}건 · 재사용 사례{" "}
          {reusesInPeriod.toLocaleString("ko-KR")}건
        </p>
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (지금)</p>
        <p style={{ margin: 0 }}>재사용 가능한 결과물 {reusableDeliverables.toLocaleString("ko-KR")}건</p>
        <p style={{ marginTop: 12 }}>
          <Link href="/deliverables" style={{ fontSize: 13, fontWeight: 600 }}>
            결과물 목록에서 상세 확인 →
          </Link>
        </p>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>조합원 참여</h2>
      <div className="card">
        <p style={{ fontWeight: 600, margin: "0 0 4px" }}>활동 실적 (보고기간)</p>
        <p style={{ margin: 0 }}>
          참여 실인원 {participantIdsInPeriod.size.toLocaleString("ko-KR")}명 · 반복 참여율{" "}
          {formatRate(repeatParticipantCount, participantIdsInPeriod.size)}
        </p>
        {minutesByBasis.size === 0 ? (
          <p style={{ color: "var(--color-text-muted)", margin: "4px 0 0" }}>보고기간 내 기록이 없습니다.</p>
        ) : (
          <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
            {Array.from(minutesByBasis.entries()).map(([basis, minutes]) => (
              <li key={basis}>
                {COMPENSATION_BASIS_LABELS[basis]}: {minutes.toLocaleString("ko-KR")}분
              </li>
            ))}
          </ul>
        )}
        <p style={{ margin: "8px 0 0" }}>
          조합원 참여율 {formatRate(qualifiedParticipantCount, qualifiedMemberIds.length)}
          <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
            {" "}
            (자격 유효 {qualifiedMemberIds.length.toLocaleString("ko-KR")}명 중{" "}
            {qualifiedParticipantCount.toLocaleString("ko-KR")}명 참여)
          </span>
        </p>
        <p style={{ fontWeight: 600, margin: "12px 0 4px" }}>축적된 자산 (지금)</p>
        <p style={{ margin: 0 }}>
          기여 집중도(최근 12개월, 상위 3인) {formatRate(top3Minutes12m, totalMinutes12m)}
          <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}> (공개 순위 아님 — 과부하 점검용)</span>
        </p>
        <p style={{ margin: "4px 0 0" }}>
          3개월 이상 미참여 조합원 {inactive3mCount.toLocaleString("ko-KR")}명
        </p>
      </div>
    </section>
  );
}
