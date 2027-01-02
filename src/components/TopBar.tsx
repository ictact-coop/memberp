import Link from "next/link";
import { prisma } from "@/lib/prisma";

// 로그인 이후 모든 화면(모바일·데스크톱 공통) 맨 위에 고정되는 검은 바 —
// 왼쪽 로고(어디서든 홈으로), 오른쪽 "내 정보"(계정 이니셜 배지 + 프로필
// 진입점)만 담는다. 기존 AppHeader(로그인 전 화면에서 쓰는 밝은 로고 바)와
// DesktopSidebar 안에 있던 로고 블록은 이 바로 대체되어 globals.css가
// 둘 다 숨긴다(.app-header:has(~ .top-bar)).
export async function TopBar({
  accountId,
  subjectId,
}: {
  accountId: string;
  subjectId: string | null;
}) {
  const subject = subjectId
    ? await prisma.subject.findUnique({ where: { id: subjectId }, select: { name: true } })
    : null;
  const account = subject
    ? null
    : await prisma.account.findUnique({ where: { id: accountId }, select: { email: true } });
  const displayName = subject?.name ?? account?.email ?? "계정";
  const initial = displayName.trim().slice(0, 1) || "?";

  return (
    <header className="top-bar">
      <Link href="/" className="top-bar-brand">
        <span className="brand-mark">IT</span>
        <span className="top-bar-title">공동체IT 운영허브</span>
      </Link>
      <Link href="/my/profile" className="top-bar-profile">
        <span className="top-bar-avatar">{initial}</span>
        <span className="top-bar-profile-label">내 정보</span>
      </Link>
    </header>
  );
}
