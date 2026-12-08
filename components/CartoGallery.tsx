"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
// These types are declared here so this file builds on its own,
// even if lib/siteSettings.ts does not export CartoItem / Desktop.
export type CartoItem = {
  id: string;
  title: string;
  imageUrl: string;
  category?: string;
  region?: string;
  date?: string;
  description?: string;
  tools?: string; // comma separated
  published?: boolean;
};

type LightboxCfg = {
  backdropColor: string;
  cardBg: string;
  textColor: string;
  accentColor: string;
  radius: number;
  showTools: boolean;
  showDate: boolean;
  showRegion: boolean;
  enableZoom: boolean;
};

const DEFAULT_LB: LightboxCfg = {
  backdropColor: "rgba(15, 23, 42, 0.88)",
  cardBg: "#ffffff",
  textColor: "#0f172a",
  accentColor: "#2563eb",
  radius: 12,
  showTools: true,
  showDate: true,
  showRegion: true,
  enableZoom: true,
};

export default function CartoGallery({
  items,
  lightboxStyle,
}: {
  items: CartoItem[];
  lightboxStyle?: Partial<LightboxCfg>;
}) {
  const lb: LightboxCfg = { ...DEFAULT_LB, ...(lightboxStyle ?? {}) };
  const published = items.filter((it) => it.published !== false && /^https?:\/\//.test(it.imageUrl));
  const [cat, setCat] = useState<string>("All");
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const categories = Array.from(new Set(published.map((it) => it.category?.trim()).filter(Boolean))) as string[];
  const filtered = cat === "All" ? published : published.filter((it) => it.category?.trim() === cat);
  const active = activeIdx !== null ? filtered[activeIdx] ?? null : null;

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [activeIdx]);

  useEffect(() => {
    if (activeIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIdx(null);
      if (e.key === "ArrowRight") setActiveIdx((i) => (i === null ? null : (i + 1) % filtered.length));
      if (e.key === "ArrowLeft") setActiveIdx((i) => (i === null ? null : (i - 1 + filtered.length) % filtered.length));
      if (lb.enableZoom && (e.key === "+" || e.key === "=")) setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
      if (lb.enableZoom && e.key === "-") setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx, filtered.length, lb.enableZoom]);

  if (published.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
        No cartography plates yet. Add them in the admin under <strong>Cartography</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {["All", ...categories].map((c) => {
            const count = c === "All" ? published.length : published.filter((it) => it.category?.trim() === c).length;
            const on = cat === c;
            return (
              <button
                key={c}
                onClick={() => {
                  setCat(c);
                  setActiveIdx(null);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  on ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {c} ({count})
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item, idx) => (
          <article
            key={item.id}
            onClick={() => setActiveIdx(idx)}
            className="group cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.title}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              {lb.enableZoom && (
                <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                  Click to zoom
                </span>
              )}
              {item.category && (
                <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-800 shadow-sm">
                  {item.category}
                </span>
              )}
            </div>
            <div className="space-y-1 p-3.5">
              <h3 className="font-semibold leading-snug text-slate-900">{item.title}</h3>
              {(item.region || item.date) && (
                <p className="text-xs text-slate-500">
                  {[item.region, item.date].filter(Boolean).join(" · ")}
                </p>
              )}
              {item.description && (
                <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">{item.description}</p>
              )}
              {item.tools && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {item.tools.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Customizable Lightbox / Zoom Modal */}
      {active && activeIdx !== null && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-6"
          style={{ backgroundColor: lb.backdropColor }}
          onClick={() => setActiveIdx(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden shadow-2xl"
            style={{
              backgroundColor: lb.cardBg,
              color: lb.textColor,
              borderRadius: lb.radius,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top bar */}
            <div className="flex items-center justify-between border-b border-black/10 px-4 py-2.5">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-bold sm:text-base">{active.title}</h4>
                <p className="text-xs opacity-70">
                  {activeIdx + 1} / {filtered.length}
                  {lb.showRegion && active.region ? ` · ${active.region}` : ""}
                  {lb.showDate && active.date ? ` · ${active.date}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {lb.enableZoom && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom((z) => {
                          const nz = Math.max(1, +(z - 0.5).toFixed(2));
                          if (nz === 1) setPan({ x: 0, y: 0 });
                          return nz;
                        });
                      }}
                      className="rounded border border-black/15 px-2 py-1 text-xs font-medium hover:bg-black/5"
                      title="Zoom out (-)"
                    >
                      &minus;
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        setPan({ x: 0, y: 0 });
                      }}
                      className="rounded border border-black/15 px-2 py-1 text-xs font-medium hover:bg-black/5"
                      title="Reset zoom"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)))}
                      className="rounded border border-black/15 px-2 py-1 text-xs font-medium hover:bg-black/5"
                      title="Zoom in (+)"
                    >
                      +
                    </button>
                  </>
                )}
                <a
                  href={active.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-black/15 px-2.5 py-1 text-xs font-medium hover:bg-black/5"
                >
                  Open full PNG
                </a>
                <button
                  type="button"
                  onClick={() => setActiveIdx(null)}
                  className="ml-1 rounded-full px-2.5 py-1 text-sm font-bold hover:bg-black/10"
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Zoomable Image Stage */}
            <div
              className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden bg-black/90 select-none"
              style={{ cursor: zoom > 1 ? (dragging ? "grabbing" : "grab") : lb.enableZoom ? "zoom-in" : "default" }}
              onWheel={(e) => {
                if (!lb.enableZoom) return;
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.25 : -0.25;
                setZoom((z) => {
                  const nz = Math.min(4, Math.max(1, +(z + delta).toFixed(2)));
                  if (nz === 1) setPan({ x: 0, y: 0 });
                  return nz;
                });
              }}
              onDoubleClick={() => {
                if (!lb.enableZoom) return;
                if (zoom > 1) {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                } else {
                  setZoom(2.25);
                }
              }}
              onPointerDown={(e) => {
                if (zoom <= 1) return;
                setDragging({ sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y });
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!dragging) return;
                setPan({ x: dragging.ox + (e.clientX - dragging.sx), y: dragging.oy + (e.clientY - dragging.sy) });
              }}
              onPointerUp={() => setDragging(null)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.imageUrl}
                alt={active.title}
                draggable={false}
                className="max-h-[58vh] w-auto max-w-full object-contain transition-transform duration-100"
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              />

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIdx((activeIdx - 1 + filtered.length) % filtered.length);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1.5 text-sm font-bold text-slate-900 shadow hover:bg-white"
                    aria-label="Previous"
                  >
                    &larr;
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIdx((activeIdx + 1) % filtered.length);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-3 py-1.5 text-sm font-bold text-slate-900 shadow hover:bg-white"
                    aria-label="Next"
                  >
                    &rarr;
                  </button>
                </>
              )}
            </div>

            {/* Description & Metadata Below Image */}
            <div className="max-h-44 overflow-y-auto border-t border-black/10 p-4 text-sm">
              {active.description ? (
                <div className="md leading-relaxed">
                  <ReactMarkdown>{active.description}</ReactMarkdown>
                </div>
              ) : (
                <p className="opacity-60">No description provided for this plate.</p>
              )}

              {lb.showTools && active.tools && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {active.tools.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                    <span
                      key={t}
                      className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                      style={{ backgroundColor: lb.accentColor }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
