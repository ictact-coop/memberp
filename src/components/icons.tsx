// 메뉴 라벨 옆에 붙는 작은 선 굵기 아이콘 모음. 아이콘 라이브러리를 새로
// 설치하는 대신(의존성 하나 늘리는 것 대비 20종 안팎이면 직접 그리는 편이
// 가볍다) 와이어프레임과 같은 단순 획 스타일(20×20, stroke=currentColor)로
// 직접 그렸다 — 부모 요소의 text color를 그대로 물려받아 활성/비활성
// 내비게이션 색이 아이콘에도 자동으로 반영된다.
type IconProps = { size?: number };

const BASE = {
  viewBox: "0 0 20 20",
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function svgProps(size: number) {
  return { ...BASE, width: size, height: size };
}

export function IconHome({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M3 9.5 10 3l7 6.5" />
      <path d="M5 8.5V17h10V8.5" />
      <path d="M8 17v-5h4v5" />
    </svg>
  );
}

export function IconGrid({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <rect x="3" y="3" width="6" height="6" rx="1.2" />
      <rect x="11" y="3" width="6" height="6" rx="1.2" />
      <rect x="3" y="11" width="6" height="6" rx="1.2" />
      <rect x="11" y="11" width="6" height="6" rx="1.2" />
    </svg>
  );
}

export function IconUser({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="10" cy="6.5" r="3.2" />
      <path d="M3.5 17c0-3.4 2.9-6 6.5-6s6.5 2.6 6.5 6" />
    </svg>
  );
}

export function IconUsers({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="7.2" cy="6.5" r="2.8" />
      <path d="M2 17c0-2.9 2.3-5 5.2-5s5.2 2.1 5.2 5" />
      <circle cx="14" cy="7.2" r="2.2" />
      <path d="M12.6 12.4c2.4.3 4.4 2 4.4 4.6" />
    </svg>
  );
}

export function IconClipboard({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <rect x="5" y="4" width="10" height="13" rx="1.5" />
      <path d="M7.5 4V3.2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V4" />
      <path d="M7.5 9h5M7.5 12h5M7.5 15h3" />
    </svg>
  );
}

export function IconPencil({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M12.5 3.5 16.5 7.5 6.8 17.2 2.8 17.7l.5-4z" />
      <path d="M11 5l4 4" />
    </svg>
  );
}

export function IconFileText({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M6 2.5h6l3.5 3.5V16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" />
      <path d="M12 2.5V6h3.5" />
      <path d="M7 10h6M7 13h6M7 7h3" />
    </svg>
  );
}

export function IconCheckCircle({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="10" cy="10" r="7.2" />
      <path d="M6.8 10.2l2.1 2.1 4.3-4.6" />
    </svg>
  );
}

export function IconHelpCircle({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <circle cx="10" cy="10" r="7.2" />
      <path d="M7.8 8a2.2 2.2 0 1 1 3.3 1.9c-.8.5-1.1 1-1.1 1.9" />
      <circle cx="10" cy="14.3" r="0.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconGavel({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M11.5 3.5l4 4-2 2-4-4z" />
      <path d="M9.8 6.8l-6 6" />
      <path d="M2.5 17h7" />
      <path d="M12.7 9.7l3 3" />
    </svg>
  );
}

export function IconCalendar({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <rect x="3" y="4.5" width="14" height="12" rx="1.5" />
      <path d="M3 8.5h14" />
      <path d="M7 2.8v3M13 2.8v3" />
    </svg>
  );
}

export function IconBox({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M10 2.8l7 3.4v7.6l-7 3.4-7-3.4V6.2z" />
      <path d="M3 6.2 10 9.6l7-3.4" />
      <path d="M10 9.6V17.2" />
    </svg>
  );
}

export function IconBanknote({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <rect x="2.5" y="5.5" width="15" height="9" rx="1.5" />
      <circle cx="10" cy="10" r="2.2" />
      <path d="M5 8v4M15 8v4" />
    </svg>
  );
}

export function IconFolder({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M2.5 5.5a1 1 0 0 1 1-1h4l1.6 2H16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function IconBarChart({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M3 17V3" />
      <path d="M3 17h14" />
      <rect x="5.5" y="11" width="2.4" height="5" />
      <rect x="9.3" y="7.5" width="2.4" height="8.5" />
      <rect x="13.1" y="4.5" width="2.4" height="11.5" />
    </svg>
  );
}

export function IconHeart({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M10 17s-6.5-4-6.5-9.1A3.9 3.9 0 0 1 10 5.4 3.9 3.9 0 0 1 16.5 7.9C16.5 13 10 17 10 17Z" />
    </svg>
  );
}

export function IconBell({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M5 14V9a5 5 0 0 1 10 0v5l1.5 2h-13z" />
      <path d="M8.3 17.5a1.8 1.8 0 0 0 3.4 0" />
    </svg>
  );
}

export function IconHistory({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M3.5 10a6.5 6.5 0 1 0 2-4.7" />
      <path d="M2.8 3.5v3.2H6" />
      <path d="M10 6.8V10l2.4 1.4" />
    </svg>
  );
}

export function IconShield({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M10 2.8 16 5v5c0 4.2-2.7 6.8-6 8-3.3-1.2-6-3.8-6-8V5z" />
      <path d="M7.3 9.6l1.9 1.9 3.5-3.7" />
    </svg>
  );
}

export function IconMegaphone({ size = 18 }: IconProps) {
  return (
    <svg {...svgProps(size)}>
      <path d="M3 8.5v3l9 3.3V5.2z" />
      <path d="M12 6v8" />
      <path d="M5.5 11.8 6.6 15a1.3 1.3 0 0 0 2.4-.6l-.3-2.2" />
      <path d="M15 8.2a2.6 2.6 0 0 1 0 3.6" />
    </svg>
  );
}
