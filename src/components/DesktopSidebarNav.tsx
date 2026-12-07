"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MenuGroup } from "@/lib/site-menu";

// DesktopSidebar(서버 컴포넌트, 역할별 메뉴 구성)가 넘겨준 그룹을 받아
// 현재 경로에 따라 활성 항목을 표시하는 클라이언트 부분만 분리했다 —
// usePathname은 클라이언트 훅이라, Prisma 조회가 필요한 서버 쪽과 같은
// 파일에 둘 수 없다(BottomNav가 이미 이 경계를 가지고 있는 것과 같은 이유).
export function DesktopSidebarNav({ groups }: { groups: MenuGroup[] }) {
  const pathname = usePathname();

  return (
    <nav>
      {groups.map((group) => (
        <div key={group.title} style={{ marginBottom: 18 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.02em",
              color: "rgba(255,255,255,0.5)",
              textTransform: "uppercase",
              margin: "0 0 6px",
            }}
          >
            {group.title}
          </div>
          {group.links.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                style={{
                  display: "block",
                  padding: "7px 10px",
                  margin: "0 -10px",
                  borderRadius: 8,
                  fontSize: 14,
                  textDecoration: "none",
                  fontWeight: active ? 700 : 500,
                  color: active ? "var(--color-accent)" : "rgba(255,255,255,0.85)",
                  background: active ? "rgba(255,255,255,0.08)" : "transparent",
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
