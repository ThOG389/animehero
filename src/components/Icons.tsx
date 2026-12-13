import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = ({ size = 20, ...props }: IconProps) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...props,
});

export const ArrowRight = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 12h15" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

export const ArrowLeft = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 12H5" />
    <path d="m11 18-6-6 6-6" />
  </svg>
);

export const Play = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" stroke="none" />
  </svg>
);

export const Swords = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M14.5 3H21v6.5L9.5 21 3 14.5 14.5 3Z" />
    <path d="m12 6.5 5.5 5.5" />
    <path d="m3.5 3.5 4 4" />
    <path d="M2.5 7.5 7.5 2.5" />
  </svg>
);

export const Bolt = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8Z" />
  </svg>
);

export const Shield = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 2.5 20 6v6c0 4.6-3.4 8.2-8 9.5-4.6-1.3-8-4.9-8-9.5V6l8-3.5Z" />
    <path d="m8.5 12 2.4 2.4 4.6-4.8" />
  </svg>
);

export const Keyboard = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M7 16h10" />
  </svg>
);

export const Pause = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
    <rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" />
  </svg>
);

export const Volume = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M11 5 6.5 8.5H3v7h3.5L11 19V5Z" />
    <path d="M15 9a4.2 4.2 0 0 1 0 6" />
    <path d="M18 6.5a8 8 0 0 1 0 11" />
  </svg>
);

export const VolumeOff = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M11 5 6.5 8.5H3v7h3.5L11 19V5Z" />
    <path d="m16 9 5 6M21 9l-5 6" />
  </svg>
);

export const Close = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m5 5 14 14M19 5 5 19" />
  </svg>
);

export const ChevronLeft = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m14.5 5-7 7 7 7" />
  </svg>
);

export const ChevronRight = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m9.5 5 7 7-7 7" />
  </svg>
);

export const Trophy = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
    <path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3" />
    <path d="M12 13v4M8.5 21h7M10 21v-2.5h4V21" />
  </svg>
);

export const Sparkles = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
    <path d="M18.5 15.5 19.5 18l2.5 1-2.5 1-1 2-1-2-2.5-1 2.5-1 1-2.5Z" />
  </svg>
);

export const Flame = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 2c1.5 4.5 5.5 5.5 5.5 10a5.5 5.5 0 0 1-11 0c0-2.4 1.3-3.7 2.6-5.2C10.6 5 12 2 12 2Z" />
    <path d="M12 12c.8 2 2.5 2.6 2.5 4.4a2.5 2.5 0 0 1-5 0c0-1.3.8-2 1.5-2.8.6-.7 1-1.1 1-1.6Z" />
  </svg>
);

export const Rotate = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </svg>
);

export const Home = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m3 10 9-7 9 7" />
    <path d="M5.5 8.7V21h13V8.7" />
    <path d="M10 21v-6h4v6" />
  </svg>
);

export const Users = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20v-1.4A5.6 5.6 0 0 1 8.6 13h.8a5.6 5.6 0 0 1 5.6 5.6V20" />
    <path d="M16 4.8a3.2 3.2 0 0 1 0 6.4M17.5 13.4A5.6 5.6 0 0 1 21 18.6V20" />
  </svg>
);

export const Menu = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

export const Check = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="m4 12.5 5 5L20 6.5" />
  </svg>
);

export const Target = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);
