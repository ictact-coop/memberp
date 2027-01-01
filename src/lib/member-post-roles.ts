import { prisma } from "@/lib/prisma";
import { ACTIVITY_OPERATIONS_ROLES, getActiveRoles } from "@/lib/auth/roles";

// 게시 권한(FR-27) — "단위별 주 게시자와 대체 게시자를 지정한다"(v1.1
// §6)는 요청을, 이미 있던 PermissionGrant(scopeType=ORG_UNIT, scopeId=그
// 단위 Subject.id) 부여 방식으로 그대로 구현한다. 역할 관리 화면
// (`/admin/roles`)은 이 부여를 만드는 화면이 이미 있었지만, 실제로 그
// 부여를 검사해 쓰는 기능은 이번이 처음이다.
//
// 전역 운영 역할(ACTIVITY_OPERATIONS_ROLES)을 가진 계정은 모든 단위에
// 게시할 수 있다 — 활동 등록·결정 등록 등 이 코드베이스 전반에서 같은
// 역할이 이미 "운영 전반을 다루는 자격"으로 쓰이고 있어 그 원칙을 그대로
// 따른 것이다. 그 외에는 해당 단위로 범위가 지정된 권한 부여가 있어야
// 한다(역할 종류는 무엇이든 상관없다 — 기구 범위로 부여됐다는 사실 자체가
// "이 단위의 게시 담당"이라는 뜻이다).
export async function canPublishForOrgUnit(accountId: string, orgUnitSubjectId: string): Promise<boolean> {
  const roles = await getActiveRoles(accountId);
  if (roles.some((role) => ACTIVITY_OPERATIONS_ROLES.includes(role))) {
    return true;
  }
  const now = new Date();
  const grant = await prisma.permissionGrant.findFirst({
    where: {
      accountId,
      scopeType: "ORG_UNIT",
      scopeId: orgUnitSubjectId,
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    select: { id: true },
  });
  return grant !== null;
}

// 새 글 작성 화면의 "게시 단위" 선택지 — "게시 단위만 표시. 담당 단위가
// 하나면 기본 선택"(v1.1 §4.1)대로, 이 계정이 실제로 게시할 수 있는
// 단위만 돌려준다. 전역 운영 역할 보유자는 모든(보관되지 않은) 기구를
// 고를 수 있다.
export async function getPublishableOrgUnits(
  accountId: string,
): Promise<{ id: string; displayId: string; name: string }[]> {
  const roles = await getActiveRoles(accountId);
  const isGlobalOps = roles.some((role) => ACTIVITY_OPERATIONS_ROLES.includes(role));

  if (isGlobalOps) {
    return prisma.subject.findMany({
      where: { type: "ORG_UNIT", archivedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, displayId: true, name: true },
    });
  }

  const now = new Date();
  const grants = await prisma.permissionGrant.findMany({
    where: {
      accountId,
      scopeType: "ORG_UNIT",
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    select: { scopeId: true },
  });
  const orgUnitIds = Array.from(
    new Set(grants.map((grant) => grant.scopeId).filter((id): id is string => id !== null)),
  );
  if (orgUnitIds.length === 0) return [];

  return prisma.subject.findMany({
    where: { id: { in: orgUnitIds }, type: "ORG_UNIT", archivedAt: null },
    orderBy: { name: "asc" },
    select: { id: true, displayId: true, name: true },
  });
}
