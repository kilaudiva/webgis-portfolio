"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

// useLayoutEffect on the client (no flash), plain useEffect on the server (no warning)
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import ReactMarkdown from "react-markdown";
import {
  defaultProfileTheme,
  fontStack,
  parseLinks,
  safeHref,
  type ArticleItem,
  type Profile,
  type ProfileTheme,
  type SectionImage,
  type WebMapLinkItem,
} from "@/lib/siteSettings";

const isUrl = (u?: string) => !!u && /^https?:\/\//.test(u);
const encodeUrl = (u: string) =>
  u.replace(/[\s"'()\\]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
const split = (s?: string) => (s ?? "").split(",").map((t) => t.trim()).filter(Boolean);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean) && !/^[0-9a-fA-F]{3}$/.test(clean)) return hex;
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
}

function EmblemArt({
  style,
  color,
  customUrl,
  size = 64,
}: {
  style?: ProfileTheme["emblemStyle"];
  color: string;
  customUrl?: string;
  size?: number;
}) {
  if (style === "none") return null;
  if (style === "custom" && isUrl(customUrl)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={customUrl} alt="" className="shrink-0 object-contain" style={{ width: size, height: size }} />
    );
  }
  if (style === "compass") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className="shrink-0">
        <circle cx="32" cy="32" r="26" stroke={color} strokeWidth="2.5" />
        <circle cx="32" cy="32" r="21" stroke={color} strokeWidth="1" strokeDasharray="3 3" />
        <polygon points="32,9 38,32 32,27 26,32" fill={color} />
        <polygon points="32,55 38,32 32,37 26,32" fill={color} opacity="0.45" />
        <circle cx="32" cy="32" r="3" fill="#ffffff" stroke={color} strokeWidth="2" />
      </svg>
    );
  }
  if (style === "sparkles") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill={color} className="shrink-0">
        <path d="M28 6 L33 23 L50 28 L33 33 L28 50 L23 33 L6 28 L23 23 Z" />
        <path d="M49 38 L51.5 46.5 L60 49 L51.5 51.5 L49 60 L46.5 51.5 L38 49 L46.5 46.5 Z" opacity="0.85" />
        <path d="M48 8 L49.5 13.5 L55 15 L49.5 16.5 L48 22 L46.5 16.5 L41 15 L46.5 13.5 Z" opacity="0.7" />
      </svg>
    );
  }
  if (style === "heart") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill={color} className="shrink-0">
        <path d="M32 54 C32 54 8 38.5 8 21.5 C8 13.5 14.2 8 21.5 8 C26.2 8 30.2 10.5 32 14 C33.8 10.5 37.8 8 42.5 8 C49.8 8 56 13.5 56 21.5 C56 38.5 32 54 32 54 Z" />
        <polygon points="32,20 34.5,27 42,27 36,31.5 38.2,38.5 32,34.2 25.8,38.5 28,31.5 22,27 29.5,27" fill="#ffffff" />
      </svg>
    );
  }
  // Default: 5-point star with inner star cutout (matching the reference illustration)
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0">
      <polygon
        points="32,4 39.8,22.2 59.5,24 44.6,37 49,56.2 32,46 15,56.2 19.4,37 4.5,24 24.2,22.2"
        fill={color}
      />
      <polygon
        points="32,21 35,28.5 43,29.2 37,34.4 38.8,42.2 32,38.1 25.2,42.2 27,34.4 21,29.2 29,28.5"
        fill="#ffffff"
      />
    </svg>
  );
}

function OrgLogoBox({
  logoUrl,
  initial,
  t,
  compact,
}: {
  logoUrl?: string;
  initial: string;
  t: ProfileTheme;
  compact?: boolean;
}) {
  const size = Math.min(t.logoSize ?? 48, compact ? 44 : 120);
  const boxStyle: CSSProperties = {
    width: size,
    height: size,
    backgroundColor: t.iconBoxBg || "#fdf2f4",
    borderColor: t.iconBoxBorderColor || "#9c8a85",
    borderWidth: t.iconBoxBorderWidth ?? 1.5,
    borderStyle: "solid",
    borderRadius: t.iconBoxRadius ?? 10,
    color: t.accentColor || "#57433c",
  };
  return (
    <div className="flex shrink-0 items-center justify-center overflow-hidden font-bold" style={boxStyle}>
      {isUrl(logoUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className={`h-full w-full ${t.logoFit === "cover" ? "object-cover" : "object-contain p-1"}`} />
      ) : (
        <span className="text-sm">{initial.charAt(0).toUpperCase() || "✦"}</span>
      )}
    </div>
  );
}

function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-slate-900">{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function Entry({
  initial,
  logoUrl,
  title,
  sub,
  meta,
  desc,
}: {
  initial: string;
  logoUrl?: string;
  title: string;
  sub?: string;
  meta?: string;
  desc?: string;
}) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 font-semibold text-slate-500">
        {isUrl(logoUrl) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-full w-full object-contain p-1" />
        ) : (
          initial.charAt(0).toUpperCase() || "•"
        )}
      </div>
      <div className="min-w-0">
        <p className="font-semibold leading-snug text-slate-900">{title}</p>
        {sub && <p className="text-sm text-slate-700">{sub}</p>}
        {meta && <p className="text-xs text-slate-500">{meta}</p>}
        {desc && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{desc}</p>}
      </div>
    </div>
  );
}

