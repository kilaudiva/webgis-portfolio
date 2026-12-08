import type { DesktopIcon } from "@/lib/siteSettings";

export const ICON_DEFAULT: Record<DesktopIcon["style"], string> = {
  text: "#64748b",
  folder: "#38bdf8",
  app: "#2563eb",
  notes: "#f59e0b",
  badge: "#a855f7",
  album: "#ec4899",
  map: "#10b981",
  resume: "#dc2626",
};

export default function IconArt({ style, color, size }: { style: DesktopIcon["style"]; color?: string; size: number }) {
  const c = color || ICON_DEFAULT[style];
  const uid = `${style}-${c.replace(/[^a-zA-Z0-9]/g, "")}`;
  const common = { width: size, height: size, viewBox: "0 0 64 64", "aria-hidden": true } as const;

  switch (style) {
    case "text":
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`doc-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f1f5f9" />
            </linearGradient>
          </defs>
          <path d="M14 6h24l14 14v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={`url(#doc-${uid})`} stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M38 6v10a4 4 0 0 0 4 4h10" fill="#e2e8f0" />
          <rect x="17" y="13" width="14" height="5" rx="2.5" fill={c} />
          <path d="M18 28h28M18 35h28M18 42h22M18 49h16" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "folder":
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`fld-back-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c} />
              <stop offset="100%" stopColor={c} stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id={`fld-front-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <path d="M6 16a5 5 0 0 1 5-5h13l5 5h24a5 5 0 0 1 5 5v29a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5V16z" fill={`url(#fld-back-${uid})`} />
          <rect x="6" y="21" width="52" height="34" rx="5" fill={c} />
          <rect x="6" y="21" width="52" height="34" rx="5" fill={`url(#fld-front-${uid})`} />
          <path d="M8 22.5h48" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case "app":
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`app-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={c} />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <rect x="6" y="6" width="52" height="52" rx="13" fill={c} />
          <rect x="6" y="6" width="52" height="52" rx="13" fill={`url(#app-${uid})`} opacity="0.35" />
          <circle cx="32" cy="32" r="18" fill="#ffffff" fillOpacity="0.95" />
          <path d="M32 14v36M14 32h36" stroke={c} strokeWidth="1.5" strokeOpacity="0.25" />
          <polygon points="32,19 37,32 32,45 27,32" fill={c} />
          <polygon points="32,19 37,32 27,32" fill="#ef4444" />
          <circle cx="32" cy="32" r="2.2" fill="#ffffff" />
        </svg>
      );
    case "notes":
      return (
        <svg {...common}>
          <rect x="8" y="6" width="48" height="52" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M8 18a12 12 0 0 1 12-12h24a12 12 0 0 1 12 12v4H8v-4z" fill={c} />
          <path d="M16 30h32M16 38h32M16 46h22" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "badge":
      return (
        <svg {...common}>
          <rect x="6" y="6" width="52" height="52" rx="13" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          <path d="M24 37l-4 17 12-5 12 5-4-17" fill={c} opacity="0.8" />
          <circle cx="32" cy="26" r="13" fill={c} />
          <path d="M26.5 26.5l3.8 3.8 7.5-8" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "album":
      return (
        <svg {...common}>
          <rect x="6" y="6" width="52" height="52" rx="13" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
          <rect x="12" y="13" width="40" height="30" rx="4" fill={c} fillOpacity="0.16" />
          <circle cx="22" cy="22" r="4" fill="#f59e0b" />
          <path d="M12 41l11-11 8 8 6-6 15 11H12z" fill={c} />
          <path d="M18 50h28" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "resume":
      return (
        <svg {...common}>
          <defs>
            <linearGradient id={`cv-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
          </defs>
          <path d="M13 6h25l13 13v37a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill={`url(#cv-${uid})`} stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M38 6v9a4 4 0 0 0 4 4h9" fill="#e2e8f0" />
          <rect x="16" y="12" width="18" height="7" rx="3" fill={c} />
          <text x="25" y="17.5" textAnchor="middle" fill="#ffffff" fontSize="5.8" fontWeight="700" fontFamily="system-ui, sans-serif">
            CV
          </text>
          <circle cx="22" cy="28" r="4" fill={c} fillOpacity="0.22" stroke={c} strokeWidth="1.5" />
          <path d="M30 26h14M30 31h11M16 39h28M16 45h28M16 51h20" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="6" y="6" width="52" height="52" rx="13" fill={c} />
          <path d="M14 18l12-4 12 4 12-4v32l-12 4-12-4-12 4z" fill="#ffffff" fillOpacity="0.92" />
          <path d="M26 14v32M38 18v32" stroke={c} strokeWidth="2" />
        </svg>
      );
  }
}
