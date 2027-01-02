import { FINANCE_ROLES, canAccessReviewInbox, hasAnyRole } from "@/lib/auth/roles";

export type MenuLink = { href: string; label: string; description: string };
export type MenuGroup = { title: string; links: MenuLink[] };

// 전체 메뉴(/menu)와 데스크톱 사이드바(DesktopSidebar)가 공유하는 사이트
// 지도 — 지금까지 구현한 모든 화면(R1~R4)을 영역별로 묶는다. 둘 다 같은
// 접근 자격 판단을 쓰므로(조회 자체가 역할로 막힌 화면은 접근 자격이 없으면
// 통째로 뺀다 — 기존 활동 상세의 "목록은 담당자에게만 보인다" 판단과 같은
// 원칙) 로직을 여기 한 곳에 두고 두 화면이 그대로 가져다 쓴다.
export async function buildMenuGroups(accountId: string): Promise<MenuGroup[]> {
  const [canReview, isAdmin, isFinance] = await Promise.all([
    canAccessReviewInbox(accountId),
    hasAnyRole(accountId, ["SECRETARIAT", "SYSTEM_ADMIN"]),
    hasAnyRole(accountId, FINANCE_ROLES),
  ]);

  return [
    {
      title: "소식",
      links: [
        { href: "/posts", label: "공유글", description: "활동단위가 조합원에게 공유한 소식·일정" },
        { href: "/org-units", label: "활동단위", description: "단위별 소식과 주관 활동 모아보기" },
      ],
    },
    {
      title: "참여하기",
      links: [
        { href: "/activities", label: "참여할 일", description: "진행 중인 활동 둘러보고 참여 신청" },
        { href: "/my/participation", label: "내 참여", description: "내 신청·배정 상태와 활동별 기록 진입점" },
        { href: "/my/contributions/new", label: "기록하기", description: "활동·상담에 한 일을 기록(기여 작성)" },
        { href: "/my/contributions", label: "내 기여", description: "임시저장·제출·확인 상태와 수정 이력" },
        ...(canReview
          ? [{ href: "/review", label: "담당자 확인함", description: "내가 담당하는 활동·상담의 제출된 기여 확인" }]
          : []),
      ],
    },
    {
      title: "상담·필요",
      links: [{ href: "/needs", label: "상담·수요", description: "접수된 상담·수요와 처리 현황" }],
    },
    {
      title: "회의·업무",
      links: [
        { href: "/decisions", label: "회의·결정", description: "회의로 분류된 활동과 그 안건·결정문, 딸린 담당 업무" },
        { href: "/calendar", label: "일정 달력", description: "활동·세부 활동(업무) 일정을 달력으로 보기" },
      ],
    },
    {
      title: "자원·재무",
      links: [
        { href: "/resources", label: "공유 자원", description: "장비·자원 보유 현황과 대여·반납" },
        ...(isFinance
          ? [
              { href: "/contracts", label: "계약·청구", description: "계약·청구 등록과 승인" },
              { href: "/transactions", label: "입출금·배분", description: "입출금 거래와 청구 배분·대사" },
            ]
          : []),
      ],
    },
    {
      title: "결과물·성과",
      links: [
        { href: "/deliverables", label: "결과물·지식", description: "등록된 결과물과 재사용 사례" },
        { href: "/indicators", label: "지표·성과", description: "지표 정의와 기간별 측정값" },
      ],
    },
    {
      title: "사회적 자산",
      links: [
        {
          href: "/social-assets",
          label: "사회적 자산 현황",
          description: "자원활동·전문역량·공동자원·협력관계·지식콘텐츠·조합원 참여를 한 화면에서",
        },
      ],
    },
    {
      title: "내 정보",
      links: [
        { href: "/my/profile", label: "내 프로필", description: "연락처·알림 수신 동의·계정 삭제 신청" },
        { href: "/my/notifications", label: "내 알림", description: "보완 요청·배정 변경 등 받은 알림" },
        { href: "/my/audit-log", label: "내 변경 이력", description: "내 기여·활동 기록이 바뀐 이력" },
      ],
    },
    ...(isAdmin
      ? [
          {
            title: "운영 관리",
            links: [
              { href: "/admin", label: "관리자 설정", description: "초대·계정·역할·분류·공지·백업 등 관리 도구 모음" },
            ],
          },
        ]
      : []),
  ];
}