function CartoLightbox({
  items,
  index,
  onClose,
  onNav,
}: {
  items: SectionImage[];
  index: number;
  onClose: () => void;
  onNav: (nextIdx: number) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });

  const item = items[index];

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNav((index + 1) % items.length);
      if (e.key === "ArrowLeft") onNav((index - 1 + items.length) % items.length);
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
      if (e.key === "-") setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onNav]);

  if (!item) return null;

  const zoomIn = () => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
  const zoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, +(z - 0.5).toFixed(2));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="fixed inset-0 z-[10050] flex flex-col bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-neutral-900/90 px-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onClose}
            aria-label="Close lightbox"
            className="h-3.5 w-3.5 rounded-full bg-[#ff5f57] hover:brightness-110"
          />
          <span className="truncate text-sm font-medium">
            {item.title || item.alt || `Map ${index + 1}`}
          </span>
          <span className="text-xs text-white/50">
            {index + 1} / {items.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= 1}
            className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20 disabled:opacity-40"
            title="Zoom out (-)"
          >
            &minus;
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="min-w-[54px] rounded-md bg-white/10 px-2 py-1 text-center font-mono text-xs hover:bg-white/20"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={zoomIn}
            disabled={zoom >= 4}
            className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20 disabled:opacity-40"
            title="Zoom in (+)"
          >
            +
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 rounded-md bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20"
          >
            Open raw
          </a>
        </div>
      </div>

      <div
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 ${
          zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onWheel={(e) => {
          e.preventDefault();
          if (e.deltaY < 0) zoomIn();
          else zoomOut();
        }}
        onDoubleClick={() => {
          if (zoom > 1) resetZoom();
          else setZoom(2.2);
        }}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          setDragging(true);
          setStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - start.x, y: e.clientY - start.y });
        }}
        onPointerUp={() => setDragging(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.url}
          alt={item.alt ?? item.title ?? ""}
          draggable={false}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: dragging ? "none" : "transform 160ms ease-out",
          }}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl select-none"
        />

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNav((index - 1 + items.length) % items.length);
              }}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3.5 py-2 text-lg text-white backdrop-blur hover:bg-black/80"
            >
              &lsaquo;
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNav((index + 1) % items.length);
              }}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3.5 py-2 text-lg text-white backdrop-blur hover:bg-black/80"
            >
              &rsaquo;
            </button>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-white/10 bg-neutral-900/95 px-5 py-3.5 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            {item.title && <h4 className="text-sm font-semibold">{item.title}</h4>}
            {item.category && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">{item.category}</span>
            )}
            {item.year && <span className="text-xs text-white/60">{item.year}</span>}
            {item.tools && <span className="text-xs text-white/60">&middot; {item.tools}</span>}
          </div>
          {(item.caption || item.alt) && (
            <p className="mt-1 text-sm leading-relaxed text-white/85">{item.caption || item.alt}</p>
          )}
          <p className="mt-1 text-[11px] text-white/45">
            Scroll wheel or double-click to zoom &middot; Drag to pan when zoomed &middot; Arrow keys to switch maps
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ProfileView({
  profile: p,
  show,
  embedded,
  clearBg,
}: {
  profile: Profile;
  show?: string[];
  embedded?: boolean;
  /** let the popup's own background color / image show through */
  clearBg?: boolean;
}) {
  const on = (k: string) => !show || show.length === 0 || show.includes(k);
  const t: ProfileTheme = { ...defaultProfileTheme(), ...(p.theme ?? {}) };

  const skills = split(p.skills);
  const languages = split(p.languages);
  const links = parseLinks(p.links);
  const contactHref = safeHref(p.contactHref);
  const initials = p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  const experience = p.experience.filter((e) => e.title.trim() || e.org.trim());
  const education = p.education.filter((e) => e.school.trim());
  const certs = p.certifications.filter((c) => c.name.trim());
  const gallery = p.gallery.filter((g) => isUrl(g.url));
  const articles = (p.articles ?? []).filter((a) => a.title.trim() || a.body.trim());
  const webmaps = (p.webmaps ?? []).filter((w) => isUrl(w.url));

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [albumCat, setAlbumCat] = useState<string>("All");
  const [openArticle, setOpenArticle] = useState<ArticleItem | null>(null);
  const [activeWebMap, setActiveWebMap] = useState<WebMapLinkItem | null>(null);
  const [sortAsc, setSortAsc] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [openRows, setOpenRows] = useState<Set<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(1000);
  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setBoxW(w);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [t.layoutMode]);

  // Build available tabs for the lower .exe tabbed window
  const availableTabs: { key: string; label: string }[] = [];
  const tl = t.tabLabels ?? {};
  if (on("experience") && experience.length > 0) availableTabs.push({ key: "experience", label: tl.experience || "Experience" });
  if (on("education") && education.length > 0) availableTabs.push({ key: "education", label: tl.education || "Education" });
  if (on("certifications") && certs.length > 0) availableTabs.push({ key: "certifications", label: tl.certifications || "Achievements" });
  if (on("skills") && skills.length > 0) availableTabs.push({ key: "skills", label: tl.skills || "Skills" });
  if (on("about") && p.about?.trim()) availableTabs.push({ key: "about", label: tl.about || "About" });
  if (on("languages") && languages.length > 0) availableTabs.push({ key: "languages", label: tl.languages || "Languages" });
  if (on("webmaps") && webmaps.length > 0) availableTabs.push({ key: "webmaps", label: tl.webmaps || "WebMaps" });
  if (on("articles") && articles.length > 0) availableTabs.push({ key: "articles", label: tl.articles || "Articles" });
  if (on("gallery") && gallery.length > 0) availableTabs.push({ key: "gallery", label: tl.gallery || "Albums" });

  // Even if empty, keep core tabs visible if requested so user sees the tabbed layout
  if (availableTabs.length === 0) {
    if (on("experience")) availableTabs.push({ key: "experience", label: tl.experience || "Experience" });
    if (on("education")) availableTabs.push({ key: "education", label: tl.education || "Education" });
    if (on("certifications")) availableTabs.push({ key: "certifications", label: tl.certifications || "Achievements" });
    if (on("skills")) availableTabs.push({ key: "skills", label: tl.skills || "Skills" });
  }

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.key || "experience");
  const currentTab = availableTabs.some((tb) => tb.key === activeTab) ? activeTab : availableTabs[0]?.key || "experience";

  const albumCategories = Array.from(new Set(gallery.map((g) => g.category?.trim()).filter(Boolean))) as string[];
  const filteredGallery =
    albumCat === "All" ? gallery : gallery.filter((g) => (g.category?.trim() || "") === albumCat);

  // ---------------- CLASSIC LINKEDIN STYLE (optional fallback) ----------------
  if (t.layoutMode === "classic") {
    const cover: CSSProperties = isUrl(p.coverUrl)
      ? { backgroundImage: `url("${encodeUrl(p.coverUrl!)}")`, backgroundSize: "cover", backgroundPosition: "center" }
      : { backgroundImage: `linear-gradient(135deg, ${p.coverColor || "#0a66c2"}, ${p.coverColor2 || "#004182"})` };

    return (
      <div className="space-y-3 text-left text-slate-900">
        {on("top") && (
          <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
            <div className="h-28 sm:h-40" style={cover} />
            <div className="px-5 pb-5">
              <div className="-mt-12 sm:-mt-16">
                {isUrl(p.photoUrl) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.photoUrl}
                    alt={p.name}
                    className="h-24 w-24 rounded-full border-4 border-white bg-slate-200 object-cover sm:h-32 sm:w-32"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-slate-300 text-3xl font-bold text-white sm:h-32 sm:w-32">
                    {initials}
                  </div>
                )}
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight">{p.name}</h2>
              {p.headline && <p className="text-slate-700">{p.headline}</p>}
              {p.location && <p className="mt-1 text-sm text-slate-500">{p.location}</p>}

              {((p.contactLabel && contactHref) || links.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {p.contactLabel && contactHref && (
                    <a href={contactHref} className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
                      {p.contactLabel}
                    </a>
                  )}
                  {links.map((l) => (
                    <a
                      key={l.label + l.href}
                      href={l.href}
                      className="rounded-full border border-blue-600 px-4 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
                      {...(/^https?:/i.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {l.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {on("about") && p.about?.trim() && (
          <Card title="About">
            <div className="md text-sm leading-relaxed text-slate-700">
              <ReactMarkdown>{p.about}</ReactMarkdown>
            </div>
          </Card>
        )}

        {on("experience") && experience.length > 0 && (
          <Card title="Experience">
            <div className="divide-y divide-slate-100">
              {experience.map((e, i) => (
                <Entry
                  key={i}
                  initial={e.org || e.title}
                  logoUrl={e.logoUrl}
                  title={e.title}
                  sub={[e.org, e.location].filter(Boolean).join(" · ")}
                  meta={e.period}
                  desc={e.description}
                />
              ))}
            </div>
          </Card>
        )}

        {on("education") && education.length > 0 && (
          <Card title="Education">
            <div className="divide-y divide-slate-100">
              {education.map((e, i) => (
                <Entry key={i} initial={e.school} logoUrl={e.logoUrl} title={e.school} sub={e.degree} meta={e.period} desc={e.description} />
              ))}
            </div>
          </Card>
        )}

        {on("skills") && skills.length > 0 && (
          <Card title="Skills">
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span key={s} className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-sm text-slate-700">
                  {s}
                </span>
              ))}
            </div>
          </Card>
        )}

        {on("certifications") && certs.length > 0 && (
          <Card title="Achievements & Certifications">
            <div className="divide-y divide-slate-100">
              {certs.map((c, i) => (
                <Entry key={i} initial={c.issuer || c.name} logoUrl={c.logoUrl} title={c.name} sub={c.issuer} meta={c.year} desc={c.description} />
              ))}
            </div>
          </Card>
        )}

        {on("languages") && languages.length > 0 && (
          <Card title="Languages">
            <ul className="space-y-1 text-sm text-slate-700">
              {languages.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    );
  }

  // ---------------- Y2K RETRO .EXE PROFILE CARD + TABBED WINDOW (DEFAULT) ----------------
  // Layout follows the REAL width of this component (not the screen), so it is also correct
  // inside a narrow pop-up window and in the admin "Mobile" preview.
  // Inside a desktop pop-up the pop-up IS the window, so the cards go flat (no second frame)
  const flat = !!embedded && !t.popupFrame;
  const compact = boxW < 520;
  const tiny = boxW < 420;

  const borderCol = t.borderColor || "#8c7a75";
  const borderW = t.borderWidth ?? 1.5;
  const borderLine = t.borderStyle || "solid";
  const winRadius = t.windowRadius ?? 22;
  const winOpacity = t.windowBgOpacity ?? 1;
  const tabWinOpacity = t.tabWindowBgOpacity ?? 1;
  const rowOpacity = t.rowBgOpacity ?? 1;
  const btnOpacity = t.buttonOpacity ?? 1;
  const winShadowCls = flat || t.windowShadow === false ? "" : "shadow-sm";

  const headingFont = fontStack(t.headingFont);
  const bodyFont = fontStack(t.bodyFont);
  const monoFont = fontStack(t.monoFont) || 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace';
  const displayFont = fontStack(t.displayFont) || headingFont;
  const scriptFont = fontStack(t.scriptFont) || '"Snell Roundhand", "Brush Script MT", "Apple Chancery", Georgia, serif';

  const topWindowStyle: CSSProperties = {
    backgroundColor: hexToRgba(t.windowBg || "#ffffff", winOpacity),
    backgroundImage: isUrl(t.windowBgImage)
      ? `linear-gradient(rgba(255,255,255,${1 - winOpacity * 0.65}),rgba(255,255,255,${1 - winOpacity * 0.65})),url("${encodeUrl(t.windowBgImage!)}")`
      : t.windowBg2
      ? `linear-gradient(145deg, ${hexToRgba(t.windowBg || "#ffffff", winOpacity)}, ${hexToRgba(t.windowBg2, winOpacity)})`
      : undefined,
    backgroundSize: "cover",
    backgroundPosition: "center",
    borderColor: borderCol,
    borderWidth: flat ? 0 : borderW,
    borderStyle: borderLine,
    borderRadius: flat ? 0 : winRadius,
    borderBottom: flat ? `${borderW}px ${borderLine} ${borderCol}` : undefined,
    color: t.primaryTextColor || "#3d2f2b",
    fontFamily: bodyFont,
  };

  const tabWindowStyle: CSSProperties = {
    backgroundColor: hexToRgba(t.tabWindowBg || "#ffffff", tabWinOpacity),
    backgroundImage: isUrl(t.tabWindowBgImage)
      ? `linear-gradient(rgba(255,255,255,${1 - tabWinOpacity * 0.65}),rgba(255,255,255,${1 - tabWinOpacity * 0.65})),url("${encodeUrl(t.tabWindowBgImage!)}")`
      : undefined,
    backgroundSize: "cover",
    backgroundPosition: "center",
    borderColor: borderCol,
    borderWidth: flat ? 0 : borderW,
    borderStyle: borderLine,
    borderRadius: flat ? 0 : winRadius,
    color: t.primaryTextColor || "#3d2f2b",
    fontFamily: bodyFont,
  };

  if (clearBg) {
    for (const layer of [topWindowStyle, tabWindowStyle]) {
      layer.backgroundColor = "transparent";
      layer.backgroundImage = undefined;
    }
  }

  const fieldBoxStyle: CSSProperties = {
    backgroundColor: t.fieldBg || "#fdf2f4",
    borderColor: t.fieldBorderColor || "#9c8a85",
    borderWidth: t.fieldBorderWidth ?? 1.5,
    borderStyle: "solid",
    borderRadius: t.fieldRadius ?? 10,
    color: t.fieldTextColor || "#3d2f2b",
  };

  const photoShape = t.photoShape || "rounded-rect";
  const photoFrameStyle: CSSProperties = {
    backgroundColor: t.photoBg || "#f8eff1",
    borderColor: t.photoBorderColor || borderCol,
    borderWidth: t.photoBorderWidth ?? 1.5,
    borderStyle: "solid",
    borderRadius:
      photoShape === "circle"
        ? "9999px"
        : photoShape === "square"
        ? "2px"
        : photoShape === "arch"
        ? "9999px 9999px 16px 16px"
        : `${t.photoRadius ?? 16}px`,
    aspectRatio: `1 / ${photoShape === "circle" ? 1 : t.photoAspect ?? 1.18}`,
    boxShadow: t.photoShadow === false ? "none" : "inset 0 2px 4px rgba(0,0,0,0.06)",
  };

  const rowCardStyle: CSSProperties = {
    backgroundColor: hexToRgba(t.rowBg || "#ffffff", rowOpacity),
    borderColor: t.rowBorderColor || "#a89893",
    borderWidth: t.rowBorderWidth ?? 1.5,
    borderStyle: t.rowBorderStyle || "solid",
    borderRadius: t.rowRadius ?? 16,
    boxShadow: t.rowShadow ? "0 3px 8px rgba(0,0,0,0.08)" : undefined,
  };

  const btnStyle: CSSProperties = {
    backgroundColor: `var(--btn-bg, ${hexToRgba(t.buttonBg || "#fdf2f4", btnOpacity)})`,
    color: `var(--btn-text, ${t.buttonText || "#4a3b36"})`,
    borderColor: `var(--btn-border, ${t.buttonBorderColor || borderCol})`,
    borderWidth: 1.5,
    borderStyle: "solid",
    borderRadius: t.buttonRadius ?? 999,
  };

  const scriptChar = (t.scriptPrefix !== undefined ? t.scriptPrefix : p.name.trim().charAt(0)).trim();
  const topTitleWord = t.displayTitleTop ?? "GIS";
  const bottomTitleWord = t.displayTitleBottom ?? "Analyst";

  const photoW = compact ? t.photoWidthMobile ?? 112 : t.photoWidth ?? 195;
  const stackPhoto = compact && t.mobileSideBySide === false;
  const scalePx = (v: number | undefined, dflt: number) => Math.round(v ? (compact ? v * 0.72 : v) : dflt);
  const scriptPx = scalePx(t.scriptSize, compact ? 40 : 60);
  const titleTopPx = scalePx(t.displayTitleSize, compact ? 20 : 30);
  const titleBottomPx = Math.round(titleTopPx * 0.82);
  const emblemPx = compact ? 38 : 64;
  const rowTitlePx = t.rowTitleSize ?? (compact ? 14 : 16);
  const rowTextPx = t.rowTextSize ?? (compact ? 12 : 14);

  const showHeaderArt =
    (t.showScript !== false && !!scriptChar) ||
    (t.showDisplayTitle !== false && (!!topTitleWord || !!bottomTitleWord)) ||
    (t.emblemStyle || "star") !== "none";

  const fabHref = safeHref(t.fabHref) || contactHref;
  const showFab = t.showFab !== false && !!fabHref;
  const emptyMsg = (fallback: string) => t.emptyText?.trim() || fallback;

  const sortedExperience = sortAsc ? [...experience].reverse() : experience;
  const sortedEducation = sortAsc ? [...education].reverse() : education;
  const sortedCerts = sortAsc ? [...certs].reverse() : certs;

  const toggleRow = (key: string) =>
    setOpenRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  /** One entry row (experience / education / achievement) in the style of the reference rows */
  const renderRow = (
    key: string,
    r: { logoUrl?: string; initial: string; title: string; meta?: string; sub?: string; desc?: string }
  ) => {
    const open = expanded || openRows.has(key);
    const end = t.rowEnd || "checkbox";
    return (
      <div key={key} className={`transition hover:shadow-sm ${compact ? "p-3" : "px-4 py-3.5"}`} style={rowCardStyle}>
        <div className={`flex gap-3 ${compact ? "items-start" : "items-center"}`}>
          <OrgLogoBox logoUrl={r.logoUrl} initial={r.initial} t={t} compact={compact} />
          <div className="min-w-0 flex-1">
            <div className={compact ? "flex flex-col gap-0.5" : "flex items-center justify-between gap-3"}>
              <p
                className="min-w-0 truncate font-semibold"
                style={{ fontFamily: monoFont, color: t.primaryTextColor || "#3d2f2b", fontSize: rowTitlePx }}
              >
                {r.title}
              </p>
              {r.meta && (
                <p
                  className={`truncate ${compact ? "" : "max-w-[55%] shrink-0 text-right"}`}
                  style={{ fontFamily: monoFont, color: t.mutedTextColor || "#75635e", fontSize: rowTextPx }}
                >
                  {r.meta}
                </p>
              )}
            </div>
            {r.sub && (
              <p className="mt-0.5 font-medium" style={{ color: t.mutedTextColor || "#75635e", fontSize: rowTextPx }}>
                {r.sub}
              </p>
            )}
            {r.desc && (
              <p
                className={`mt-1.5 whitespace-pre-line leading-relaxed ${open ? "" : "line-clamp-2"}`}
                style={{ color: t.primaryTextColor || "#3d2f2b", fontSize: rowTextPx }}
              >
                {r.desc}
              </p>
            )}
          </div>
          {end === "checkbox" && (
            <button
              type="button"
              role="checkbox"
              aria-checked={open}
              aria-label={open ? "Hide details" : "Show details"}
              onClick={() => toggleRow(key)}
              className={`flex shrink-0 items-center justify-center transition hover:brightness-95 ${compact ? "h-8 w-8" : "h-10 w-10"}`}
              style={{
                backgroundColor: hexToRgba(t.rowBg || "#ffffff", 1),
                border: `${t.rowBorderWidth ?? 1.5}px ${t.rowBorderStyle || "solid"} ${t.rowBorderColor || "#a89893"}`,
                borderRadius: Math.min(12, t.rowRadius ?? 16),
                color: t.accentColor || "#57433c",
              }}
            >
              {open && (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 8.5 6.5 12 13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          )}
          {end === "chevron" && (
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? "Hide details" : "Show details"}
              onClick={() => toggleRow(key)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:bg-black/5"
              style={{ color: t.accentColor || "#57433c" }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden style={{ transform: open ? "rotate(180deg)" : undefined }}>
                <path d="M2.5 5 7 9.5 11.5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  };

  const buttonsBlock =
    t.showButtons !== false && ((p.contactLabel && contactHref) || links.length > 0) ? (
      <div className="flex flex-wrap gap-2 pt-1">
        {p.contactLabel && contactHref && (
          <a href={contactHref} className="px-4 py-1.5 text-xs font-semibold transition hover:brightness-95 sm:text-sm" style={btnStyle}>
            {p.contactLabel}
          </a>
        )}
        {links.map((l) => (
          <a
            key={l.label + l.href}
            href={l.href}
            className="px-3.5 py-1.5 text-xs font-medium transition hover:brightness-95 sm:text-sm"
            style={btnStyle}
            {...(/^https?:/i.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {l.label}
          </a>
        ))}
      </div>
    ) : null;

  const titleDot = (bg: string) => ({ backgroundColor: bg, border: `1.2px solid ${borderCol}` });

  return (
    <div ref={rootRef} className={`text-left ${flat ? "" : "space-y-4"}`}>
      {/* 1. TOP RETRO .EXE PROFILE CARD */}
      {on("top") && (
        <div className={`overflow-hidden ${clearBg ? "" : "backdrop-blur-sm"} ${winShadowCls}`} style={topWindowStyle}>
          {/* Window Title Bar (3 circles + centered title) */}
          {t.showTitleBar !== false && !flat && (
            <div
              className="flex h-10 items-center justify-between px-4"
              style={{
                backgroundColor: t.windowTitleBg || "#f2ece9",
                color: t.windowTitleColor || "#4a3b36",
                borderBottom: `${borderW}px ${borderLine} ${borderCol}`,
              }}
            >
              <div className="flex w-[54px] items-center gap-1.5">
                {(t.titleBarStyle || "dots") === "dots" && (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full" style={titleDot(t.accentColor || "#57433c")} />
                    <span className="h-3.5 w-3.5 rounded-full" style={titleDot("rgba(255,255,255,0.85)")} />
                    <span className="h-3.5 w-3.5 rounded-full" style={titleDot(t.fieldBg || "#fdf2f4")} />
                  </>
                )}
                {t.titleBarStyle === "mac" && (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: "#ff5f57", border: "1px solid rgba(0,0,0,0.12)" }} />
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: "#febc2e", border: "1px solid rgba(0,0,0,0.12)" }} />
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: "#28c840", border: "1px solid rgba(0,0,0,0.12)" }} />
                  </>
                )}
              </div>
              <span className="min-w-0 truncate px-2 text-xs font-medium tracking-tight sm:text-sm" style={{ fontFamily: monoFont }}>
                {t.windowTitle?.trim() || `${p.name || "Profile"}.exe`}
              </span>
              <span className="w-[54px]" />
            </div>
          )}

          {/* Main body: photo beside header + form fields (stays side by side on phones, like the reference) */}
          <div className={compact ? "p-3" : "p-6"}>
            <div
              className="flex"
              style={{
                flexDirection: stackPhoto ? "column" : t.photoPosition === "right" ? "row-reverse" : "row",
                alignItems: stackPhoto ? "stretch" : "center",
                gap: compact ? 12 : 24,
              }}
            >
              {/* Portrait frame */}
              <div
                className="shrink-0"
                style={stackPhoto ? { width: "100%", maxWidth: 210, marginInline: "auto" } : { width: photoW }}
              >
                <div className="w-full overflow-hidden" style={photoFrameStyle}>
                  {isUrl(p.photoUrl) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.photoUrl}
                      alt={p.name}
                      className="h-full w-full"
                      style={{
                        objectFit: t.photoFit || "cover",
                        objectPosition: `${t.photoFocusX ?? 50}% ${t.photoFocusY ?? 50}%`,
                      }}
                    />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-1 text-center"
                      style={{ color: t.accentColor || "#57433c" }}
                    >
                      <span className={compact ? "text-2xl font-bold" : "text-4xl font-bold"}>{initials || "✦"}</span>
                      <span className="text-[11px] opacity-60">{t.photoPlaceholder ?? "Upload Photo"}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Decorative header + form fields */}
              <div className={`min-w-0 flex-1 ${compact ? "space-y-2" : "space-y-3.5"}`}>
                {showHeaderArt && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {t.showScript !== false && scriptChar && (
                        <span
                          className="select-none leading-none"
                          style={{ fontFamily: scriptFont, color: t.accentColor || "#57433c", fontSize: scriptPx }}
                        >
                          {scriptChar}
                        </span>
                      )}
                      {t.showDisplayTitle !== false && (
                        <div className="min-w-0 leading-none" style={{ fontFamily: displayFont, color: t.accentColor || "#57433c" }}>
                          {topTitleWord && (
                            <div className="truncate font-black tracking-tight" style={{ fontSize: titleTopPx }}>
                              {topTitleWord}
                            </div>
                          )}
                          {bottomTitleWord && (
                            <div className="truncate font-extrabold tracking-tight" style={{ fontSize: titleBottomPx }}>
                              {bottomTitleWord}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <EmblemArt
                      style={t.emblemStyle || "star"}
                      color={t.emblemColor || t.accentColor || "#57433c"}
                      customUrl={t.emblemCustomUrl}
                      size={emblemPx}
                    />
                  </div>
                )}

                {t.showFields !== false && (
                  <>
                    {/* Field 1: Full Name */}
                    <div>
                      <label className="mb-1 block text-xs font-medium" style={{ color: t.fieldLabelColor || "#57433c" }}>
                        {t.field1Label || "Full Name"}
                      </label>
                      <div className={`truncate px-3.5 py-2 font-medium ${compact ? "text-sm" : "text-base"}`} style={fieldBoxStyle}>
                        {p.name || "Your Name"}
                      </div>
                    </div>

                    {/* Fields 2 & 3: Role / Focus + Location (side by side like the reference) */}
                    <div className="grid gap-2.5" style={{ gridTemplateColumns: tiny ? "1fr" : "1fr 1fr" }}>
                      <div className="min-w-0">
                        <label className="mb-1 block text-xs font-medium" style={{ color: t.fieldLabelColor || "#57433c" }}>
                          {t.field2Label || "Role / Focus"}
                        </label>
                        <div className="truncate px-3.5 py-2 text-xs font-medium sm:text-sm" style={fieldBoxStyle} title={p.headline}>
                          {p.headline || "GIS & Remote Sensing"}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <label className="mb-1 block text-xs font-medium" style={{ color: t.fieldLabelColor || "#57433c" }}>
                          {t.field3Label || "Location"}
                        </label>
                        <div
                          className="truncate px-3.5 py-2 text-xs font-medium sm:text-sm"
                          style={fieldBoxStyle}
                          title={t.field3Value || p.location}
                        >
                          {t.field3Value?.trim() || p.location || "Indonesia"}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {!compact && buttonsBlock}
              </div>
            </div>

            {compact && buttonsBlock && <div className="mt-3">{buttonsBlock}</div>}
          </div>
        </div>
      )}

      {/* 2. LOWER FOLDER-TABBED RETRO WINDOW (Experience, Education, Achievements, Skills, etc.) */}
      {availableTabs.length > 0 && (
        <div className={`relative overflow-hidden ${clearBg ? "" : "backdrop-blur-sm"} ${winShadowCls}`} style={tabWindowStyle}>
          {/* Folder tab strip + expand toggle. Hidden in a pop-up with one tab: the pop-up title is enough */}
          {!(embedded && availableTabs.length === 1) && (
          <div
            className={`flex items-end justify-between gap-2 pt-2.5 ${compact ? "px-2" : "px-5"}`}
            style={{
              backgroundColor: t.tabBarBg || "#f6f1ef",
              borderBottom: `${borderW}px ${borderLine} ${borderCol}`,
            }}
          >
            <div className="no-scrollbar flex min-w-0 flex-1 items-end gap-1 overflow-x-auto">
              {availableTabs.map((tb) => {
                const isActive = currentTab === tb.key;
                const r = t.tabRadius ?? 12;
                return (
                  <button
                    key={tb.key}
                    type="button"
                    onClick={() => setActiveTab(tb.key)}
                    style={{
                      borderRadius: `${r}px ${r}px 0 0`,
                      fontFamily: headingFont,
                      ...(isActive
                        ? {
                            backgroundColor: t.tabActiveBg || "#ffffff",
                            color: t.tabActiveText || "#3d2f2b",
                            borderColor: borderCol,
                            borderTopWidth: borderW,
                            borderLeftWidth: borderW,
                            borderRightWidth: borderW,
                            borderStyle: borderLine,
                            marginBottom: `-${borderW}px`,
                          }
                        : { color: t.tabInactiveText || "#6e5c57" }),
                    }}
                    className={`shrink-0 py-2 text-xs font-medium transition ${compact ? "px-3" : "px-5 text-sm"} ${
                      isActive ? "font-semibold" : "hover:opacity-80"
                    }`}
                  >
                    {tb.label}
                  </button>
                );
              })}
            </div>

            {t.showExpandButton !== false && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Compact view" : "Expand details"}
                aria-pressed={expanded}
                className="mb-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-black/5"
                style={{ color: t.accentColor || "#57433c" }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                  {expanded ? (
                    <path d="M9.5 6.5 14 2M9.5 6.5V3.5M9.5 6.5h3M6.5 9.5 2 14M6.5 9.5v3M6.5 9.5h-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <path d="M10 2h4v4M6 14H2v-4M14 2 9.5 6.5M2 14l4.5-4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                </svg>
              </button>
            )}
          </div>
          )}

          {/* Tab body */}
          <div className={compact ? "p-3" : "p-6"} style={showFab ? { paddingBottom: 64 } : undefined}>
            {/* Sub-header: tab title + sort pill */}
            <div className={`flex items-center gap-2 ${embedded ? "justify-end [&:not(:empty)]:mb-4" : "mb-4 justify-between"}`}>
              {!embedded && (
              <h3
                className={`font-bold tracking-tight ${compact ? "text-xl" : "text-2xl"}`}
                style={{ fontFamily: headingFont, color: t.primaryTextColor || "#3d2f2b" }}
              >
                {availableTabs.find((tb) => tb.key === currentTab)?.label || "Details"}
              </h3>
              )}

              {t.showSortPill !== false &&
                (currentTab === "experience" || currentTab === "education" || currentTab === "certifications") && (
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="px-4 py-1 text-xs font-medium transition hover:brightness-95 sm:text-sm"
                    style={{
                      backgroundColor: `var(--pill-bg, ${t.filterPillBg || "#e3e8ff"})`,
                      color: `var(--pill-text, ${t.filterPillText || "#3d2f2b"})`,
                      borderColor: `var(--pill-border, ${borderCol})`,
                      borderWidth: 1.5,
                      borderStyle: "solid",
                      borderRadius: 999,
                    }}
                  >
                    {sortAsc ? t.sortPillOldest || "Oldest" : t.sortPillNewest || "Newest"}
                  </button>
                )}
            </div>

            {/* TAB: EXPERIENCE */}
            {currentTab === "experience" && (
              <div className="flex flex-col" style={{ gap: t.rowGap ?? 12 }}>
                {sortedExperience.length > 0 ? (
                  sortedExperience.map((e, i) =>
                    renderRow(`exp-${i}`, {
                      logoUrl: e.logoUrl,
                      initial: e.org || e.title,
                      title: e.title,
                      meta: [e.org, e.period].filter(Boolean).join(" · "),
                      sub: e.location,
                      desc: e.description,
                    })
                  )
                ) : (
                  <p className="text-sm opacity-65">{emptyMsg("No experience entries yet. Add them in Admin → Profile.")}</p>
                )}
              </div>
            )}

            {/* TAB: EDUCATION */}
            {currentTab === "education" && (
              <div className="flex flex-col" style={{ gap: t.rowGap ?? 12 }}>
                {sortedEducation.length > 0 ? (
                  sortedEducation.map((e, i) =>
                    renderRow(`edu-${i}`, {
                      logoUrl: e.logoUrl,
                      initial: e.school,
                      title: e.school,
                      meta: e.period,
                      sub: e.degree,
                      desc: e.description,
                    })
                  )
                ) : (
                  <p className="text-sm opacity-65">{emptyMsg("No education entries yet. Add them in Admin → Profile.")}</p>
                )}
              </div>
            )}

            {/* TAB: ACHIEVEMENTS & CERTIFICATIONS */}
            {currentTab === "certifications" && (
              <div className="flex flex-col" style={{ gap: t.rowGap ?? 12 }}>
                {sortedCerts.length > 0 ? (
                  sortedCerts.map((c, i) =>
                    renderRow(`cert-${i}`, {
                      logoUrl: c.logoUrl,
                      initial: c.issuer || c.name,
                      title: c.name,
                      meta: [c.issuer, c.year].filter(Boolean).join(" · "),
                      desc: c.description,
                    })
                  )
                ) : (
                  <p className="text-sm opacity-65">{emptyMsg("No achievements or certifications yet. Add them in Admin → Profile.")}</p>
                )}
              </div>
            )}

            {/* TAB: SKILLS */}
            {currentTab === "skills" && (
              <div className="flex flex-wrap gap-2">
                {skills.length > 0 ? (
                  skills.map((s) => (
                    <span key={s} className="px-3.5 py-1.5 text-xs font-medium sm:text-sm" style={{ ...fieldBoxStyle, fontFamily: monoFont }}>
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-sm opacity-65">{emptyMsg("No skills listed yet.")}</p>
                )}
              </div>
            )}

            {/* TAB: ABOUT */}
            {currentTab === "about" && p.about?.trim() && (
              <div className="rounded-xl p-4" style={rowCardStyle}>
                <div className="md text-sm leading-relaxed">
                  <ReactMarkdown>{p.about}</ReactMarkdown>
                </div>
              </div>
            )}

            {/* TAB: LANGUAGES */}
            {currentTab === "languages" && (
              <div className="space-y-2">
                {languages.map((l) => (
                  <div key={l} className="flex items-center gap-3 p-3" style={rowCardStyle}>
                    <OrgLogoBox initial={l} t={t} compact={compact} />
                    <span className="text-sm font-medium" style={{ fontFamily: monoFont }}>
                      {l}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: WEBMAPS */}
            {currentTab === "webmaps" && (
              <div className="space-y-3">
                {activeWebMap ? (
                  <div className="overflow-hidden rounded-xl border" style={{ borderColor: borderCol }}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveWebMap(null)}
                          className="px-3 py-1 text-xs font-medium"
                          style={btnStyle}
                        >
                          &larr; All WebMaps
                        </button>
                        <span className="truncate text-sm font-semibold">{activeWebMap.title}</span>
                      </div>
                      <a
                        href={activeWebMap.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 text-xs font-medium"
                        style={btnStyle}
                      >
                        Open in new page ↗
                      </a>
                    </div>
                    <div className="h-[60vh] min-h-[400px] w-full bg-slate-100">
                      <iframe
                        src={activeWebMap.url}
                        title={activeWebMap.title}
                        className="h-full w-full border-0"
                        allow="geolocation; fullscreen"
                      />
                    </div>
                  </div>
                ) : (
                  <div className={`grid gap-3 ${compact ? "grid-cols-1" : "grid-cols-2"}`}>
                    {webmaps.map((wm) => (
                      <div key={wm.id} className="flex flex-col overflow-hidden p-3.5" style={rowCardStyle}>
                        {isUrl(wm.thumbnailUrl) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={wm.thumbnailUrl} alt={wm.title} className="mb-2.5 h-32 w-full rounded-lg object-cover" />
                        )}
                        <h4 className="font-semibold" style={{ fontFamily: monoFont }}>{wm.title}</h4>
                        {wm.summary && <p className="mt-1 line-clamp-2 text-xs opacity-75">{wm.summary}</p>}
                        <div className="mt-3 flex flex-wrap gap-2 pt-2">
                          {wm.displayMode === "embed" && (
                            <button
                              type="button"
                              onClick={() => setActiveWebMap(wm)}
                              className="px-3 py-1 text-xs font-medium"
                              style={btnStyle}
                            >
                              Run here
                            </button>
                          )}
                          <a
                            href={wm.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 text-xs font-medium"
                            style={btnStyle}
                          >
                            Open ↗
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: ARTICLES */}
            {currentTab === "articles" && (
              <div className="space-y-3">
                {openArticle ? (
                  <div className="p-5" style={rowCardStyle}>
                    <button
                      type="button"
                      onClick={() => setOpenArticle(null)}
                      className="mb-4 px-3 py-1 text-xs font-medium"
                      style={btnStyle}
                    >
                      &larr; All articles
                    </button>
                    {isUrl(openArticle.coverUrl) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={openArticle.coverUrl} alt={openArticle.title} className="mb-4 max-h-64 w-full rounded-xl object-cover" />
                    )}
                    <h2 className="text-xl font-bold">{openArticle.title}</h2>
                    {openArticle.subtitle && <p className="mt-1 text-sm opacity-75">{openArticle.subtitle}</p>}
                    {isUrl(openArticle.url) && (
                      <a
                        href={openArticle.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-block px-3 py-1 text-xs font-medium"
                        style={btnStyle}
                      >
                        Open in new page ↗
                      </a>
                    )}
                    {openArticle.body.trim() ? (
                      <div className="md mt-4 break-words text-sm leading-relaxed [&_img]:h-auto [&_img]:max-w-full [&_p]:my-3 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:pl-3 [&_blockquote]:opacity-80 [&_h1]:mb-2 [&_h1]:mt-5 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-800 [&_pre]:p-3 [&_pre]:text-slate-100">
                        <ReactMarkdown>{openArticle.body}</ReactMarkdown>
                      </div>
                    ) : isUrl(openArticle.url) && openArticle.embeddable ? (
                      <iframe
                        src={openArticle.url}
                        title={openArticle.title}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                        className="mt-4 h-[60vh] min-h-[400px] w-full rounded-lg border bg-white"
                      />
                    ) : isUrl(openArticle.url) ? (
                      <p className="mt-4 text-sm opacity-75">The full article is on its original site. Use the button to read it.</p>
                    ) : null}
                  </div>
                ) : (
                  <div className={`grid gap-3 ${compact ? "grid-cols-1" : "grid-cols-2"}`}>
                    {articles.map((art) => (
                      <div key={art.id} className="flex flex-col overflow-hidden p-4 transition hover:shadow-sm" style={rowCardStyle}>
                      <button type="button" onClick={() => setOpenArticle(art)} className="flex flex-col text-left">
                        {isUrl(art.coverUrl) && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={art.coverUrl} alt={art.title} className="mb-2.5 h-32 w-full rounded-lg object-cover" />
                        )}
                        <h4 className="font-semibold" style={{ fontFamily: monoFont }}>{art.title}</h4>
                        {art.subtitle && <p className="mt-1 line-clamp-2 text-xs opacity-75">{art.subtitle}</p>}
                        <span className="mt-2 text-xs font-semibold underline">{art.url ? "Read here" : "Read note"} &rarr;</span>
                      </button>
                      {isUrl(art.url) && (
                        <a href={art.url} target="_blank" rel="noopener noreferrer" className="mt-2 self-start text-xs font-semibold underline">
                          Open in new page ↗
                        </a>
                      )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: CARTO ALBUMS */}
            {currentTab === "gallery" && (
              <div>
                {albumCategories.length > 0 && (
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {["All", ...albumCategories].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAlbumCat(cat)}
                        className="px-3 py-1 text-xs font-medium transition"
                        style={
                          albumCat === cat
                            ? {
                                backgroundColor: `var(--pill-bg, ${t.filterPillBg || "#e3e8ff"})`,
                                color: `var(--pill-text, ${t.filterPillText || "#3d2f2b"})`,
                                borderColor: `var(--pill-border, ${borderCol})`,
                                borderWidth: 1.5,
                                borderStyle: "solid",
                                borderRadius: 999,
                              }
                            : btnStyle
                        }
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
                <div className={`grid gap-4 ${compact ? "grid-cols-1" : "grid-cols-2"}`}>
                  {filteredGallery.map((g, idx) => (
                    <figure key={g.url + idx} className="flex flex-col overflow-hidden" style={rowCardStyle}>
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100/70 text-left"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={g.url}
                          alt={g.alt ?? g.title ?? ""}
                          loading="lazy"
                          className="h-full w-full object-contain p-1.5 transition duration-300 hover:scale-[1.03]"
                        />
                      </button>
                      <figcaption className="p-3">
                        <p className="text-sm font-semibold" style={{ fontFamily: monoFont }}>
                          {g.title || g.alt || `Map plate ${idx + 1}`}
                        </p>
                        {g.caption && <p className="mt-1 text-xs leading-relaxed opacity-75">{g.caption}</p>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Floating action button (like the "+" in the reference) */}
          {showFab && (
            <a
              href={fabHref}
              title={p.contactLabel || "Contact"}
              aria-label={p.contactLabel || "Contact"}
              className="absolute bottom-3 right-3 flex h-10 min-w-[2.5rem] items-center justify-center px-3 text-lg font-semibold leading-none shadow-sm transition hover:brightness-95"
              style={{
                backgroundColor: `var(--btn-bg, ${hexToRgba(t.fabBg || t.buttonBg || "#fdf2f4", btnOpacity)})`,
                color: `var(--btn-text, ${t.fabText || t.buttonText || "#4a3b36"})`,
                border: `1.5px solid var(--btn-border, ${t.buttonBorderColor || borderCol})`,
                borderRadius: Math.min(t.buttonRadius ?? 999, 14),
              }}
              {...(fabHref && /^https?:/i.test(fabHref) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {t.fabLabel || "+"}
            </a>
          )}
        </div>
      )}

      {lightboxIdx !== null && (
        <CartoLightbox
          items={filteredGallery}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onNav={(next) => setLightboxIdx(next)}
        />
      )}
    </div>
  );
}
