import Link from "next/link";
import { requireRole } from "@/lib/auth/roles";

const TOOLS = [
  { href: "/admin/invitations", label: "초대 관리", description: "이메일로 초대 발급·재발송·취소" },
  { href: "/admin/subjects", label: "사람 관리", description: "사람 목록·미리 등록·동명이인 병합" },
  { href: "/admin/accounts", label: "계정 상태 관리", description: "계정 정지·재활성화·탈퇴 처리" },
  { href: "/admin/roles", label: "역할 관리", description: "역할 부여·종료" },
  { href: "/admin/org-units", label: "기구 관리", description: "기구(Subject) 등록·목록" },
  { href: "/admin/classifications", label: "분류 관리", description: "지역·전문영역 분류표 등록·사용 중지" },
  { href: "/admin/audit-log", label: "상태 이력 조회", description: "활동·상담 상태 변경 기록" },
  { href: "/admin/notices", label: "공지사항 발송", description: "전체·역할별로 앱 내 알림 보내기" },
  {
    href: "/admin/participation-points",
    label: "열람 참여 현황",
    description: "공유글 열람 참여를 단위별 익명 집계로 봅니다(5명 미만 비공개)",
  },
  { href: "/admin/backup", label: "데이터 백업", description: "업무 데이터 전체를 JSON으로 내보내기" },
] as const;

// 관리자 설정 — 역할, 코드, 정책, 감사기록, 백업 상태.
// v1.0 §3 역할표: 초대·계정 정리는 사무국, 감사기록·백업은 시스템 관리자 몫이라
// 둘 다 허용한다. 그 외 역할(조합원, 활동 책임자 등)은 /forbidden으로 보낸다.
export default async function AdminPage() {
  await requireRole(["SECRETARIAT", "SYSTEM_ADMIN"]);

  return (
    <section>
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>관리자 설정</h1>
      <p style={{ color: "var(--color-text-muted)", fontSize: 13, marginTop: 0 }}>
        조합 운영에 필요한 관리 도구 모음입니다.
      </p>
      <ul className="card-list">
        {TOOLS.map((tool) => (
          <li key={tool.href} className="card">
            <Link href={tool.href} style={{ textDecoration: "none" }}>
              <strong>{tool.label}</strong>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 2 }}>
                {tool.description}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
