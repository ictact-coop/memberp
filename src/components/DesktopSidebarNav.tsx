"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MenuGroup } from "@/lib/site-menu";
import { getMenuIcon } from "@/lib/menu-icons";
import { pickActiveHref } from "@/lib/nav-active";

// DesktopSidebar(서버 컴포넌트, 역할별 메뉴 구성)가 넘겨준 그룹을 받아
// 현재 경로에 따라 활성 항목을 표시하는 클라이언트 부분만 분리했다 —
// usePathname은 클라이언트 훅이라, Prisma 조회가 필요한 서버 쪽과 같은
// 파일에 둘 수 없다(BottomNav가 이미 이 경계를 가지고 있는 것과 같은 이유).
export function DesktopSidebarNav({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname();
  const activeHref = pickActiveHref(
    pathname,
    groups.flatMap((group) => group.links.map((link) => link.href)),
  );

  return (
    <nav>
      {groups.map((group) => (
        <div key={group.title} style={{ marginBottom: 24 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.02em",
              color: "var(--color-text-faint)",
              textTransform: "uppercase",
              margin: "0 0 8px",
            }}
          >
            {group.title}
          </div>
          {group.links.map((link) => {
            const active = link.href === activeHref;
            const Icon = getMenuIcon(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  margin: "0 -10px 2px",
                  borderRadius: 8,
                  fontSize: 14,
                  textDecoration: "none",
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--color-primary)" : "#59675f",
                  background: active ? "var(--color-accent)" : "transparent",
                }}
              >
                <Icon size={17} />
                {link.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
