import type { AssignmentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ACTIVITY_OPERATIONS_ROLES, DELIVERABLE_ROLES, getActiveRoles } from "@/lib/auth/roles";

// 공통 서버 가시성 함수(v1.1 개발계획서 FR-25) — Activity.visibility는 저장·
// 표시만 되고 실제 열람 차단은 어디에서도 하지 않던 기존 한계를 메운다.
// 목록 조회(WHERE 절)와 상세 조회(단건 존재 여부)가 같은 로직을 공유하도록
// "허용되는 행의 조건"을 한 군데서만 만든다 — 둘을 따로 구현하면 나중에
// 한쪽만 고치는 어긋남이 생기기 쉽다. 상세 조회는 이 where를 그대로
// `{ id: activityId, ...where }`에 합쳐 쓰면 된다(Prisma는 같은 객체의
// 여러 키를 AND로 묶는다) — 허용되지 않으면 결과가 없어 존재 자체를
// 드러내지 않는다(404와 구분 불가).
//
// 등급별 허용 범위:
// - MEMBER(조합원 공개): 로그인한 조합원 누구나.
// - PENDING_REVIEW(공개 검토 대기)·RESTRICTED(제한): 책임자·결재 위임자·
//   운영 역할(ACTIVITY_OPERATIONS_ROLES)·이 활동에 범위가 지정된 권한
//   부여(PermissionGrant scopeType=ACTIVITY)만.
// - TEAM(담당팀만): 위 전부에 더해, 수락되었거나 진행 중인 참여 배정자까지.
export async function activityVisibilityWhere(accountId: string): Promise<Prisma.ActivityWhereInput> {
  const now = new Date();
  const [roles, account, scopedGrants] = await Promise.all([
    getActiveRoles(accountId),
    prisma.account.findUnique({ where: { id: accountId }, select: { subjectId: true } }),
    prisma.permissionGrant.findMany({
      where: {
        accountId,
        scopeType: "ACTIVITY",
        startDate: { lte: now },
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
      select: { scopeId: true },
    }),
  ]);

  // 운영 역할 보유자는 담당자 확인함(/review) 등 기존 화면과 같은 원칙으로
  // 전체를 본다 — 조회 자체를 운영 업무로 제한하는 화면들과 일관되게.
  if (roles.some((role) => ACTIVITY_OPERATIONS_ROLES.includes(role))) {
    return {};
  }

  const scopedActivityIds = scopedGrants
    .map((grant) => grant.scopeId)
    .filter((id): id is string => id !== null);
  const subjectId = account?.subjectId ?? null;

  return {
    OR: [
      { visibility: "MEMBER" },
      { managerAccountId: accountId },
      { approverAccountId: accountId },
      ...(scopedActivityIds.length > 0 ? [{ id: { in: scopedActivityIds } }] : []),
      ...(subjectId
        ? [
            {
              visibility: "TEAM" as const,
              assignments: {
                some: { subjectId, status: { in: ["ACCEPTED", "IN_PROGRESS"] as AssignmentStatus[] } },
              },
            },
          ]
        : []),
    ],
  };
}

// 상담·수요(Need)는 Activity와 달리 참여 배정 개념이 없다 — 그래서 TEAM
// 등급도 PENDING_REVIEW·RESTRICTED와 같은 허용 범위(담당자·접수자 본인·
// 대상자 본인·운영 역할)로 둔다. Need에는 scopeType=ACTIVITY 같은 전용
// 권한 부여 범위도 없어 그 조건은 뺐다.
export async function needVisibilityWhere(accountId: string): Promise<Prisma.NeedWhereInput> {
  const [roles, account] = await Promise.all([
    getActiveRoles(accountId),
    prisma.account.findUnique({ where: { id: accountId }, select: { subjectId: true } }),
  ]);

  if (roles.some((role) => ACTIVITY_OPERATIONS_ROLES.includes(role))) {
    return {};
  }

  const subjectId = account?.subjectId ?? null;

  return {
    OR: [
      { visibility: "MEMBER" },
      { assigneeAccountId: accountId },
      ...(subjectId ? [{ raisedBySubjectId: subjectId }, { beneficiarySubjectId: subjectId }] : []),
    ],
  };
}

// 결과물(Deliverable)은 작성자(Subject)와 연결된 활동(선택)을 갖는다. 활동이
// 있으면 그 활동의 책임자·결재 위임자·참여 배정자까지 같은 자격으로 본다
// (Activity의 TEAM 허용 범위를 그대로 따라간 것) — 활동이 없는 결과물은
// 작성자 본인·운영 역할로만 좁아진다.
export async function deliverableVisibilityWhere(accountId: string): Promise<Prisma.DeliverableWhereInput> {
  const [roles, account] = await Promise.all([
    getActiveRoles(accountId),
    prisma.account.findUnique({ where: { id: accountId }, select: { subjectId: true } }),
  ]);

  if (roles.some((role) => DELIVERABLE_ROLES.includes(role))) {
    return {};
  }

  const subjectId = account?.subjectId ?? null;

  return {
    OR: [
      { visibility: "MEMBER" },
      ...(subjectId ? [{ authorSubjectId: subjectId }] : []),
      { activity: { managerAccountId: accountId } },
      { activity: { approverAccountId: accountId } },
      ...(subjectId
        ? [
            {
              visibility: "TEAM" as const,
              activity: {
                assignments: {
                  some: { subjectId, status: { in: ["ACCEPTED", "IN_PROGRESS"] as AssignmentStatus[] } },
                },
              },
            },
          ]
        : []),
    ],
  };
}
