import Link from "next/link";
import { buildMenuGroups } from "@/lib/site-menu";
import { DesktopSidebarNav } from "./DesktopSidebarNav";

// 데스크톱(넓은 화면)에서는 AppHeader+BottomNav 대신 왼쪽에 고정된 사이드바
// 하나로 "브랜드 로고(홈 링크) + 전체 메뉴"를 한 번에 보여준다. 좁은 화면
// (모바일)에서는 globals.css의 미디어쿼리가 이 컴포넌트 자체를 숨기고
// AppHeader·BottomNav가 그대로 쓰인다 — 서버에서는 뷰포트를 알 수 없어
// "렌더링은 둘 다 하고 CSS로 하나만 보여주는" 방식을 쓴다(흔한 반응형 패턴).
// "공동체IT 운영허브" 디자인 컨셉이 원래 데스크톱 사이드바 기반 목업이었다는
// 점(화면 디자인 시스템 절 참고)을 이번에 실제로 들여온 것이다.
export async function DesktopSidebar({ accountId }: { accountId: string }) {
  const groups = await buildMenuGroups(accountId);

  return (
    <aside className="desktop-sidebar">
      <Link
        href="/"
        style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", marginBottom: 24 }}
      >
        <span className="brand-mark">IT</span>
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text)" }}>공동체IT</div>
          <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>운영허브</div>
        </div>
      </Link>
      <DesktopSidebarNav groups={groups} />
    </aside>
  );
}
