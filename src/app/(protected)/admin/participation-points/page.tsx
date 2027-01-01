import { requireRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";

// 5명 미만이면 결과를 숨긴다 — v1.1 5절 "관리자도 개인별 열람 여부는 못
// 보고 익명 집계만(5명 미만은 숨김)". 작은 조합에서는 숫자 하나만으로도
// "누가 읽었는지" 유추가 가능해지기 때문에, 단위가 작을수록 더 보수적으로
// 숨겨야 한다 — 그래서 집계 단위도 글 하나하나가 아니라 활동단위로 묶었다
// (post 단위 집계는 그 자체로 훨씬 더 식별하기 쉽다).
const SUPPRESSION_THRESHOLD = 5;

function formatCount(distinctReaders: number): string {
  return distinctReaders < SUPPRESSION_THRESHOLD ? `${SUPPRESSION_THRESHOLD}명 미만 — 비공개` : `${distinctReaders}명`;
}

// 열람 참여 현황 — FR-34. 공식 기여·출석·사회적 회계와 완전히 분리된 별개
// 원장(ParticipationPoint)의 운영자용 요약이다. 개인별 열람 여부·순위는
// 어떤 역할로도 볼 수 없다 — 여기 보이는 건 활동단위별 "서로 다른 사람이
// 몇 명 읽었는가"뿐이고, 그마저도 5명 미만이면 숨긴다.
export default async function ParticipationPointsPage() {
  await requireRole(["SECRETARIAT", "SYSTEM_ADMIN"]);

  const [orgUnits, points] = await Promise.all([
    prisma.subject.findMany({
      where: { type: "ORG_UNIT", archivedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.participationPoint.findMany({
      select: { accountId: true, post: { select: { organizationSubjectId: true } } },
    }),
  ]);

  const readersByOrgUnit = new Map<string, Set<string>>();
  const allReaders = new Set<string>();
  for (const point of points) {
    allReaders.add(point.accountId);
    const set = readersByOrgUnit.get(point.post.organizationSubjectId) ?? new Set<string>();
    set.add(point.accountId);
    readersByOrgUnit.set(point.post.organizationSubjectId, set);
  }

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>열람 참여 현황</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        공유글을 읽은 사람이 있었는지 익명 집계로만 봅니다. 개인별 열람 여부·순위는 어떤 화면에서도 볼 수 없고,
        5명 미만인 값은 비공개로 표시됩니다. 출자·배당·의결권, 공식 기여·출석·사회적 회계와는 무관한 별개
        기록입니다.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600 }}>전체</div>
        <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "4px 0 0" }}>
          공유글을 한 건이라도 읽은 사람: {formatCount(allReaders.size)}
        </p>
      </div>

      <h2 style={{ fontSize: 16 }}>활동단위별</h2>
      {orgUnits.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 활동단위가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {orgUnits.map((unit) => (
            <li key={unit.id} className="card">
              <div style={{ fontWeight: 600 }}>{unit.name}</div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                {formatCount(readersByOrgUnit.get(unit.id)?.size ?? 0)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
