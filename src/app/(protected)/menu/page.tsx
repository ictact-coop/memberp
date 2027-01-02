import Link from "next/link";
import { requireActiveSession } from "@/lib/auth/session";
import { buildMenuGroups } from "@/lib/site-menu";
import { getMenuIcon } from "@/lib/menu-icons";

export const dynamic = "force-dynamic";

// 전체 메뉴 — 지금까지 구현한 모든 화면(R1~R4)을 한 곳에 모은 사이트 지도.
// 바텀 내비게이션은 v0.2 §2.1이 정한 5개 자리(홈/참여할 일/기록하기/우리
// 조합/내 정보)뿐이라, R2~R4에서 늘어난 화면(결과물·지표·자원·계약·회의·
// 결정·사회적 자산 현황 등)은 역할별 홈 카드에 우연히 걸리지 않으면 찾아갈
// 길이 없었다 — 이 화면이 그 빈 자리를 메운다. 넓은 화면에서는 같은
// 그룹(buildMenuGroups, site-menu.ts)을 DesktopSidebar가 왼쪽에 상시
// 보여주므로 이 화면 자체는 모바일(바텀 내비게이션의 "메뉴" 탭)에서 주로
// 쓰인다.
export default async function MenuPage() {
  const active = await requireActiveSession();
  const groups = await buildMenuGroups(active.account.id);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>전체 메뉴</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        공동체IT 운영허브에서 할 수 있는 일을 한 곳에 모았습니다.
      </p>

      {groups.map((group) => (
        <div key={group.title} style={{ marginTop: 26 }}>
          <h2 style={{ fontSize: 15, marginBottom: 10 }}>{group.title}</h2>
          <ul className="card-list" style={{ gap: 10 }}>
            {group.links.map((link) => {
              const Icon = getMenuIcon(link.href);
              return (
                <li key={link.href} className="card">
                  <Link
                    href={link.href}
                    style={{ textDecoration: "none", display: "flex", gap: 12, alignItems: "flex-start" }}
                  >
                    <span
                      style={{
                        flexShrink: 0,
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: "var(--color-accent)",
                        color: "var(--color-primary)",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <Icon size={18} />
                    </span>
                    <span>
                      <strong>{link.label}</strong>
                      <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 3 }}>
                        {link.description}
                      </div>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
