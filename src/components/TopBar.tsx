import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildMenuGroups } from "@/lib/site-menu";
import { TopBarProfileMenu } from "./TopBarProfileMenu";

// 로그인 이후 모든 화면(모바일·데스크톱 공통) 맨 위에 고정되는 검은 바 —
// 왼쪽 로고(어디서든 홈으로), 오른쪽 "내 정보"(계정 이니셜 배지를 누르면
// 내 프로필·내 알림·내 변경 이력이 펼쳐지는 드롭다운)만 담는다. 기존
// AppHeader(로그인 전 화면에서 쓰는 밝은 로고 바)와 DesktopSidebar 안에
// 있던 로고 블록·"내 정보" 그룹은 이 바로 대체되어(로고는 globals.css가
// 숨기고, "내 정보" 그룹은 DesktopSidebar가 렌더링에서 아예 뺀다) 중복이
// 없다.
export async function TopBar({
  accountId,
  subjectId,
}: {
  accountId: string;
  subjectId: string | null;
}) {
  const [subject, groups] = await Promise.all([
    subjectId ? prisma.subject.findUnique({ where: { id: subjectId }, select: { name: true } }) : null,
    buildMenuGroups(accountId),
  ]);
  const account = subject
    ? null
    : await prisma.account.findUnique({ where: { id: accountId }, select: { email: true } });
  const displayName = subject?.name ?? account?.email ?? "계정";
  const initial = displayName.trim().slice(0, 1) || "?";
  const profileLinks = groups.find((group) => group.title === "내 정보")?.links ?? [];

  return (
    <header className="top-bar">
      <Link href="/" className="top-bar-brand">
        <span className="brand-mark">IT</span>
        <span className="top-bar-title">공동체IT 운영허브</span>
      </Link>
      <TopBarProfileMenu initial={initial} links={profileLinks} />
    </header>
  );
}
