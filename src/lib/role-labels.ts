import type { PermissionRole, ScopeType } from "@prisma/client";

// v1.0 §3 역할표
export const ROLE_LABELS: Record<PermissionRole, string> = {
  MEMBER: "조합원",
  ACTIVITY_MANAGER: "활동 책임자",
  DOMAIN_OPERATOR: "분야 운영자",
  SECRETARIAT: "사무국",
  FINANCE: "재무 담당자",
  BOARD: "이사회·위원회",
  SYSTEM_ADMIN: "시스템 관리자",
  EXTERNAL_PARTICIPANT: "외부 참여자",
};

// 역할 부여 화면(/admin/roles)에서 체크박스 옆에 보여주는 설명 — v0.1
// §4.10 권한표와 실제 코드의 역할별 권한 목록(roles.ts의 *_ROLES 상수)을
// 근거로 적었다. ELEVATED_ROLES(BOARD·FINANCE·SECRETARIAT·SYSTEM_ADMIN)는
// 로그인 시 TOTP 2단계 인증도 추가로 요구된다(ADR-0002).
export const ROLE_DESCRIPTIONS: Record<PermissionRole, string> = {
  MEMBER:
    "별도로 부여하지 않아도 모든 조합원이 갖는 기본 권한입니다. 본인의 참여·기여 입력과 열람, 조합원 공개 자료 읽기, 공유글 읽기·댓글, 상담·수요 제출을 할 수 있습니다.",
  ACTIVITY_MANAGER:
    "자신이 책임자로 지정된 활동에 한해 운영 권한을 갖습니다. 활동 등록, 담당자 확인함에서 그 활동의 기여·참여 신청 확인, 결과물 등록을 할 수 있습니다. 범위를 특정 활동으로 좁혀 부여하는 것이 일반적입니다.",
  DOMAIN_OPERATOR:
    "특정 분야·기구 단위의 운영을 돕습니다. 활동 책임자와 같은 운영 권한(활동 등록, 담당자 확인함)을 갖되 개별 활동이 아니라 분야 전반을 맡는다는 점이 다릅니다. 범위를 특정 기구로 좁혀 부여합니다.",
  SECRETARIAT:
    "조합 운영 전반을 관리합니다. 계정·역할·초대 관리, 분류·기구 관리, 자원·결과물·지표 등록, 회의·결정 등록, 공지 발송 등 대부분의 운영 화면에 접근합니다. 2단계 인증(TOTP)이 필수입니다.",
  FINANCE:
    "계약·청구·거래·정산을 전담합니다. 청구 승인, 거래 대사, 개인 정산 처리 등 금전이 오가는 업무만 볼 수 있고 그 밖의 운영 업무는 기본적으로 제한됩니다. 2단계 인증(TOTP)이 필수입니다.",
  BOARD:
    "조합의 의사결정 권한기구입니다. 회의·결정 등록·의결을 담당하고, 성과·자산 심의·평가에 참여합니다. 2단계 인증(TOTP)이 필수입니다.",
  SYSTEM_ADMIN:
    "시스템 전체에 접근하는 최고 관리자입니다. 위 모든 역할의 권한을 포함하며, 계정 상태 강제 전환·데이터 내보내기 등 시스템 자체를 다루는 기능도 이 역할에만 열려 있습니다. 2단계 인증(TOTP)이 필수이고, 유일하게 이메일 로그인 링크 방식을 계속 씁니다.",
  EXTERNAL_PARTICIPANT:
    "조합원은 아니지만 특정 활동·교육 등에 제한적으로 참여하는 외부인입니다. 열람 위주의 최소 권한만 가지며, 공지 발송 대상으로 분류할 때도 씁니다.",
};

export const SCOPE_TYPE_LABELS: Record<ScopeType, string> = {
  GLOBAL: "전체",
  ACTIVITY: "특정 활동",
  ORG_UNIT: "특정 기구",
};
