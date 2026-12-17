"use client";

import { buttonVars } from "@/lib/siteSettings";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import SectionView from "./SectionView";
import { albumLook } from "@/lib/albumLook";
import IconArt from "./DeskIcon";
import {
  applyIconHeading,
  fontStack,
  resolveSection,
  type DesktopIcon,
  type SiteSettings,
  type StickyNote,
} from "@/lib/siteSettings";
import type { Project } from "@/lib/types";

/** Sections of one popup, with the icon's own heading / description settings */
function WindowContent({
  icon,
  sections,
  projects,
  clearBg,
}: {
  icon: DesktopIcon;
  sections: SiteSettings["sections"];
  projects: Project[];
  clearBg: boolean;
}) {
  const shown = icon.sectionIds.flatMap((sid) => {
    const s = sections.find((x) => x.id === sid);
    return s ? [resolveSection(s, sections)] : [];
  });
  // Profile cards (and empty windows) have no heading of their own, so custom text is drawn above them
  const needsIntro = !shown[0] || shown[0].type === "profile";
  const heading = needsIntro && !icon.hideHeading ? icon.headingText : undefined;
  const description = needsIntro && !icon.hideDescription ? icon.descriptionText : undefined;

  return (
    <>
      {(heading || description) && (
        <div className="px-4 pt-6">
          {heading && <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{heading}</h2>}
          {description && (
            <div className="md mt-3 opacity-90">
              <ReactMarkdown>{description}</ReactMarkdown>
            </div>
          )}
        </div>
      )}
      {shown.map((s, i) => (
        <SectionView key={s.id} section={applyIconHeading(s, icon, i === 0)} projects={projects} look={albumLook(sections)} clearBg={clearBg} embedded />
      ))}
    </>
  );
}

type Win = { id: string; x: number; y: number; z: number; max: boolean; min: boolean };

// Larger, more generous macOS proportions
const SIZE_PX = { sm: 540, md: 780, lg: 1040, full: 1200 } as const;
const ICON_PX = { sm: 60, md: 78, lg: 94 } as const;
const ICON_PX_MOBILE = { sm: 46, md: 54, lg: 64 } as const;
const CELL_W = { sm: 104, md: 124, lg: 144 } as const;
const CELL_W_MOBILE = { sm: 82, md: 92, lg: 104 } as const;
const MENU_H = 34;

