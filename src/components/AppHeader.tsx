import Link from "next/link";

// 공동체IT 운영허브 디자인 컨셉의 로고 배지(라임 사각형 "IT" + 워드마크)를
// 모바일 상단바 형태로 옮긴 것. 로고 영역을 홈("/")으로 가는 링크로 감싼다 —
// 화면이 많아지면서(R1→R4) "어디서든 누르면 처음으로 돌아간다"는 가장 흔한
// 웹 관례조차 없었던 걸 메운 것이다. 로그인하지 않은 상태에서 "/"에 가면
// (protected) 레이아웃이 그대로 /login으로 돌려보내므로 별도 분기가 필요
// 없다. className="app-header"는 globals.css가 데스크톱 폭에서 숨기는 데
// 쓴다(DesktopSidebar가 대신 로고를 보여주는 화면에서만 — 로그인 흐름
// 화면은 사이드바가 없어 그대로 보인다).
export function AppHeader() {
  return (
    <header
      className="app-header"
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 0 16px",
      }}
    >
      <Link
        href="/"
        style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}
      >
        <span className="brand-mark">IT</span>
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>공동체IT</div>
          <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>운영허브</div>
        </div>
      </Link>
    </header>
  );
}
