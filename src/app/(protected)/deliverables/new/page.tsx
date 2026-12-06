import { prisma } from "@/lib/prisma";
import { DELIVERABLE_ROLES, requireRole } from "@/lib/auth/roles";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "제목·유형·작성자·버전을 모두 입력하세요.",
  invalid_type: "선택한 결과물 유형을 확인할 수 없습니다.",
  invalid_author: "선택한 작성자를 확인할 수 없습니다.",
  invalid_activity: "선택한 관련 활동을 확인할 수 없습니다.",
  invalid_previous_version: "선택한 이전 버전을 확인할 수 없습니다.",
};

// 새 결과물 등록 — FR-17.
export default async function NewDeliverablePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole(DELIVERABLE_ROLES);
  const { error } = await searchParams;

  const [types, authors, activities, deliverables] = await Promise.all([
    prisma.classification.findMany({
      where: { domain: "DELIVERABLE_TYPE", active: true },
      orderBy: { label: "asc" },
    }),
    prisma.subject.findMany({
      where: { archivedAt: null },
      orderBy: { name: "asc" },
      take: 300,
      select: { id: true, displayId: true, name: true },
    }),
    prisma.activity.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, displayId: true, title: true },
    }),
    prisma.deliverable.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, displayId: true, title: true, version: true },
    }),
  ]);

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>새 결과물 등록</h1>
      {error && ERROR_MESSAGES[error] && (
        <p style={{ color: "var(--color-danger)" }}>{ERROR_MESSAGES[error]}</p>
      )}

      <form method="POST" action="/api/deliverables/create" className="card">
        <label htmlFor="title" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          제목
        </label>
        <input
          id="title"
          name="title"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="typeClassificationId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          유형
        </label>
        <select
          id="typeClassificationId"
          name="typeClassificationId"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택하세요</option>
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.label}
            </option>
          ))}
        </select>
        {types.length === 0 && (
          <p style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
            등록된 결과물 유형이 없습니다. "분류 관리"에서 "결과물 유형"을 먼저 등록하세요.
          </p>
        )}

        <label htmlFor="authorSubjectId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          작성자
        </label>
        <select
          id="authorSubjectId"
          name="authorSubjectId"
          required
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">선택하세요</option>
          {authors.map((author) => (
            <option key={author.id} value={author.id}>
              {author.displayId} · {author.name}
            </option>
          ))}
        </select>

        <label htmlFor="version" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          버전
        </label>
        <input
          id="version"
          name="version"
          required
          placeholder="예: v1, 1.0, 2026-01"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="previousVersionId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          이전 버전(선택)
        </label>
        <select
          id="previousVersionId"
          name="previousVersionId"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">새 결과물(이전 버전 없음)</option>
          {deliverables.map((d) => (
            <option key={d.id} value={d.id}>
              {d.displayId} · {d.title} (v{d.version})
            </option>
          ))}
        </select>

        <label htmlFor="activityId" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          관련 활동(선택)
        </label>
        <select
          id="activityId"
          name="activityId"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        >
          <option value="">특정 활동 없음</option>
          {activities.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.displayId} · {activity.title}
            </option>
          ))}
        </select>

        <label htmlFor="description" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          설명(선택)
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />

        <label htmlFor="licenseNote" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          사용권(선택)
        </label>
        <input
          id="licenseNote"
          name="licenseNote"
          placeholder="예: CC BY-NC, 내부 전용"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 16 }}
        />

        <button type="submit" style={{ padding: "10px 16px", fontSize: 16 }} disabled={types.length === 0}>
          등록
        </button>
      </form>
    </section>
  );
}
