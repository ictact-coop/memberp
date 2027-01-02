import { redirect } from "next/navigation";
import { getActiveSession } from "@/lib/auth/session";
import { BottomNav } from "@/components/BottomNav";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { TopBar } from "@/components/TopBar";

// 이 그룹 아래 모든 화면은 로그인(그리고 필요하다면 TOTP까지)을 마쳐야 볼 수 있다.
// 역할별 접근 제한(예: /admin은 SYSTEM_ADMIN만)은 아직 여기 없다 — 인증과 인가는
// 별개 작업이며, 이번 범위는 "로그인이 되어 있는가"까지다.
//
// 내비게이션은 두 벌을 같이 렌더링하고 globals.css의 미디어쿼리로 하나만
// 보여준다: 좁은 화면은 (루트 레이아웃의) AppHeader + 아래 BottomNav, 넓은
// 화면은 DesktopSidebar(왼쪽 고정) — 서버 컴포넌트는 뷰포트를 알 수 없어
// 흔히 쓰는 "둘 다 렌더링, CSS로 전환" 방식을 썼다. TopBar(로고+내 정보)는
// 그 둘과 별개로 화면 너비와 무관하게 항상 맨 위에 고정되고, globals.css가
// 이게 있을 때는 AppHeader를 대신 숨긴다.
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const active = await getActiveSession();

  if (!active) {
    redirect("/login");
  }
  if (active.session.pendingSecondFactor) {
    redirect(active.account.totpEnabledAt ? "/login/totp" : "/login/totp/setup");
  }

  return (
    <>
      <TopBar accountId={active.account.id} subjectId={active.account.subjectId} />
      <DesktopSidebar accountId={active.account.id} />
      {children}
      <BottomNav />
    </>
  );
}
