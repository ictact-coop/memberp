import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { ACTIVITY_OPERATIONS_ROLES, DECISION_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { ACTIVITY_STATUS_BADGE_TONE, ACTIVITY_STATUS_LABELS } from "@/lib/activity-labels";
import { activityVisibilityWhere } from "@/lib/visibility";

export const dynamic = "force-dynamic";

const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// UTC 자정 기준으로 날짜만 다룬다 — 이 코드베이스의 날짜 입력(`type="date"`)이
// 이미 그렇게 저장되므로, 달력 쪽도 같은 기준을 따라야 하루씩 밀리지 않는다.
function dateOnly(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day));
}

function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + month + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}

// 활동·세부 활동(Task) 일정 달력 — 활동과 업무를 등록할 때 이미 입력하는
// 날짜(Activity.plannedStartDate/plannedEndDate·actualStartDate/actualEndDate,
// Task.dueDate)를 달마다 모아 격자로 보여준다. 새 모델·새 날짜 필드는
// 없다 — 이미 있는 일정 데이터를 "목록"이 아니라 "달력"으로 다시 보여주는
// 읽기 전용 화면이다.
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const active = await requireActiveSession();
  const { year: yearRaw, month: monthRaw } = await searchParams;

  const now = new Date();
  const parsedYear = yearRaw ? Number(yearRaw) : now.getUTCFullYear();
  const parsedMonth = monthRaw ? Number(monthRaw) - 1 : now.getUTCMonth();
  const year = Number.isFinite(parsedYear) ? parsedYear : now.getUTCFullYear();
  const month = Number.isFinite(parsedMonth) && parsedMonth >= 0 && parsedMonth <= 11 ? parsedMonth : now.getUTCMonth();

  const monthStart = dateOnly(year, month, 1);
  const monthEnd = dateOnly(year, month + 1, 1); // 다음 달 1일(배타적 상한)
  const prev = addMonths(year, month, -1);
  const next = addMonths(year, month, 1);

  const canSeeDecisionTasks = await hasAnyRole(active.account.id, DECISION_ROLES);
  // 활동 등록 권한이 있는 사람만 달력에서 바로 등록 진입점(상단 버튼·칸별
  // "+")을 본다 — 없는 사람에게 보여줘봐야 /activities/new에서
  // requireRole에 막혀 돌아올 뿐이다.
  const canCreateActivity = await hasAnyRole(active.account.id, ACTIVITY_OPERATIONS_ROLES);

  // 활동: 계획 일정(plannedStartDate/plannedEndDate)이 있으면 그걸, 없으면
  // 실제 일정(actualStartDate/actualEndDate)을 쓴다 — 어느 쪽도 없으면 달력에
  // 올릴 날짜 자체가 없어 제외된다. 활동 조회는 /activities 목록과 같은
  // 가시성 필터(FR-25, `activityVisibilityWhere`)를 쓴다 — 날짜 범위 조건도
  // 이미 최상위 OR을 쓰고 있어 가시성 조건과 합칠 때는 AND로 감싼다(두
  // 최상위 OR 키는 서로 덮어써서 같이 못 쓴다).
  const visibilityWhere = await activityVisibilityWhere(active.account.id);
  const activities = await prisma.activity.findMany({
    where: {
      archivedAt: null,
      supersededByActivityId: null,
      AND: [
        {
          OR: [
            { plannedStartDate: { lt: monthEnd }, plannedEndDate: { gte: monthStart } },
            { plannedStartDate: { gte: monthStart, lt: monthEnd } },
            { AND: [{ plannedStartDate: null }, { actualStartDate: { lt: monthEnd } }, { actualEndDate: { gte: monthStart } }] },
            { AND: [{ plannedStartDate: null }, { actualStartDate: { gte: monthStart, lt: monthEnd } }] },
          ],
        },
        visibilityWhere,
      ],
    },
    select: {
      id: true,
      title: true,
      status: true,
      plannedStartDate: true,
      plannedEndDate: true,
      actualStartDate: true,
      actualEndDate: true,
    },
  });

  // 일정형 공유글(FR-27, kind=EVENT) — 조합원 공개(MEMBER) + 게시됨
  // (PUBLISHED)인 것만. 달력은 /activities처럼 로그인한 누구에게나 열려
  // 있어, TEAM/RESTRICTED 공개범위 글은 여기 넣지 않는다(해당 단위 게시
  // 담당자는 `/posts`에서 따로 본다).
  const posts = await prisma.memberPost.findMany({
    where: {
      archivedAt: null,
      kind: "EVENT",
      publicationState: "PUBLISHED",
      audience: "MEMBER",
      startsAt: { lt: monthEnd },
      OR: [{ endsAt: { gte: monthStart } }, { endsAt: null, startsAt: { gte: monthStart } }],
    },
    select: { id: true, title: true, startsAt: true, endsAt: true },
  });

  // 세부 활동(업무): 담당 활동의 책임자·본인이 담당자인 업무만 보여준다(활동
  // 상세의 "업무" 절이 이미 쓰는 가시성과 같은 원칙 — 담당자 확인함처럼
  // OR로 한 번에 가린다). 결정에 딸린 업무는 DECISION_ROLES 보유자에게만
  // 보인다. 취소된 업무는 이제 일정이 아니므로 뺀다.
  const tasks = await prisma.task.findMany({
    where: {
      dueDate: { gte: monthStart, lt: monthEnd },
      status: { not: "CANCELLED" },
      OR: [
        { assigneeAccountId: active.account.id },
        { activity: { managerAccountId: active.account.id } },
        ...(canSeeDecisionTasks ? [{ decisionId: { not: null } }] : []),
      ],
    },
    select: { id: true, title: true, dueDate: true, activityId: true, decisionId: true },
  });

  type DayEntry =
    | { kind: "activity"; id: string; title: string; status: keyof typeof ACTIVITY_STATUS_LABELS }
    | { kind: "task"; id: string; title: string; activityId: string | null }
    | { kind: "post"; id: string; title: string };

  const entriesByDay = new Map<string, DayEntry[]>();
  const pushEntry = (key: string, entry: DayEntry) => {
    const list = entriesByDay.get(key) ?? [];
    list.push(entry);
    entriesByDay.set(key, list);
  };

  for (const activity of activities) {
    const start = activity.plannedStartDate ?? activity.actualStartDate;
    if (!start) continue;
    const end = activity.plannedEndDate ?? activity.actualEndDate ?? start;
    const rangeStart = start < monthStart ? monthStart : start;
    const rangeEnd = end >= monthEnd ? new Date(monthEnd.getTime() - 86400000) : end;
    for (let d = new Date(rangeStart); d <= rangeEnd; d = new Date(d.getTime() + 86400000)) {
      pushEntry(toDateKey(d), { kind: "activity", id: activity.id, title: activity.title, status: activity.status });
    }
  }
  for (const task of tasks) {
    if (!task.dueDate) continue;
    pushEntry(toDateKey(task.dueDate), { kind: "task", id: task.id, title: task.title, activityId: task.activityId });
  }
  for (const post of posts) {
    if (!post.startsAt) continue;
    const end = post.endsAt ?? post.startsAt;
    const rangeStart = post.startsAt < monthStart ? monthStart : post.startsAt;
    const rangeEnd = end >= monthEnd ? new Date(monthEnd.getTime() - 86400000) : end;
    for (let d = new Date(rangeStart); d <= rangeEnd; d = new Date(d.getTime() + 86400000)) {
      pushEntry(toDateKey(d), { kind: "post", id: post.id, title: post.title });
    }
  }

  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = monthStart.getUTCDay();
  const cells: (Date | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => dateOnly(year, month, i + 1))];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const todayKey = toDateKey(now);

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, marginBottom: 4 }}>일정 달력</h1>
          <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
            활동 일정과(내가 볼 수 있는) 세부 활동(업무) 기한을 달마다 모아 봅니다.
          </p>
        </div>
        {canCreateActivity && (
          <Link href="/activities/new" className="btn-link" style={{ flexShrink: 0 }}>
            새 활동 등록
          </Link>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "12px 0" }}>
        <Link href={`/calendar?year=${prev.year}&month=${prev.month + 1}`} style={{ fontWeight: 600 }}>
          ← 이전 달
        </Link>
        <strong style={{ fontSize: 16 }}>
          {year}년 {month + 1}월
        </strong>
        <Link href={`/calendar?year=${next.year}&month=${next.month + 1}`} style={{ fontWeight: 600 }}>
          다음 달 →
        </Link>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {WEEKDAY_LABELS.map((label) => (
                <th
                  key={label}
                  style={{
                    fontSize: 12,
                    color: "var(--color-text-muted)",
                    fontWeight: 600,
                    padding: "4px 2px",
                    textAlign: "left",
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIdx) => (
              <tr key={weekIdx}>
                {week.map((date, dayIdx) => {
                  const key = date ? toDateKey(date) : `${weekIdx}-${dayIdx}`;
                  const entries = date ? (entriesByDay.get(toDateKey(date)) ?? []) : [];
                  const isToday = date && toDateKey(date) === todayKey;
                  return (
                    <td
                      key={key}
                      style={{
                        verticalAlign: "top",
                        border: "1px solid var(--color-border)",
                        padding: 4,
                        height: 80,
                        width: `${100 / 7}%`,
                        background: isToday ? "var(--badge-blue-bg)" : "transparent",
                      }}
                    >
                      {date && (
                        <>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                            <span style={{ fontSize: 12, fontWeight: isToday ? 700 : 500 }}>{date.getUTCDate()}</span>
                            {canCreateActivity && (
                              <Link
                                href={`/activities/new?date=${key}`}
                                title="이 날짜로 새 활동 등록"
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: "var(--color-primary)",
                                  textDecoration: "none",
                                  padding: "0 4px",
                                }}
                              >
                                +
                              </Link>
                            )}
                          </div>
                          {entries.slice(0, 3).map((entry, i) => {
                            const href =
                              entry.kind === "activity"
                                ? `/activities/${entry.id}`
                                : entry.kind === "post"
                                  ? `/posts/${entry.id}`
                                  : `/activities/${entry.activityId ?? ""}`;
                            const tone =
                              entry.kind === "activity"
                                ? "green"
                                : entry.kind === "post"
                                  ? "blue"
                                  : "yellow";
                            return (
                              <Link
                                key={`${entry.kind}-${entry.id}-${i}`}
                                href={href}
                                style={{
                                  display: "block",
                                  fontSize: 11,
                                  marginBottom: 2,
                                  padding: "1px 4px",
                                  borderRadius: 4,
                                  textDecoration: "none",
                                  background: `var(--badge-${tone}-bg)`,
                                  color: `var(--badge-${tone}-text)`,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                                title={entry.title}
                              >
                                {entry.kind === "task" ? "할일 · " : ""}
                                {entry.kind === "post" ? "일정 · " : ""}
                                {entry.title}
                              </Link>
                            );
                          })}
                          {entries.length > 3 && (
                            <div style={{ fontSize: 10, color: "var(--color-text-muted)" }}>
                              +{entries.length - 3}건 더
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 24 }}>이 달의 활동 ({activities.length})</h2>
      {activities.length === 0 ? (
        <p style={{ color: "var(--color-text-muted)" }}>이 달에 일정이 있는 활동이 없습니다.</p>
      ) : (
        <ul className="card-list">
          {activities.map((activity) => (
            <li key={activity.id} className="card">
              <Link href={`/activities/${activity.id}`} style={{ fontWeight: 600 }}>
                {activity.title}
              </Link>{" "}
              <span className={`badge ${ACTIVITY_STATUS_BADGE_TONE[activity.status]}`}>
                {ACTIVITY_STATUS_LABELS[activity.status]}
              </span>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 4 }}>
                {(activity.plannedStartDate ?? activity.actualStartDate)?.toISOString().slice(0, 10) ?? "날짜 미정"}
                {" ~ "}
                {(activity.plannedEndDate ?? activity.actualEndDate)?.toISOString().slice(0, 10) ?? "미정"}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
