import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { ASSIGNMENT_STATUS_BADGE_TONE, ASSIGNMENT_STATUS_LABELS } from "@/lib/assignment-labels";

const ERROR_MESSAGES: Record<string, string> = {
  no_subject: "계정에 연결된 사람 정보가 없습니다. 사무국에 문의하세요.",
  forbidden: "본인의 신청·배정만 처리할 수 있습니다.",
};

// 내 참여 — FR-05. 신청·배치 상태와 활동별 기록 진입점을 보여준다.
export default async function MyParticipationPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const active = await requireActiveSession();
  const { error } = await searchParams;

  // 열람 참여 포인트(FR-34)는 Subject 연결과 무관하다 — 계정만 있으면
  // 쌓인다. 개수만 보여준다: 누구와도 비교하지 않고(순위 없음), 조건도
  // 없다(최소 기준 없음) — v1.1 5절이 반복해서 강조하는 제약이다.
  const [readPostCount, readHistory] = await Promise.all([
    prisma.participationPoint.count({ where: { accountId: active.account.id } }),
    prisma.participationPoint.findMany({
      where: { accountId: active.account.id },
      include: { post: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const readHistorySection = (
    <>
      <section className="card point-card" style={{ marginBottom: 16 }}>
        <div className="point-value">
          {readPostCount} <small>포인트</small>
        </div>
        <p style={{ fontSize: 13, color: "var(--badge-green-text)", margin: "8px 0 0" }}>
          소식을 읽는 것도 조합에 함께하는 참여입니다. 순위·최소 기준 없이 참고용으로만 쌓입니다.
        </p>
      </section>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>읽은 소식</h2>
      {readHistory.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          아직 읽은 공유글이 없습니다. 홈에서 조합 소식을 읽어보세요.
        </p>
      ) : (
        <section className="card">
          {readHistory.map((point) => (
            <Link
              key={point.id}
              href={`/posts/${point.postId}`}
              className="unit-row"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <span style={{ fontWeight: 600, fontSize: 14 }}>{point.post.title}</span>
              <span style={{ fontSize: 13, color: "var(--badge-green-text)", fontWeight: 700 }}>+1</span>
            </Link>
          ))}
        </section>
      )}
    </>
  );

  if (!active.account.subjectId) {
    return (
      <section>
        <h1 style={{ fontSize: 20 }}>내 참여</h1>
        {readHistorySection}
        <p style={{ color: "var(--color-danger)", marginTop: 16 }}>{ERROR_MESSAGES.no_subject}</p>
      </section>
    );
  }

  const assignments = await prisma.activityAssignment.findMany({
    where: { subjectId: active.account.subjectId },
    include: { activity: { select: { id: true, displayId: true, title: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>내 참여</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      {readHistorySection}

      <h2 style={{ fontSize: 16, marginTop: 24 }}>참여 중인 활동</h2>
      <p style={{ marginTop: 4 }}>
        <Link href="/activities" style={{ fontWeight: 600 }}>
          참여할 일 둘러보기 →
        </Link>
      </p>

      {assignments.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          아직 신청한 활동이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {assignments.map((assignment) => (
            <li key={assignment.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {assignment.activity.displayId}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={`/activities/${assignment.activity.id}`}>{assignment.activity.title}</Link>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                  color: "var(--color-text-muted)",
                }}
              >
                <span className={`badge ${ASSIGNMENT_STATUS_BADGE_TONE[assignment.status]}`}>
                  {ASSIGNMENT_STATUS_LABELS[assignment.status]}
                </span>
                <span>역할: {assignment.role}</span>
              </div>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 8 }}>
                {assignment.status === "PROPOSED" && (
                  <form method="POST" action={`/api/activity-assignments/${assignment.id}/withdraw`}>
                    <button type="submit" className="btn-outline" style={{ fontSize: 12, padding: "4px 10px" }}>
                      신청 철회
                    </button>
                  </form>
                )}
                {assignment.status === "ACCEPTED" && (
                  <form method="POST" action={`/api/activity-assignments/${assignment.id}/start`}>
                    <button type="submit" style={{ fontSize: 12, padding: "4px 10px" }}>
                      진행 시작
                    </button>
                  </form>
                )}
                {(assignment.status === "ACCEPTED" || assignment.status === "IN_PROGRESS") && (
                  <Link
                    href={`/my/contributions/new?activityId=${assignment.activity.id}`}
                    style={{ fontSize: 12, fontWeight: 600 }}
                  >
                    이 활동으로 기록하기 →
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
