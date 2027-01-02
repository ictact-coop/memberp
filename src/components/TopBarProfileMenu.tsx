"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MenuLink } from "@/lib/site-menu";

// TopBar 오른쪽의 "내 정보" — 예전엔 데스크톱 사이드바에 "내 정보" 그룹
// (내 프로필·내 알림·내 변경 이력)이 따로 있었는데, 같은 기능이 위쪽에도
// 생기면서 한쪽은 군더더기가 됐다. 이 드롭다운이 그 3개 링크를 담아
// 사이드바 쪽은 없앨 수 있게 한다.
export function TopBarProfileMenu({ initial, links }: { initial: string; links: MenuLink[] }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [open]);

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      <button
        type="button"
        className="top-bar-profile"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span className="top-bar-avatar">{initial}</span>
        <span className="top-bar-profile-label">내 정보</span>
      </button>
      {open && (
        <div className="top-bar-profile-menu">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
