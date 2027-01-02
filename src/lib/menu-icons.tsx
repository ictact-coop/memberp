import type { ComponentType } from "react";
import {
  IconHome,
  IconGrid,
  IconUser,
  IconUsers,
  IconClipboard,
  IconPencil,
  IconFileText,
  IconCheckCircle,
  IconHelpCircle,
  IconGavel,
  IconCalendar,
  IconBox,
  IconBanknote,
  IconFolder,
  IconBarChart,
  IconHeart,
  IconBell,
  IconHistory,
  IconShield,
  IconMegaphone,
} from "@/components/icons";

export type MenuIcon = ComponentType<{ size?: number }>;

// site-menu.ts(buildMenuGroups)·BottomNav가 쓰는 고정 경로(href) 그대로
// 매칭한다 — 접두 매칭이 필요 없을 만큼 두 쪽 다 정적인 경로 목록이다.
// 새 메뉴 항목을 추가했는데 여기 등록을 잊어도 fallback(IconFileText)으로
// 자연스럽게 대체되어 화면이 깨지지는 않는다.
const MENU_ICONS: Record<string, MenuIcon> = {
  "/": IconHome,
  "/posts": IconMegaphone,
  "/org-units": IconUsers,
  "/activities": IconClipboard,
  "/my/participation": IconUser,
  "/my/contributions/new": IconPencil,
  "/my/contributions": IconFileText,
  "/review": IconCheckCircle,
  "/needs": IconHelpCircle,
  "/decisions": IconGavel,
  "/calendar": IconCalendar,
  "/resources": IconBox,
  "/contracts": IconFileText,
  "/transactions": IconBanknote,
  "/deliverables": IconFolder,
  "/indicators": IconBarChart,
  "/social-assets": IconHeart,
  "/my/profile": IconUser,
  "/my/notifications": IconBell,
  "/my/audit-log": IconHistory,
  "/admin": IconShield,
  "/menu": IconGrid,
};

export function getMenuIcon(href: string): MenuIcon {
  return MENU_ICONS[href] ?? IconFileText;
}
