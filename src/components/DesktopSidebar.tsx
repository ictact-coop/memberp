import { buildMenuGroups } from "@/lib/site-menu";
import { DesktopSidebarNav } from "./DesktopSidebarNav";

// 데스크톱(넓은 화면)에서는 AppHeader+BottomNav 대신 왼쪽에 고정된 사이드바
// 하나로 전체 메뉴를 보여준다. 브랜드 로고는 이제 TopBar(맨 위 고정 바)가
// 담당하므로 여기서는 내비게이션만 그린다. 좁은 화면(모바일)에서는
// globals.css의 미디어쿼리가 이 컴포넌트 자체를 숨기고 BottomNav가 그대로
// 쓰인다 — 서버에서는 뷰포트를 알 수 없어 "렌더링은 둘 다 하고 CSS로
// 하나만 보여주는" 방식을 쓴다(흔한 반응형 패턴).
export async function DesktopSidebar({ accountId }: { accountId: string }) {
  const groups = await buildMenuGroups(accountId);

  return (
    <aside className="desktop-sidebar">
      <DesktopSidebarNav groups={groups} />
    </aside>
  );
}
