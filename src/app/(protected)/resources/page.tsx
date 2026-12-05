import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireActiveSession } from "@/lib/auth/session";
import { RESOURCE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import { RESOURCE_STATUS_BADGE_TONE, RESOURCE_STATUS_LABELS } from "@/lib/resource-labels";

export const dynamic = "force-dynamic";

// 자원 목록 — FR-21. 활동·상담·수요·결정과 같은 원칙: 조회는 로그인한 누구나,
// 등록·상태 변경은 RESOURCE_ROLES만 할 수 있다.
export default async function ResourcesPage() {
  const active = await requireActiveSession();
  const [resources, canManage] = await Promise.all([
    prisma.resource.findMany({
      include: { currentHolder: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    hasAnyRole(active.account.id, RESOURCE_ROLES),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>자원</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        공동 보유 장비·물품의 현재 상태와 대여 현황을 봅니다.
      </p>
      {canManage && (
        <p>
          <Link href="/resources/new" className="btn-link">
            새 자원 등록 →
          </Link>
        </p>
      )}

      {resources.length === 0 ? (
        <p className="card" style={{ color: "var(--color-text-muted)" }}>
          등록된 자원이 없습니다.
        </p>
      ) : (
        <ul className="card-list">
          {resources.map((resource) => (
            <li key={resource.id} className="card">
              <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{resource.displayId}</div>
              <div style={{ fontWeight: 600, margin: "2px 0" }}>
                <Link href={`/resources/${resource.id}`}>{resource.name}</Link>{" "}
                <span className={`badge ${RESOURCE_STATUS_BADGE_TONE[resource.status]}`}>
                  {RESOURCE_STATUS_LABELS[resource.status]}
                </span>
              </div>
              {resource.currentHolder && (
                <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>
                  대여자: {resource.currentHolder.name}
                  {resource.expectedReturnDate &&
                    ` · 반납 예정일: ${resource.expectedReturnDate.toISOString().slice(0, 10)}`}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
