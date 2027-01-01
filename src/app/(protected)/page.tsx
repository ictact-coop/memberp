import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { DECISION_ROLES, FINANCE_ROLES, RESOURCE_ROLES, canAccessReviewInbox, hasAnyRole } from "@/lib/auth/roles";
import { ASSIGNMENT_STATUS_BADGE_TONE, ASSIGNMENT_STATUS_LABELS } from "@/lib/assignment-labels";
import { ACTIVITY_STATUS_LABELS } from "@/lib/activity-labels";
import { activityVisibilityWhere } from "@/lib/visibility";
import { POST_EVENT_STATUS_LABELS } from "@/lib/post-labels";

export const dynamic = "force-dynamic";

// 홈 — FR-26(공통 홈·최근 소식, v1.1 개발계획서). "직접 참여 신청·기여
// 입력"보다 "조합 전체에 무슨 일이 있는지 알게 되는 것"을 첫 화면의 우선
// 순위로 둔다는 요청에 따라, 이 화면 위쪽은 로그인한 조합원 누구나 보는
// 공통 영역("이번 주 조합 일정"·"최근 조합 소식")이고, 아래쪽이 기존
// v1.0 §6 "참여 중인 활동, 기록하기, 보완 요청, 최근 확인 결과"를 모은
// 개인 영역("나의 활동")이다 — v1.1이 "개인 홈 기능 보존"을 명시했기 때문에
// 들어낸 게 아니라 아래로 내린 것이다.
//
// "최근 조합 소식"은 활동·회의·결정과 공유글(MemberPost, FR-27)을 날짜순
//으로 섞어 보여준다. 공유글은 게시됨(PUBLISHED) + 조합원 공개(MEMBER)인
// 것만 — 이 공통 자리는 로그인한 조합원 누구나 보므로 TEAM/RESTRICTED
// 공개범위 글은 여기 넣지 않는다(작성자·공동 게시자 자신의 초안·팀 공개
// 글은 `/posts` 목록에서 따로 본다, `memberPostVisibilityWhere` 참고).
// 활동은 가시성 필터(FR-25, `activityVisibilityWhere`)를 그대로 적용해
// 권한 밖 활동이 새지 않게 한다 — 회의·결정은 아직 Decision에 visibility
// 필드 자체가 없어(FR-25 2단계 문서의 "남겨 둔 범위" 참고) `/decisions`
// 목록과 같은 원칙으로 전부 보여준다. "이번 주 조합 일정"도 같은 원칙으로
// 이번 주 활동 일정과 일정형(kind=EVENT) 공유글을 날짜순으로 섞는다.
//
// subjectId가 없는 계정(아직 사람 정보가 연결되지 않은 신규 계정 등)도
// 공통 영역은 그대로 봐야 한다는 게 FR-26의 핵심("신규/일반 조합원이
// 로그인 후 최근 일정·활동을 바로 발견") — 예전엔 subjectId가 없으면
// 화면 전체를 에러로 막아버렸지만, 이제는 "나의 활동" 절만 좁혀서 막는다.
//
// 역할별 화면 커스터마이징(v0.1 §4.2/4.5): 조합원 기본 구성은 누구나 똑같이
// 보되, 담당자 확인 자격(canAccessReviewInbox — 역할이 있거나 실제 담당 활동·
// 상담이 있는 경우)이 있으면 "담당자로서 처리할 일" 섹션을, SECRETARIAT·
// SYSTEM_ADMIN 역할이 있으면 "운영 현황" 섹션을 위에 추가로 얹는다. v0.1이
// 그리는 사업 책임자·사무국 홈의 전체 구성(예산·청구·성과 탭 등)은 계약·청구·
// 지표 같은 R2 데이터 모델이 아직 없어 그대로 옮기지 못했고, 이미 있는 화면
// (/review, /admin/invitations, /needs)으로 이어주는 요약 카드로 좁혔다.
// 이 항목들은 accountId만으로 조회돼 subjectId 유무와 무관하다.
//
// 처음 방문한 사람을 위한 안내: 참여 중인 활동·보완 요청·확인된 기여가 전부
// 0건이면("아직 아무 발자취가 없는" 사람 — 신규 초대 수락 직후가 전형적인
// 경우다) 전체 메뉴(/menu)로 안내하는 카드를 맨 위에 보여준다. 방문 횟수를
// 따로 기록하지 않아 "진짜 첫 방문"은 구분할 수 없지만, 활동 이력이 비어
// 있다는 사실 자체가 "둘러보기 안내가 필요한 사람"과 거의 같다. 이력이
// 생기면 카드는 자동으로 사라지고, 돌아오는 사람에게는 아래 "전체 메뉴
// 보기" 한 줄 링크만 계속 남는다.
export default async function HomePage() {
  const active = await requireActiveSession();
  const accountId = active.account.id;
  const subjectId = active.account.subjectId;

  // --- 공통 홈(FR-26): subjectId 없이도 전부 조회 가능 ---
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0=일 ~ 6=토
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diffToMonday));
  const weekEnd = new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 7));

  const homeActivityVisibility = await activityVisibilityWhere(accountId);

  const [thisWeekActivities, thisWeekPosts, recentActivities, recentDecisions, recentPosts] = await Promise.all([
    prisma.activity.findMany({
      where: {
        archivedAt: null,
        supersededByActivityId: null,
        AND: [
          {
            OR: [
              { plannedStartDate: { lt: weekEnd }, plannedEndDate: { gte: weekStart } },
              { plannedStartDate: { gte: weekStart, lt: weekEnd } },
            ],
          },
          homeActivityVisibility,
        ],
      },
      select: { id: true, title: true, status: true, plannedStartDate: true, plannedEndDate: true },
      orderBy: { plannedStartDate: "asc" },
      take: 10,
    }),
    // FR-27: 일정형(kind=EVENT) 공유글도 같은 "이번 주" 범위로 보여준다 —
    // 조합원 공개(MEMBER) + 게시됨(PUBLISHED)만 대상이다(공통 홈은 누구나
    // 보는 자리라 TEAM/RESTRICTED 공개범위 글은 여기 넣지 않는다).
    prisma.memberPost.findMany({
      where: {
        archivedAt: null,
        kind: "EVENT",
        publicationState: "PUBLISHED",
        audience: "MEMBER",
        startsAt: { lt: weekEnd },
        OR: [{ endsAt: { gte: weekStart } }, { endsAt: null, startsAt: { gte: weekStart } }],
      },
      select: { id: true, title: true, startsAt: true, endsAt: true, eventStatus: true },
      orderBy: { startsAt: "asc" },
      take: 10,
    }),
    prisma.activity.findMany({
      where: { archivedAt: null, supersededByActivityId: null, ...homeActivityVisibility },
      select: { id: true, title: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.decision.findMany({
      where: { archivedAt: null },
      include: { decisionBodySubject: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.memberPost.findMany({
      where: { archivedAt: null, publicationState: "PUBLISHED", audience: "MEMBER" },
      include: { organizationSubject: { select: { name: true } } },
      orderBy: { publishedAt: "desc" },
      take: 6,
    }),
  ]);

  const recentFeed = [
    ...recentActivities.map((a) => ({
      id: `activity-${a.id}`,
      kind: "활동" as const,
      title: a.title,
      href: `/activities/${a.id}`,
      meta: ACTIVITY_STATUS_LABELS[a.status],
      at: a.createdAt,
    })),
    ...recentDecisions.map((d) => ({
      id: `decision-${d.id}`,
      kind: "회의·결정" as const,
      title: d.agenda,
      href: `/decisions/${d.id}`,
      meta: d.decisionBodySubject?.name ?? "",
      at: d.createdAt,
    })),
    ...recentPosts.map((p) => ({
      id: `post-${p.id}`,
      kind: "공유글" as const,
      title: p.title,
      href: `/posts/${p.id}`,
      meta: p.organizationSubject.name,
      at: p.publishedAt ?? p.updatedAt,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 8);

  const thisWeekItems = [
    ...thisWeekActivities.map((a) => ({
      id: `activity-${a.id}`,
      kind: "활동" as const,
      title: a.title,
      href: `/activities/${a.id}`,
      date: a.plannedStartDate ?? a.plannedEndDate,
      meta: ACTIVITY_STATUS_LABELS[a.status],
    })),
    ...thisWeekPosts.map((p) => ({
      id: `post-${p.id}`,
      kind: "일정" as const,
      title: p.title,
      href: `/posts/${p.id}`,
      date: p.startsAt,
      meta: p.eventStatus ? POST_EVENT_STATUS_LABELS[p.eventStatus] : "",
    })),
  ].sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0));

  const [isReviewer, isAdmin, isDecisionManager, isResourceManager, isFinance] = await Promise.all([
    canAccessReviewInbox(accountId),
    hasAnyRole(accountId, ["SECRETARIAT", "SYSTEM_ADMIN"]),
    hasAnyRole(accountId, DECISION_ROLES),
    hasAnyRole(accountId, RESOURCE_ROLES),
    hasAnyRole(accountId, FINANCE_ROLES),
  ]);

  const [
    unreadNotificationCount,
    activeAssignments,
    needsRevision,
    recentConfirmed,
    pendingContributions,
    pendingAssignments,
    pendingOwnNeeds,
    pendingInvitations,
    unreviewedNeeds,
    pendingDecisionTasks,
    overdueResourceLoans,
    pendingInvoiceApprovals,
    unreconciledTransactions,
  ] = await Promise.all([
    prisma.notification.count({ where: { accountId, status: { not: "READ" } } }),
    subjectId
      ? prisma.activityAssignment.findMany({
          where: { subjectId, status: { in: ["ACCEPTED", "IN_PROGRESS"] } },
          include: { activity: { select: { id: true, displayId: true, title: true } } },
          orderBy: { updatedAt: "desc" },
        })
      : Promise.resolve([]),
    subjectId
      ? prisma.contribution.findMany({
          where: { contributorSubjectId: subjectId, status: "NEEDS_REVISION" },
          include: { activity: { select: { title: true } }, need: { select: { title: true } } },
          orderBy: { updatedAt: "desc" },
        })
      : Promise.resolve([]),
    subjectId
      ? prisma.contribution.findMany({
          where: { contributorSubjectId: subjectId, status: "CONFIRMED" },
          include: { activity: { select: { title: true } }, need: { select: { title: true } } },
          orderBy: { confirmedAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
    isReviewer
      ? prisma.contribution.count({
          where: {
            status: "SUBMITTED",
            OR: [{ activity: { managerAccountId: accountId } }, { need: { assigneeAccountId: accountId } }],
          },
        })
      : Promise.resolve(0),
    isReviewer
      ? prisma.activityAssignment.count({
          where: { status: "PROPOSED", activity: { managerAccountId: accountId } },
        })
      : Promise.resolve(0),
    isReviewer
      ? prisma.need.count({ where: { assigneeAccountId: accountId, status: "RECEIVED" } })
      : Promise.resolve(0),
    isAdmin ? prisma.invitation.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
    isAdmin ? prisma.need.count({ where: { status: "RECEIVED" } }) : Promise.resolve(0),
    isDecisionManager
      ? prisma.task.count({ where: { decisionId: { not: null }, status: { in: ["OPEN", "IN_PROGRESS"] } } })
      : Promise.resolve(0),
    isResourceManager
      ? prisma.resource.count({ where: { status: "LENT", expectedReturnDate: { lt: new Date() } } })
      : Promise.resolve(0),
    isFinance
      ? prisma.invoice.count({ where: { approverAccountId: accountId, status: "PENDING_APPROVAL" } })
      : Promise.resolve(0),
    isFinance ? prisma.transaction.count({ where: { reconciledAt: null } }) : Promise.resolve(0),
  ]);

  const todayLabel = now.toISOString().slice(0, 10);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>홈</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        {todayLabel} · 조합 전체의 최근 일정과 소식을 먼저 보여줍니다.
      </p>

      {unreadNotificationCount > 0 && (
        <p className="notice-banner">
          새 알림이 {unreadNotificationCount}건 있습니다.{" "}
          <Link href="/my/notifications">확인하기 →</Link>
        </p>
      )}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>이번 주 조합 일정</h2>
      {thisWeekItems.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
          이번 주로 예정된 활동·일정이 없습니다.{" "}
          <Link href="/calendar" style={{ fontWeight: 600 }}>
            일정 달력 보기 →
          </Link>
        </p>
      ) : (
        <ul className="card-list">
          {thisWeekItems.map((item) => (
            <li key={item.id} className="card">
              <div style={{ fontWeight: 600 }}>
                <Link href={item.href}>{item.title}</Link>
              </div>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 4 }}>
                {item.date?.toISOString().slice(0, 10)}
                {" · "}
                {item.kind}
                {item.meta && ` · ${item.meta}`}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p style={{ fontSize: 13, marginTop: 4 }}>
        <Link href="/calendar" style={{ fontWeight: 600 }}>
          일정 달력 전체 보기 →
        </Link>
      </p>

      <h2 style={{ fontSize: 16, marginTop: 20 }}>최근 조합 소식</h2>
      {recentFeed.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
          아직 등록된 활동·회의·결정이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {recentFeed.map((item) => (
            <li key={item.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {item.at.toISOString().slice(0, 10)} · {item.kind}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={item.href}>{item.title}</Link>
              </div>
              {item.meta && (
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{item.meta}</div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p style={{ fontSize: 13, marginTop: 16 }}>
        <Link href="/menu" style={{ fontWeight: 600 }}>
          전체 메뉴 보기 →
        </Link>
      </p>

      <p style={{ fontSize: 13 }}>
        <Link href="/social-assets" style={{ fontWeight: 600 }}>
          사회적 자산 현황 보기 →
        </Link>
      </p>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>나의 활동</h2>
      {!subjectId && (
        <p className="card" style={{ color: "var(--color-danger)", fontSize: 13 }}>
          계정에 연결된 사람 정보가 없어 개인 참여·기여 현황을 볼 수 없습니다. 사무국에 문의하세요.
        </p>
      )}

      {activeAssignments.length === 0 && needsRevision.length === 0 && recentConfirmed.length === 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <p style={{ fontWeight: 600, margin: "0 0 6px" }}>공동체IT 운영허브에 오신 것을 환영합니다</p>
          <p style={{ fontSize: 13, color: "var(--color-text-muted)", margin: "0 0 12px" }}>
            이 곳에서 활동 참여 신청, 기여 기록, 상담·수요 확인, 회의·결정, 공유 자원·결과물
            조회, 사회적 자산 현황까지 한 곳에서 처리할 수 있습니다. 아직 참여한 활동이
            없다면 먼저 전체 메뉴에서 둘러보세요.
          </p>
          <Link href="/menu" className="btn-link">
            전체 메뉴 둘러보기
          </Link>
        </div>
      )}

      <p>
        <Link href="/my/contributions/new" className="btn-link">
          오늘 기록하기
        </Link>
      </p>

      {isReviewer && (pendingContributions > 0 || pendingAssignments > 0 || pendingOwnNeeds > 0) && (
        <>
          <h2 style={{ fontSize: 16, marginTop: 20 }}>담당자로서 처리할 일</h2>
          <ul className="card-list">
            {pendingContributions > 0 && (
              <li className="card">
                확인 대기 기여 {pendingContributions}건{" "}
                <Link href="/review" style={{ fontWeight: 600 }}>
                  담당자 확인함 →
                </Link>
              </li>
            )}
            {pendingAssignments > 0 && (
              <li className="card">
                참여 신청 대기 {pendingAssignments}건{" "}
                <Link href="/activities" style={{ fontWeight: 600 }}>
                  내 활동에서 확인 →
                </Link>
              </li>
            )}
            {pendingOwnNeeds > 0 && (
              <li className="card">
                확인 시작 대기 상담·수요 {pendingOwnNeeds}건{" "}
                <Link href="/needs" style={{ fontWeight: 600 }}>
                  우리 조합에서 확인 →
                </Link>
              </li>
            )}
          </ul>
        </>
      )}

      {(isAdmin && (pendingInvitations > 0 || unreviewedNeeds > 0)) ||
      (isDecisionManager && pendingDecisionTasks > 0) ||
      (isResourceManager && overdueResourceLoans > 0) ||
      (isFinance && (pendingInvoiceApprovals > 0 || unreconciledTransactions > 0)) ? (
        <>
          <h2 style={{ fontSize: 16, marginTop: 20 }}>운영 현황</h2>
          <ul className="card-list">
            {isAdmin && pendingInvitations > 0 && (
              <li className="card">
                응답 대기 중인 초대 {pendingInvitations}건{" "}
                <Link href="/admin/invitations" style={{ fontWeight: 600 }}>
                  초대 관리 →
                </Link>
              </li>
            )}
            {isAdmin && unreviewedNeeds > 0 && (
              <li className="card">
                아직 확인을 시작하지 않은 상담·수요 {unreviewedNeeds}건 (조합 전체){" "}
                <Link href="/needs" style={{ fontWeight: 600 }}>
                  우리 조합에서 확인 →
                </Link>
              </li>
            )}
            {isDecisionManager && pendingDecisionTasks > 0 && (
              <li className="card">
                결정에 딸린 미완료 업무 {pendingDecisionTasks}건{" "}
                <Link href="/decisions" style={{ fontWeight: 600 }}>
                  회의·결정에서 확인 →
                </Link>
              </li>
            )}
            {isResourceManager && overdueResourceLoans > 0 && (
              <li className="card">
                반납 예정일이 지난 대여 자원 {overdueResourceLoans}건{" "}
                <Link href="/resources" style={{ fontWeight: 600 }}>
                  자원 목록에서 확인 →
                </Link>
              </li>
            )}
            {isFinance && pendingInvoiceApprovals > 0 && (
              <li className="card">
                내 승인을 기다리는 청구 {pendingInvoiceApprovals}건{" "}
                <Link href="/contracts" style={{ fontWeight: 600 }}>
                  계약·청구에서 확인 →
                </Link>
              </li>
            )}
            {isFinance && unreconciledTransactions > 0 && (
              <li className="card">
                대사되지 않은 거래 {unreconciledTransactions}건{" "}
                <Link href="/transactions" style={{ fontWeight: 600 }}>
                  거래 목록에서 확인 →
                </Link>
              </li>
            )}
          </ul>
        </>
      ) : null}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>참여 중인 활동 ({activeAssignments.length})</h2>
      {activeAssignments.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          참여 중인 활동이 없습니다.{" "}
          <Link href="/activities" style={{ fontWeight: 600 }}>
            참여할 일 둘러보기 →
          </Link>
        </p>
      ) : (
        <ul className="card-list">
          {activeAssignments.map((assignment) => (
            <li key={assignment.id} className="card">
              <div style={{ fontWeight: 600 }}>
                <Link href={`/activities/${assignment.activity.id}`}>{assignment.activity.title}</Link>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 6,
                  fontSize: 12,
                  color: "var(--color-text-muted)",
                }}
              >
                <span>{assignment.activity.displayId}</span>
                <span className={`badge ${ASSIGNMENT_STATUS_BADGE_TONE[assignment.status]}`}>
                  {ASSIGNMENT_STATUS_LABELS[assignment.status]}
                </span>
                <span>역할: {assignment.role}</span>
              </div>
              <p style={{ marginBottom: 0, marginTop: 8 }}>
                <Link
                  href={`/my/contributions/new?activityId=${assignment.activity.id}`}
                  style={{ fontSize: 13, fontWeight: 600 }}
                >
                  이 활동으로 기록하기 →
                </Link>
              </p>
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>보완 요청 ({needsRevision.length})</h2>
      {needsRevision.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          보완 요청된 기여가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {needsRevision.map((contribution) => (
            <li key={contribution.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {contribution.displayId}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                {contribution.activity?.title ?? contribution.need?.title ?? "(연결 안 됨)"}
              </div>
              {contribution.revisionReason && (
                <div style={{ fontSize: 12, color: "var(--color-danger)" }}>
                  보완 요청: {contribution.revisionReason}
                </div>
              )}
              <p style={{ marginBottom: 0, marginTop: 8 }}>
                <Link
                  href={`/my/contributions/new?id=${contribution.id}`}
                  style={{ fontSize: 13, fontWeight: 600 }}
                >
                  보완해서 다시 제출 →
                </Link>
              </p>
            </li>
          ))}
        </ul>
      )}

      <h2 style={{ fontSize: 16, marginTop: 20 }}>최근 확인 결과</h2>
      {recentConfirmed.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          아직 확인된 기여가 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {recentConfirmed.map((contribution) => (
            <li key={contribution.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                {contribution.displayId}
                {contribution.confirmedAt &&
                  ` · ${contribution.confirmedAt.toISOString().slice(0, 10)} 확인`}
              </div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                {contribution.activity?.title ?? contribution.need?.title ?? "(연결 안 됨)"}
              </div>
              <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                {contribution.description}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
