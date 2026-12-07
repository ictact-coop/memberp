import Link from "next/link";
import { requireActiveSession } from "@/lib/auth/session";
import { FINANCE_ROLES, canAccessReviewInbox, hasAnyRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

type MenuLink = { href: string; label: string; description: string };
type MenuGroup = { title: string; links: MenuLink[] };

// 전체 메뉴 — 지금까지 구현한 모든 화면(R1~R4)을 한 곳에 모은 사이트 지도.
// 바텀 내비게이션은 v0.2 §2.1이 정한 5개 자리(홈/참여할 일/기록하기/우리
// 조합/내 정보)뿐이라, R2~R4에서 늘어난 화면(결과물·지표·자원·계약·회의·
// 결정·사회적 자산 현황 등)은 역할별 홈 카드에 우연히 걸리지 않으면 찾아갈
// 길이 없었다 — 이 화면이 그 빈 자리를 메운다. 조회 자체가 막힌 화면
// (계약·청구/입출금은 FINANCE_ROLES, 관리자 설정은 SECRETARIAT/SYSTEM_ADMIN,
// 담당자 확인함은 canAccessReviewInbox)은 접근 자격이 없으면 목록에서 통째로
// 뺀다 — 눌러도 /forbidden으로 막히는 링크를 보여주는 것보다 안 보이는 쪽이
// 맞다(기존 활동 상세의 "목록은 담당자에게만 보인다" 판단과 같은 원칙).
export default async function MenuPage() {
  const active = await requireActiveSession();

  const [canReview, isAdmin, isFinance] = await Promise.all([
    canAccessReviewInbox(active.account.id),
    hasAnyRole(active.account.id, ["SECRETARIAT", "SYSTEM_ADMIN"]),
    hasAnyRole(active.account.id, FINANCE_ROLES),
  ]);

  const groups: MenuGroup[] = [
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
      links: [
        { href: "/needs", label: "상담·수요", description: "접수된 상담·수요와 처리 현황" },
      ],
    },
    {
      title: "회의·업무",
      links: [
        { href: "/decisions", label: "회의·결정", description: "안건·결정문과 그에 딸린 담당 업무" },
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
        { href: "/my/profile", label: "내 프로필", description: "연락처·알림 수신 동의·탈퇴 신청" },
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

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>전체 메뉴</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        공동체IT 운영허브에서 할 수 있는 일을 한 곳에 모았습니다.
      </p>

      {groups.map((group) => (
        <div key={group.title} style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 15, marginBottom: 8 }}>{group.title}</h2>
          <ul className="card-list">
            {group.links.map((link) => (
              <li key={link.href} className="card">
                <Link href={link.href} style={{ textDecoration: "none" }}>
                  <strong>{link.label}</strong>
                  <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 2 }}>
                    {link.description}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
