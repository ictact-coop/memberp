"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getMenuIcon } from "@/lib/menu-icons";
import { pickActiveHref } from "@/lib/nav-active";

// v0.2 §2.1 모바일 기본 메뉴(홈/참여할 일/기록하기/우리 조합/내 정보) 그대로
// 두고, "메뉴"(전체 사이트 지도, /menu)를 더했다 — R1 때는 이 5개가 전부
//였지만 R2~R4를 거치며 결과물·지표·자원·계약·회의·결정·사회적 자산 현황
// 등이 늘어, 이 바에 없는 화면은 역할별 홈 카드나 직접 URL 없이는 찾아갈
// 길이 없었다. "메뉴"는 그 전부를 한 곳에 모아 보여주는 입구다. 넓은 화면
// (데스크톱)에서는 globals.css가 이 바 자체를 숨기고 DesktopSidebar(같은
// 전체 메뉴를 왼쪽에 상시 펼쳐 보여줌)로 대신한다 — className="bottom-nav"
// 가 그 전환에 쓰인다.
const NAV_ITEMS = [
  { href: "/", label: "홈" },
  { href: "/activities", label: "참여할 일" },
  { href: "/my/contributions/new", label: "기록하기" },
  { href: "/needs", label: "우리 조합" },
  { href: "/menu", label: "메뉴" },
  { href: "/my/profile", label: "내 정보" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const activeHref = pickActiveHref(
    pathname,
    NAV_ITEMS.map((item) => item.href),
  );

  return (
    <nav
      className="bottom-nav"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        background: "#fbfcfa",
        borderTop: "1px solid var(--color-border)",
        boxShadow: "0 -4px 16px rgba(32,53,42,0.06)",
      }}
    >
      {/* main의 max-width(720px)에 맞춰 중앙 정렬한다 — 넓은 화면에서 바가
          가운데 콘텐츠와 분리된 채 화면 끝까지 늘어나 눈에 덜 띄는 문제를
          줄인다. */}
      <div style={{ display: "flex", maxWidth: 720, margin: "0 auto", padding: "8px 4px" }}>
        {NAV_ITEMS.map((item) => {
          const active = item.href === activeHref;
          const Icon = getMenuIcon(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                textAlign: "center",
                padding: "7px 2px",
                margin: "0 2px",
                borderRadius: 10,
                fontSize: 11,
                textDecoration: "none",
                fontWeight: active ? 700 : 500,
                color: active ? "var(--color-primary)" : "#59675f",
                background: active ? "var(--color-accent)" : "transparent",
              }}
            >
              <Icon size={19} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