const encodeUrl = (u: string) =>
  u.replace(/[\s"'()\\]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));

type Wall = NonNullable<SiteSettings["desktop"]>["wallpaper"];

function wallpaperStyle(w: Wall): CSSProperties {
  if (w.type === "image" && w.image && /^https?:\/\//.test(w.image)) {
    const o = Math.min(0.85, Math.max(0, w.overlay ?? 0));
    return {
      backgroundColor: w.color,
      backgroundImage: `linear-gradient(rgba(0,0,0,${o}),rgba(0,0,0,${o})),url("${encodeUrl(w.image)}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (w.type === "gradient") return { backgroundImage: `linear-gradient(135deg, ${w.color}, ${w.color2})` };
  return { backgroundColor: w.color };
}

function patternStyle(w: Wall): CSSProperties | null {
  const base: CSSProperties = { color: w.patternColor, opacity: 0.22 };
  if (w.pattern === "dots")
    return { ...base, backgroundImage: "radial-gradient(currentColor 1.2px, transparent 1.2px)", backgroundSize: "24px 24px" };
  if (w.pattern === "grid")
    return {
      ...base,
      backgroundImage: "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
      backgroundSize: "32px 32px",
    };
  if (w.pattern === "lines")
    return { ...base, backgroundImage: "repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 14px)" };
  return null;
}

function popupBodyStyle(icon: DesktopIcon, ws: NonNullable<SiteSettings["desktop"]>["windowStyle"]): CSSProperties {
  const bg = icon.windowBg || ws.bodyBg || "#ffffff";
  const bg2 = icon.windowBgColor2 || ws.bodyBg2;
  const img = icon.windowBgImage || ws.bodyImage;
  const overlay = icon.windowBgOverlay ?? ws.bodyOverlay ?? 0.25;

  const style: CSSProperties = {
    backgroundColor: bg,
    color: icon.windowTextColor,
    fontFamily: fontStack(icon.windowFont),
  };

  if (img && /^https?:\/\//.test(img)) {
    const o = Math.min(0.85, Math.max(0, overlay));
    style.backgroundImage = `linear-gradient(rgba(255,255,255,${o}),rgba(255,255,255,${o})),url("${encodeUrl(img)}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
  } else if (bg2) {
    style.backgroundImage = `linear-gradient(145deg, ${bg}, ${bg2})`;
  }
  return style;
}

/** True when a popup background was chosen, for this icon or as the default for all popups */
function hasOwnBackground(icon: DesktopIcon, ws: NonNullable<SiteSettings["desktop"]>["windowStyle"]) {
  return !!(
    icon.windowBg ||
    icon.windowBgColor2 ||
    icon.windowBgImage ||
    ws.bodyBg2 ||
    ws.bodyImage ||
    (ws.bodyBg && ws.bodyBg.toLowerCase() !== "#ffffff")
  );
}

const NOTE_COLORS = [
  { name: "Butter", bg: "#fef08a", text: "#422006" },
  { name: "Mint", bg: "#bbf7d0", text: "#052e16" },
  { name: "Sky", bg: "#bae6fd", text: "#0c4a6e" },
  { name: "Blossom", bg: "#fbcfe8", text: "#500724" },
  { name: "Lavender", bg: "#e9d5ff", text: "#3b0764" },
  { name: "Cream", bg: "#fffbeb", text: "#292524" },
];

export default function Desktop({
  settings,
  projects,
  editable,
  onMoveIcon,
  onChangeNotes,
}: {
  settings: SiteSettings;
  projects: Project[];
  editable?: boolean;
  onMoveIcon?: (id: string, x: number, y: number) => void;
  onChangeNotes?: (notes: StickyNote[]) => void;
}) {
  const d = settings.desktop!;
  const sections = settings.sections;
  const icons = d.icons;

  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 1280, h: 760, measured: false });
  const [wins, setWins] = useState<Win[]>([]);
  const [clock, setClock] = useState("");
  const [appleOpen, setAppleOpen] = useState(false);

  const [iconPos, setIconPos] = useState<Record<string, { x: number; y: number }>>({});
  const [notes, setNotes] = useState<StickyNote[]>(d.stickyNotes ?? []);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const z = useRef(20);
  const winDrag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const iconDrag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const noteDrag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const opened = useRef(false);

  const mobile = box.w < 680;
  const topOffset = d.menuBar.show ? MENU_H : 0;
  const canMoveIcons = editable || d.allowVisitorIconDrag !== false;
  const canEditNotes = editable || d.allowVisitorNoteEdit !== false;

  // Resolve social links for menu bar (from menuBar fields, falling back to primary profile links if configured)
  const primaryProfile =
    sections.find((s) => s.type === "profile" && !s.sourceId)?.profile ??
    sections.find((s) => s.type === "profile")?.profile;

  const parseProfileSocials = () => {
    const lines = (primaryProfile?.links ?? "").split("\n");
    let li = "";
    let gh = "";
    for (const line of lines) {
      const idx = line.indexOf("|");
      if (idx < 0) continue;
      const label = line.slice(0, idx).trim().toLowerCase();
      const href = line.slice(idx + 1).trim();
      if (!li && label.includes("linkedin") && /^https?:/i.test(href)) li = href;
      if (!gh && label.includes("github") && /^https?:/i.test(href)) gh = href;
    }
    const mailRaw = primaryProfile?.contactHref?.trim() ?? "";
    const mail = mailRaw.startsWith("mailto:") ? mailRaw.replace(/^mailto:/i, "") : "";
    return { li, gh, mail };
  };

  const fallbackSocials = parseProfileSocials();
  const linkedinHref = d.menuBar.linkedinUrl?.trim() || fallbackSocials.li;
  const githubHref = d.menuBar.githubUrl?.trim() || fallbackSocials.gh;
  const emailVal = d.menuBar.email?.trim() || fallbackSocials.mail;
  const emailHref = emailVal
    ? emailVal.startsWith("mailto:")
      ? emailVal
      : `mailto:${emailVal}`
    : "";

  useEffect(() => {
    const map: Record<string, { x: number; y: number }> = {};
    icons.forEach((ic, idx) => {
      map[ic.id] = {
        x: ic.x ?? 14 + (idx % 3) * 22,
        y: ic.y ?? 22 + Math.floor(idx / 3) * 30,
      };
    });
    setIconPos(map);
  }, [icons]);

  useEffect(() => {
    setNotes(d.stickyNotes ?? []);
  }, [d.stickyNotes]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight, measured: true });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!d.menuBar.showClock) return;
    const tick = () => {
      const now = new Date();
      const day = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
      const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setClock(`${day}  ${time}`);
    };
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [d.menuBar.showClock]);

  function openIcon(icon: DesktopIcon) {
    z.current += 1;
    const zi = z.current;
    setWins((prev) => {
      const existing = prev.find((w) => w.id === icon.id);
      if (existing) {
        return prev.map((w) => (w.id === icon.id ? { ...w, z: zi, min: false } : w));
      }
      const n = prev.length;
      const width = Math.min(SIZE_PX[icon.windowSize ?? "md"], box.w - 28);
      const x = Math.max(14, Math.min(90 + n * 34, box.w - width - 14));
      const y = Math.min(topOffset + 34 + n * 30, Math.max(topOffset + 14, box.h - 380));
      return [...prev, { id: icon.id, x, y, z: zi, max: icon.windowSize === "full", min: false }];
    });
  }

  useEffect(() => {
    if (!box.measured || opened.current) return;
    opened.current = true;
    icons.filter((i) => i.autoOpen).forEach(openIcon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.measured]);

  useEffect(() => {
    if (!wins.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setWins((prev) => {
        const visible = prev.filter((w) => !w.min);
        if (!visible.length) return prev;
        const top = visible.reduce((a, b) => (b.z > a.z ? b : a));
        return prev.filter((w) => w.id !== top.id);
      });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [wins.length]);

  const bump = (id: string) => {
    z.current += 1;
    const zi = z.current;
    setWins((prev) => prev.map((w) => (w.id === id ? { ...w, z: zi } : w)));
  };
  const close = (id: string) => setWins((prev) => prev.filter((w) => w.id !== id));
  const minimize = (id: string) => setWins((prev) => prev.map((w) => (w.id === id ? { ...w, min: true } : w)));
  const toggleMax = (id: string) => setWins((prev) => prev.map((w) => (w.id === id ? { ...w, max: !w.max } : w)));

  // Window drag
  function onWinDown(e: React.PointerEvent<HTMLDivElement>, w: Win) {
    if ((e.target as HTMLElement).closest("button")) return;
    bump(w.id);
    if (mobile || w.max) return;
    winDrag.current = { id: w.id, sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onWinMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = winDrag.current;
    if (!g) return;
    const nx = Math.min(Math.max(0, g.ox + e.clientX - g.sx), Math.max(0, box.w - 160));
    const ny = Math.min(Math.max(topOffset, g.oy + e.clientY - g.sy), Math.max(topOffset, box.h - 52));
    setWins((prev) => prev.map((w) => (w.id === g.id ? { ...w, x: nx, y: ny } : w)));
  }
  const onWinUp = () => {
    winDrag.current = null;
  };

  // Icon drag
  function onIconPointerDown(e: React.PointerEvent<HTMLButtonElement>, ic: DesktopIcon) {
    if (!canMoveIcons || mobile) return;
    const cur = iconPos[ic.id] ?? { x: ic.x ?? 20, y: ic.y ?? 20 };
    iconDrag.current = { id: ic.id, sx: e.clientX, sy: e.clientY, ox: cur.x, oy: cur.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onIconPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const g = iconDrag.current;
    if (!g) return;
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) g.moved = true;
    if (!g.moved) return;
    const availH = Math.max(200, box.h - topOffset);
    const nx = Math.min(93, Math.max(7, +(g.ox + (dx / Math.max(300, box.w)) * 100).toFixed(1)));
    const ny = Math.min(84, Math.max(9, +(g.oy + (dy / availH) * 100).toFixed(1)));
    setIconPos((prev) => ({ ...prev, [g.id]: { x: nx, y: ny } }));
  }
  function onIconPointerUp(ic: DesktopIcon) {
    const g = iconDrag.current;
    iconDrag.current = null;
    if (g && g.moved) {
      const pos = iconPos[ic.id];
      if (pos && onMoveIcon) onMoveIcon(ic.id, pos.x, pos.y);
      return;
    }
    openIcon(ic);
  }

  // Sticky Note helpers
  function updateNotes(next: StickyNote[]) {
    setNotes(next);
    if (onChangeNotes) onChangeNotes(next);
  }
  function addStickyNote() {
    const pick = NOTE_COLORS[notes.length % NOTE_COLORS.length];
    const created: StickyNote = {
      id: `note-${Math.random().toString(36).slice(2, 7)}`,
      title: "Quick Note",
      text: "Double-click to write...",
      color: pick.bg,
      textColor: pick.text,
      fontSize: "md",
      decoration: "tape",
      rotate: (notes.length % 2 === 0 ? -1 : 1) * 1.5,
      x: mobile ? 50 : Math.min(80, 62 + (notes.length % 4) * 4),
      y: mobile ? 68 : Math.min(72, 20 + (notes.length % 4) * 8),
      width: mobile ? 210 : 250,
    };
    updateNotes([...notes, created]);
    setEditingNoteId(created.id);
  }

  function onNoteDown(e: React.PointerEvent<HTMLDivElement>, note: StickyNote) {
    if ((e.target as HTMLElement).closest("button, textarea, input, select")) return;
    noteDrag.current = { id: note.id, sx: e.clientX, sy: e.clientY, ox: note.x, oy: note.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onNoteMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = noteDrag.current;
    if (!g) return;
    const availH = Math.max(200, box.h - topOffset);
    const nx = Math.min(92, Math.max(6, +(g.ox + ((e.clientX - g.sx) / Math.max(260, box.w)) * 100).toFixed(1)));
    const ny = Math.min(85, Math.max(8, +(g.oy + ((e.clientY - g.sy) / availH) * 100).toFixed(1)));
    setNotes((prev) => prev.map((n) => (n.id === g.id ? { ...n, x: nx, y: ny } : n)));
  }
  function onNoteUp() {
    if (noteDrag.current && onChangeNotes) onChangeNotes(notes);
    noteDrag.current = null;
  }

  const px = mobile ? ICON_PX_MOBILE[d.iconSize] : ICON_PX[d.iconSize];
  const cell = mobile ? CELL_W_MOBILE[d.iconSize] : CELL_W[d.iconSize];
  const free = (d.arrangement === "free" || canMoveIcons) && !mobile;
  const ws = d.windowStyle;
  const pat = patternStyle(d.wallpaper);
  const categories = new Set(projects.map((p) => p.category?.trim()).filter(Boolean)).size;

  const iconButton = (i: DesktopIcon, pos?: CSSProperties) => {
    const badgeText =
      i.badge === "projects" ? projects.length : i.badge === "categories" ? categories : 0;
    const isWinOpen = wins.some((w) => w.id === i.id);
    return (
      <button
        key={i.id}
        type="button"
        onPointerDown={(e) => onIconPointerDown(e, i)}
        onPointerMove={onIconPointerMove}
        onPointerUp={() => onIconPointerUp(i)}
        onClick={() => {
          if (!canMoveIcons || mobile) openIcon(i);
        }}
        className="group flex flex-col items-center gap-2 rounded-2xl p-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        style={{ width: cell, ...pos }}
      >
        <span
          className="relative drop-shadow-lg transition duration-200 group-hover:-translate-y-1.5 group-hover:scale-105 group-active:scale-95"
          style={{ width: px, height: px }}
        >
          {i.customIcon && /^https?:\/\//.test(i.customIcon) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={i.customIcon} alt="" draggable={false} className="h-full w-full object-contain" />
          ) : (
            <IconArt style={i.style} color={i.color} size={px} />
          )}
          {badgeText > 0 && (
            <span className="absolute -right-2 -top-2 rounded-full bg-[#ff3b30] px-2 text-xs font-bold leading-5 text-white shadow">
              {badgeText}
            </span>
          )}
        </span>
        <span
          className={`break-words font-medium leading-snug tracking-tight ${
            mobile ? "text-xs" : "text-sm"
          } ${d.labelChip ? "rounded-lg px-2.5 py-1 shadow-sm backdrop-blur-md" : ""} ${
            isWinOpen ? "ring-1 ring-blue-500/60" : ""
          }`}
          style={{
            color: d.iconLabelColor,
            fontFamily: fontStack(d.iconFont),
            background: d.labelChip ? "rgba(255,255,255,0.72)" : undefined,
          }}
        >
          {i.label}
        </span>
      </button>
    );
  };

  return (
    <div
      ref={ref}
      className="relative h-full w-full select-none overflow-hidden"
      style={wallpaperStyle(d.wallpaper)}
      onClick={() => {
        if (appleOpen) setAppleOpen(false);
      }}
    >
      {pat && <div className="pointer-events-none absolute inset-0" style={pat} />}

      {/* macOS Translucent Top Menu Bar (with LinkedIn, GitHub, Email & Clock) */}
      {d.menuBar.show && (
        <div
          className="absolute inset-x-0 top-0 z-[9999] flex items-center justify-between border-b border-black/10 px-3 sm:px-4 text-[13px] sm:text-sm backdrop-blur-xl"
          style={{
            height: MENU_H,
            background: d.menuBar.bg,
            color: d.menuBar.color,
            fontFamily: fontStack(d.menuBar.font),
          }}
        >
          <div className={`relative flex items-center min-w-0 ${mobile ? "gap-1.5" : "gap-4"}`}>
            {d.menuBar.showAppleMenu !== false && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setAppleOpen((o) => !o);
                }}
                aria-label="Desktop menu"
                className="flex shrink-0 items-center rounded px-1.5 py-0.5 hover:bg-black/10"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.01 2.96 1.07.08 2.16-.53 2.83-1.34z" />
                </svg>
              </button>
            )}
            <span className="truncate font-semibold tracking-tight">{d.menuBar.text || settings.siteName}</span>
            {!mobile && (
              <>
                <span className="opacity-75">Finder</span>
                <span className="hidden opacity-75 lg:inline">File</span>
                <span className="hidden opacity-75 lg:inline">View</span>
              </>
            )}

            {appleOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute left-0 top-8 w-56 rounded-xl border border-black/10 bg-white/95 p-1.5 text-xs text-slate-800 shadow-2xl backdrop-blur-xl"
              >
                <p className="px-2.5 py-1 font-semibold text-slate-900">{settings.siteName}</p>
                <p className="px-2.5 pb-1.5 text-[11px] text-slate-500">{settings.role}</p>
                <div className="my-1 border-t border-slate-200/80" />
                {canEditNotes && (
                  <button
                    type="button"
                    onClick={() => {
                      addStickyNote();
                      setAppleOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-blue-500 hover:text-white"
                  >
                    <span>+ New Sticky Note</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWins([]);
                    setAppleOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-blue-500 hover:text-white"
                >
                  <span>Close All Windows</span>
                </button>
                <div className="my-1 border-t border-slate-200/80" />
                <a
                  href="/admin"
                  className="block rounded-lg px-2.5 py-1.5 text-left hover:bg-blue-500 hover:text-white"
                >
                  System Preferences (Admin)
                </a>
              </div>
            )}
          </div>

          {/* Right side of macOS Menu Bar: LinkedIn, GitHub, Email, Sticky, Clock */}
          <div className={`flex shrink-0 items-center text-xs font-medium ${mobile ? "gap-1" : "gap-3"}`}>
            {linkedinHref && (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn"
                aria-label="LinkedIn"
                className="flex items-center gap-1 rounded-md px-1.5 py-1 opacity-85 transition hover:bg-black/10 hover:opacity-100"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                {!mobile && <span>LinkedIn</span>}
              </a>
            )}

            {githubHref && (
              <a
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub"
                aria-label="GitHub"
                className="flex items-center gap-1 rounded-md px-1.5 py-1 opacity-85 transition hover:bg-black/10 hover:opacity-100"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
                </svg>
                {!mobile && <span>GitHub</span>}
              </a>
            )}

            {emailHref && (
              <a
                href={emailHref}
                title={emailVal}
                aria-label="Email"
                className="flex items-center gap-1 rounded-md px-1.5 py-1 opacity-85 transition hover:bg-black/10 hover:opacity-100"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
                </svg>
                {!mobile && <span>Email</span>}
              </a>
            )}

            {canEditNotes && (
              <button
                type="button"
                onClick={addStickyNote}
                className="rounded-md bg-black/5 px-2 py-0.5 text-[11px] font-medium hover:bg-black/10"
                title="Add sticky note"
              >
                + Sticky
              </button>
            )}

            {d.menuBar.showClock && (
              <span className="tabular-nums opacity-90">
                {mobile
                  ? clock.split("  ")[1] || clock
                  : clock}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Desktop Icons Layer (Desktop free/grid & Mobile clean macOS grid + non-overlapping notes) */}
      <div
        className="absolute inset-x-0 bottom-0 overflow-y-auto"
        style={{
          top: topOffset,
          bottom: d.dock?.show !== false ? (mobile ? 72 : 88) : 0,
          padding: free ? 0 : mobile ? 14 : d.padding,
        }}
      >
        {free ? (
          <div className="relative h-full min-h-[480px] w-full">
            {icons.map((i) => {
              const p = iconPos[i.id] ?? { x: i.x ?? 50, y: i.y ?? 50 };
              return iconButton(i, {
                position: "absolute",
                left: `${p.x}%`,
                top: `${p.y}%`,
                transform: "translate(-50%,-50%)",
                cursor: canMoveIcons ? "grab" : "pointer",
              });
            })}
          </div>
        ) : (
          <div
            className={`grid ${
              mobile
                ? "grid-cols-3 items-start justify-items-center gap-y-4 gap-x-2 pt-2"
                : `flex flex-wrap ${
                    d.arrangement === "grid-center" ? "h-full content-center justify-center" : "content-start"
                  }`
            }`}
            style={mobile ? undefined : { gap: d.gap }}
          >
            {icons.map((i) => iconButton(i))}
          </div>
        )}
        {icons.length === 0 && (
          <p className="p-8 text-center text-sm opacity-60" style={{ color: d.iconLabelColor }}>
            No icons yet. Add them in the admin under Landing page.
          </p>
        )}

        {/* Mobile Sticky Notes Stack: placed neatly below icons in scroll flow so it never covers any icon */}
        {mobile && notes.length > 0 && (
          <div className="mt-6 space-y-4 px-2 pb-4">
            {notes.map((note) => {
              const isEditing = editingNoteId === note.id;
              return (
                <div
                  key={note.id}
                  onDoubleClick={() => {
                    if (canEditNotes) setEditingNoteId(isEditing ? null : note.id);
                  }}
                  style={{
                    backgroundColor: note.color || "#fef08a",
                    color: note.textColor || "#422006",
                    fontFamily: fontStack(note.font),
                  }}
                  className="relative mx-auto w-full max-w-[310px] rounded-2xl p-4 shadow-md ring-1 ring-black/10"
                >
                  {note.decoration === "tape" && (
                    <div className="pointer-events-none absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 rotate-1 bg-white/65 shadow-sm" />
                  )}
                  {note.decoration === "pin" && (
                    <div className="pointer-events-none absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-red-500 shadow ring-2 ring-white" />
                  )}
                  {note.decoration === "paperclip" && (
                    <div className="pointer-events-none absolute -top-2.5 right-4 h-6 w-2.5 rounded-full border-2 border-slate-500/80" />
                  )}
                  {note.decoration === "stamp" && (
                    <div className="pointer-events-none absolute bottom-2 right-2 rotate-[-8deg] rounded border border-current px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider opacity-45">
                      CARTO NOTE
                    </div>
                  )}

                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    {isEditing ? (
                      <input
                        value={note.title ?? ""}
                        onChange={(e) =>
                          updateNotes(notes.map((n) => (n.id === note.id ? { ...n, title: e.target.value } : n)))
                        }
                        placeholder="Title..."
                        className="w-full border-b border-current/25 bg-transparent text-xs font-bold outline-none"
                      />
                    ) : (
                      <span className="truncate text-xs font-bold uppercase tracking-wider opacity-75">
                        {note.title || "Note"}
                      </span>
                    )}

                    {canEditNotes && (
                      <div className="flex items-center gap-1 opacity-80">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(isEditing ? null : note.id)}
                          className="rounded px-1.5 py-0.5 text-xs hover:bg-black/10"
                          title={isEditing ? "Done" : "Edit note"}
                        >
                          {isEditing ? "✓" : "✎"}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateNotes(notes.filter((n) => n.id !== note.id))}
                          className="rounded px-1.5 py-0.5 text-xs hover:bg-black/10"
                          title="Delete note"
                        >
                          &times;
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={note.text}
                        onChange={(e) =>
                          updateNotes(notes.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))
                        }
                        className="w-full resize-none rounded bg-black/5 p-1.5 text-xs outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                        <div className="flex gap-1">
                          {NOTE_COLORS.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              onClick={() =>
                                updateNotes(
                                  notes.map((n) =>
                                    n.id === note.id ? { ...n, color: c.bg, textColor: c.text } : n
                                  )
                                )
                              }
                              className="h-4 w-4 rounded-full ring-1 ring-black/20"
                              style={{ backgroundColor: c.bg }}
                              title={c.name}
                            />
                          ))}
                        </div>
                        <select
                          value={note.decoration ?? "tape"}
                          onChange={(e) =>
                            updateNotes(
                              notes.map((n) =>
                                n.id === note.id
                                  ? { ...n, decoration: e.target.value as StickyNote["decoration"] }
                                  : n
                              )
                            )
                          }
                          className="rounded bg-black/10 px-1.5 py-0.5 text-[11px] outline-none"
                        >
                          <option value="none">Plain</option>
                          <option value="tape">Tape</option>
                          <option value="pin">Pin</option>
                          <option value="paperclip">Clip</option>
                          <option value="stamp">Stamp</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-line text-xs leading-relaxed">{note.text}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Draggable & Decorated Sticky Notes Layer (Desktop View) */}
      {!mobile && notes.map((note) => {
        const isEditing = editingNoteId === note.id;
        const sizeCls =
          note.fontSize === "lg" ? "text-base" : note.fontSize === "md" ? "text-sm" : "text-xs sm:text-sm";
        const noteLeft = note.x;
        const noteTop = note.y;
        const noteW = note.width ?? 255;

        return (
          <div
            key={note.id}
            onPointerDown={(e) => onNoteDown(e, note)}
            onPointerMove={onNoteMove}
            onPointerUp={onNoteUp}
            onDoubleClick={() => {
              if (canEditNotes) setEditingNoteId(isEditing ? null : note.id);
            }}
            style={{
              left: `${noteLeft}%`,
              top: `${noteTop}%`,
              width: noteW,
              backgroundColor: note.color || "#fef08a",
              color: note.textColor || "#422006",
              fontFamily: fontStack(note.font),
              transform: `translate(-50%, -50%) rotate(${note.rotate ?? 0}deg)`,
            }}
            className="group absolute z-[15] cursor-grab rounded-2xl p-4 shadow-xl ring-1 ring-black/10 transition-shadow hover:shadow-2xl active:cursor-grabbing"
          >
            {/* Decorations */}
            {note.decoration === "tape" && (
              <div className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-1 bg-white/60 shadow-sm backdrop-blur-[1px]" />
            )}
            {note.decoration === "pin" && (
              <div className="pointer-events-none absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-red-500 shadow ring-2 ring-white" />
            )}
            {note.decoration === "paperclip" && (
              <div className="pointer-events-none absolute -top-3 right-4 h-7 w-3 rounded-full border-2 border-slate-500/80" />
            )}
            {note.decoration === "stamp" && (
              <div className="pointer-events-none absolute bottom-2 right-2 rotate-[-10deg] rounded border border-current px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider opacity-45">
                CARTO NOTE
              </div>
            )}

            {/* Header / quick actions */}
            <div className="mb-1.5 flex items-center justify-between gap-1">
              {isEditing ? (
                <input
                  value={note.title ?? ""}
                  onChange={(e) =>
                    updateNotes(notes.map((n) => (n.id === note.id ? { ...n, title: e.target.value } : n)))
                  }
                  placeholder="Title..."
                  className="w-full border-b border-current/25 bg-transparent text-xs font-bold outline-none"
                />
              ) : (
                <span className="truncate text-xs font-bold uppercase tracking-wider opacity-75">
                  {note.title || "Note"}
                </span>
              )}

              {canEditNotes && (
                <div className="flex items-center gap-1 opacity-75 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => setEditingNoteId(isEditing ? null : note.id)}
                    className="rounded px-1 text-xs hover:bg-black/10"
                    title={isEditing ? "Done" : "Edit note"}
                  >
                    {isEditing ? "✓" : "✎"}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateNotes(notes.filter((n) => n.id !== note.id))}
                    className="rounded px-1 text-xs hover:bg-black/10"
                    title="Delete note"
                  >
                    &times;
                  </button>
                </div>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  rows={4}
                  value={note.text}
                  onChange={(e) =>
                    updateNotes(notes.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))
                  }
                  className={`w-full resize-none rounded bg-black/5 p-1.5 outline-none ${sizeCls}`}
                />
                <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                  <div className="flex gap-1">
                    {NOTE_COLORS.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() =>
                          updateNotes(
                            notes.map((n) =>
                              n.id === note.id ? { ...n, color: c.bg, textColor: c.text } : n
                            )
                          )
                        }
                        className="h-4 w-4 rounded-full ring-1 ring-black/20"
                        style={{ backgroundColor: c.bg }}
                        title={c.name}
                      />
                    ))}
                  </div>
                  <select
                    value={note.decoration ?? "tape"}
                    onChange={(e) =>
                      updateNotes(
                        notes.map((n) =>
                          n.id === note.id
                            ? { ...n, decoration: e.target.value as StickyNote["decoration"] }
                            : n
                        )
                      )
                    }
                    className="rounded bg-black/10 px-1.5 py-0.5 text-[11px] outline-none"
                  >
                    <option value="none">Plain</option>
                    <option value="tape">Tape</option>
                    <option value="pin">Pin</option>
                    <option value="paperclip">Clip</option>
                    <option value="stamp">Stamp</option>
                  </select>
                </div>
              </div>
            ) : (
              <p className={`whitespace-pre-line leading-relaxed ${sizeCls}`}>{note.text}</p>
            )}
          </div>
        );
      })}

      {/* macOS Windows (Desktop floating windows & Mobile sized macOS popup sheet) */}
      <div className="pointer-events-none absolute inset-0">
        {wins
          .filter((w) => !w.min)
          .map((w) => {
            const icon = icons.find((i) => i.id === w.id);
            if (!icon) return null;
            const full = w.max;
            const width = Math.min(SIZE_PX[icon.windowSize ?? "md"], box.w - 28);
            const titleBg = icon.windowTitleBg || ws.titleBg;
            const titleColor = icon.windowTitleColor || ws.titleColor;
            const winFont = fontStack(icon.windowFont || ws.titleFont);

            const style: CSSProperties = mobile
              ? {
                  left: 10,
                  right: 10,
                  top: topOffset + 10,
                  bottom: d.dock?.show !== false ? 76 : 12,
                  zIndex: w.z,
                  borderRadius: Math.max(14, ws.radius),
                }
              : full
              ? { left: 0, right: 0, top: topOffset, bottom: 0, zIndex: w.z }
              : {
                  left: w.x,
                  top: w.y,
                  width,
                  maxHeight: Math.max(300, box.h - w.y - (d.dock?.show !== false ? 96 : 18)),
                  zIndex: w.z,
                  borderRadius: ws.radius,
                };

            return (
              <div
                key={w.id}
                role="dialog"
                aria-label={icon.windowTitle || icon.label}
                onPointerDown={() => bump(w.id)}
                className={`pointer-events-auto absolute flex flex-col overflow-hidden backdrop-blur-md ${
                  ws.shadow && !full ? "shadow-[0_26px_70px_-15px_rgba(0,0,0,0.4)] ring-1 ring-black/15" : ""
                }`}
                style={style}
              >
                {/* macOS Window Title Bar */}
                <div
                  className="flex h-11 shrink-0 touch-none items-center gap-2 border-b border-black/10 px-4"
                  style={{
                    background: titleBg,
                    color: titleColor,
                    fontFamily: winFont,
                    cursor: full || mobile ? "default" : "grab",
                  }}
                  onPointerDown={(e) => onWinDown(e, w)}
                  onPointerMove={onWinMove}
                  onPointerUp={onWinUp}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Close window"
                      onClick={() => close(w.id)}
                      className="h-3.5 w-3.5 rounded-full bg-[#ff5f57] ring-1 ring-black/10 hover:brightness-95"
                    />
                    {!mobile && (
                      <>
                        <button
                          type="button"
                          aria-label="Minimize window"
                          onClick={() => minimize(w.id)}
                          className="h-3.5 w-3.5 rounded-full bg-[#febc2e] ring-1 ring-black/10 hover:brightness-95"
                        />
                        <button
                          type="button"
                          aria-label="Maximize window"
                          onClick={() => toggleMax(w.id)}
                          className="h-3.5 w-3.5 rounded-full bg-[#28c840] ring-1 ring-black/10 hover:brightness-95"
                        />
                      </>
                    )}
                  </div>
                  <span className="min-w-0 flex-1 truncate text-center text-sm font-semibold tracking-tight">
                    {icon.windowTitle || icon.label}
                  </span>
                  <span className="w-12" />
                </div>

                {/* Popup Window Body (supports solid color, gradient, or background image) */}
                <div
                  className="min-h-0 flex-1 select-text overflow-y-auto"
                  style={popupBodyStyle(icon, ws)}
                >
                  <div className="contents" style={buttonVars(icon.buttonColors)}>
                  <WindowContent icon={icon} sections={sections} projects={projects} clearBg={hasOwnBackground(icon, ws)} />
                  {icon.sectionIds.length === 0 && (
                    <p className="p-6 text-sm text-slate-500">
                      This window has no content yet. Assign sections to this icon in the admin.
                    </p>
                  )}
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* macOS Bottom Glass Dock (Sized cleanly for both Desktop & Mobile) */}
      {d.dock?.show !== false && icons.length > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-[9990] flex justify-center px-2">
          <div
            className={`pointer-events-auto flex max-w-full items-end overflow-x-auto rounded-2xl border border-white/45 bg-white/55 shadow-[0_12px_36px_rgba(0,0,0,0.22)] backdrop-blur-2xl ${
              mobile ? "gap-1.5 px-2.5 py-1.5" : "gap-3 px-3 py-2"
            }`}
          >
            {icons.map((ic) => {
              const isOpen = wins.some((w) => w.id === ic.id);
              const dockIconSize = mobile ? 34 : 50;
              return (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => openIcon(ic)}
                  title={ic.label}
                  className="group relative flex shrink-0 flex-col items-center transition-transform duration-150 hover:-translate-y-2 hover:scale-110 active:scale-95"
                >
                  <div style={{ width: dockIconSize, height: dockIconSize }}>
                    {ic.customIcon && /^https?:\/\//.test(ic.customIcon) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ic.customIcon} alt={ic.label} className="h-full w-full object-contain drop-shadow" />
                    ) : (
                      <IconArt style={ic.style} color={ic.color} size={dockIconSize} />
                    )}
                  </div>
                  <span
                    className={`mt-1 h-1 w-1 rounded-full bg-slate-800 transition-opacity ${
                      isOpen ? "opacity-90" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
