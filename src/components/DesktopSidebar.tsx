import { buildMenuGroups } from "@/lib/site-menu";
import { DesktopSidebarNav } from "./DesktopSidebarNav";

// 데스크톱(넓은 화면)에서는 AppHeader+BottomNav 대신 왼쪽에 고정된 사이드바
// 하나로 전체 메뉴를 보여준다. 브랜드 로고는 이제 TopBar(맨 위 고정 바)가
// 담당하므로 여기서는 내비게이션만 그린다. "내 정보" 그룹(내 프로필·내
// 알림·내 변경 이력)도 TopBar 오른쪽의 드롭다운으로 옮겨가 여기서는 뺀다 —
// 같은 3개 링크가 양쪽에 다 있으면 중복일 뿐이다(전체 메뉴(/menu)·모바일
// 바텀 내비게이션에는 그대로 남아 있다 — 거긴 TopBar 드롭다운이 없다).
// 좁은 화면(모바일)에서는 globals.css의 미디어쿼리가 이 컴포넌트 자체를
// 숨기고 BottomNav가 그대로 쓰인다 — 서버에서는 뷰포트를 알 수 없어
// "렌더링은 둘 다 하고 CSS로 하나만 보여주는" 방식을 쓴다(흔한 반응형 패턴).
export async function DesktopSidebar({ accountId }: { accountId: string }) {
  const groups = (await buildMenuGroups(accountId)).filter((group) => group.title !== "내 정보");

  return (
    <aside className="desktop-sidebar">
      <DesktopSidebarNav groups={groups} />
    </aside>
  );
}
