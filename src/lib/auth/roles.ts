import type { PermissionRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "./session";

// v0.1 §4.10 권한표: 계정별 역할·담당 범위·기간을 PermissionGrant에 기록한다.
// 기간이 지난 부여는 자동으로 제외된다 — 임기가 끝난 임원이 계속 권한을 갖지 않도록.
export async function getActiveRoles(accountId: string): Promise<PermissionRole[]> {
  const now = new Date();
  const grants = await prisma.permissionGrant.findMany({
    where: {
      accountId,
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    select: { role: true },
  });
  return grants.map((grant) => grant.role);
}

export async function hasAnyRole(accountId: string, roles: PermissionRole[]): Promise<boolean> {
  if (roles.length === 0) return false;
  const now = new Date();
  const grant = await prisma.permissionGrant.findFirst({
    where: {
      accountId,
      role: { in: roles },
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    select: { id: true },
  });
  return grant !== null;
}

// (protected) 화면에서 "이 역할이 있어야만 들어올 수 있다"를 강제할 때 쓴다.
// 권한이 없으면 /login이 아니라 /forbidden으로 보낸다 — 이미 로그인은 되어 있고
// 단지 권한이 없는 것이므로, 로그인 화면으로 돌려보내는 건 잘못된 안내다.
export async function requireRole(roles: PermissionRole[]) {
  const active = await requireActiveSession();
  const allowed = await hasAnyRole(active.account.id, roles);
  if (!allowed) {
    redirect("/forbidden");
  }
  return active;
}

// 활동을 운영·확인할 자격이 있다고 보는 역할 — 담당자 확인함(/review) 접근과
// 활동 등록(/activities/new) 둘 다 이 역할로 판단한다.
export const ACTIVITY_OPERATIONS_ROLES: PermissionRole[] = [
  "ACTIVITY_MANAGER",
  "DOMAIN_OPERATOR",
  "SECRETARIAT",
  "BOARD",
  "SYSTEM_ADMIN",
];

// 회의·결정(FR-15) 등록·관리 — 결정은 특정 활동 책임자 소관이 아니라 의사결정
// 주체(이사회 등)·운영 전반을 다루는 역할의 몫으로 본다.
export const DECISION_ROLES: PermissionRole[] = ["BOARD", "SECRETARIAT", "SYSTEM_ADMIN"];

// 자원 관리(FR-21) 등록·대여·반납·수리·폐기 처리 — 기구·분류 관리와 같은
// 운영 전반 권한(SECRETARIAT/SYSTEM_ADMIN)으로 둔다. 이 역할 보유자는
// /admin/audit-log(entityType=Resource)로 전체 이력도 볼 수 있어 그대로
// 이력 조회 권한과도 맞아떨어진다.
export const RESOURCE_ROLES: PermissionRole[] = ["SECRETARIAT", "SYSTEM_ADMIN"];

// 계약·청구(FR-19) 조회·관리 — v1.0 §3 역할표가 "재무 담당자: 계약·청구·수납·
// 지급 확인"이라고 못박은 영역이라, 다른 R2/R3 목록(활동·수요·결정 등)과
// 달리 조회 자체도 이 역할로 제한한다(금전 정보라 전체 공개 대상이 아님).
export const FINANCE_ROLES: PermissionRole[] = ["FINANCE", "SYSTEM_ADMIN"];

// 지표·성과(FR-18) 정의·측정값 등록 — 자원 관리와 같은 운영 전반 권한
// (SECRETARIAT/SYSTEM_ADMIN)으로 둔다. 조회(목록·상세)는 금전 정보가
// 아니라 활동·결정처럼 로그인한 누구나 볼 수 있게 열어 둔다.
export const INDICATOR_ROLES: PermissionRole[] = ["SECRETARIAT", "SYSTEM_ADMIN"];

// 결과물·지식(FR-17) 등록·공개범위 검토 — 자원·지표와 같은 운영 전반
// 권한. 조회(목록·상세)는 로그인한 누구나 가능하다 — Deliverable·Need·
// Subject의 visibility는 아직 저장·표시만 하고 실제 접근 차단은 하지
// 않는다(v1.1 FR-25가 지적한 기존 한계. Activity는 `src/lib/visibility.ts`
// `activityVisibilityWhere`로 1단계 적용을 마쳤다 — "가시성 필터 적용
// — Activity(FR-25 1단계)" 절 참고. 나머지 모델은 다음 라운드 범위).
export const DELIVERABLE_ROLES: PermissionRole[] = ["SECRETARIAT", "SYSTEM_ADMIN"];

// 담당자 확인함(/review)은 두 가지 방식 중 하나로 접근 자격을 얻는다:
// 1) 역할 부여(ACTIVITY_MANAGER 등)를 받았거나
// 2) 실제로 활동·수요에 담당자로 지정되어 있거나(Activity.managerAccountId 등)
// 활동을 역할 부여 없이도 만들 수 있게(예: 부트스트랩 스크립트) 되어 있어, 역할만으로
// 제한하면 실제 담당자가 자기 활동을 확인하지 못하는 상황이 생긴다.
export async function canAccessReviewInbox(accountId: string): Promise<boolean> {
  const [hasElevatedRole, managesActivity, assignedNeed] = await Promise.all([
    hasAnyRole(accountId, ACTIVITY_OPERATIONS_ROLES),
    prisma.activity.findFirst({ where: { managerAccountId: accountId }, select: { id: true } }),
    prisma.need.findFirst({ where: { assigneeAccountId: accountId }, select: { id: true } }),
  ]);
  return hasElevatedRole || managesActivity !== null || assignedNeed !== null;
}
