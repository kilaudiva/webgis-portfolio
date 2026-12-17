"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Project } from "@/lib/types";
import type { AlbumLook } from "@/lib/albumLook";

const catOf = (p: Project) => p.category?.trim() || "Other";

function fallbackBg(title: string) {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${h} 60% 35%), hsl(${(h + 50) % 360} 65% 50%))`;
}

/** `look` = draw in the Carto Albums style (used inside desktop popups) */
export default function Gallery({ projects, look }: { projects: Project[]; look?: AlbumLook }) {
  const [active, setActive] = useState("All");

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    projects.forEach((p) => m.set(catOf(p), (m.get(catOf(p)) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [projects]);

  const shown = active === "All" ? projects : projects.filter((p) => catOf(p) === active);

  const chip = (label: string, count: number) => (
    <button
      key={label}
      onClick={() => setActive(label)}
      className={
        look
          ? "shrink-0 whitespace-nowrap px-3 py-1 text-xs font-medium transition"
          : `shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition ${
              active === label
                ? "border border-[var(--pill-border,#0f172a)] bg-[var(--pill-bg,#0f172a)] text-[var(--pill-text,#fff)]"
                : "border border-[var(--btn-border,#cbd5e1)] bg-[var(--btn-bg,#fff)] text-[var(--btn-text,#334155)] hover:brightness-95"
            }`
      }
      style={look ? (active === label ? look.activePill : look.button) : undefined}
    >
      {label} {!look && <span className="opacity-60">{count}</span>}
    </button>
  );

  return (
    <div>
      {categories.length > 1 && (
        <div className={look ? "mb-4 flex flex-wrap gap-1.5" : "-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-2"}>
          {chip("All", projects.length)}
          {categories.map(([c, n]) => chip(c, n))}
        </div>
      )}

      <div className={look ? "grid gap-4 sm:grid-cols-2" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
        {shown.map((p) => (
          <Link
            key={p.id}
            href={p.external_url && p.embed_mode === "link" ? p.external_url : `/projects/${p.slug}`}
            {...(p.external_url && p.embed_mode === "link" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={
              look
                ? "group flex flex-col overflow-hidden transition hover:shadow-sm"
                : "group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl"
            }
            style={look?.card}
          >
            <div className="relative aspect-[16/10] overflow-hidden">
              {p.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.thumbnail_url}
                  alt={p.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center text-5xl font-bold text-white/80"
                  style={{ background: fallbackBg(p.title) }}
                >
                  {p.title.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-x-3 top-3 flex items-start gap-2">
              <span
                className="min-w-0 truncate rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-800 backdrop-blur"
                style={look?.button}
              >
                {catOf(p)}
              </span>
              {p.external_url && (
                <span
                  className="ml-auto shrink-0 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-white"
                  style={look?.activePill}
                >
                  Web app &#8599;
                </span>
              )}
              </div>
            </div>

            <div className="flex flex-1 flex-col p-4">
              <h3 className={look ? "text-sm font-semibold" : "font-semibold leading-snug"} style={look && { fontFamily: look.mono }}>
                {p.title}
              </h3>
              {p.summary && <p className={look ? "mt-1 line-clamp-3 text-xs leading-relaxed opacity-75" : "mt-1.5 line-clamp-3 text-sm text-slate-600"}>{p.summary}</p>}
              <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                <div className="flex flex-wrap gap-1">
                  {(p.tools ?? []).slice(0, 3).map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t}</span>
                  ))}
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {new Date(p.created_at).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" })}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {shown.length === 0 && <p className="py-10 text-center text-slate-500">No projects in this category yet.</p>}
    </div>
  );
}
