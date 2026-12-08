"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import {
  mergeSettings,
  newProfile,
  type ArticleItem,
  type SectionImage,
  type SiteSettings,
  type WebMapLinkItem,
} from "@/lib/siteSettings";
import type { Project } from "@/lib/types";

export default function AdminHome() {
  const session = useAdminSession();
  const [tab, setTab] = useState<"projects" | "webmaps" | "articles" | "cartography">("projects");
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  const load = useCallback(async () => {
    const [{ data: projData }, { data: siteRow }] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("site_settings").select("data").eq("id", "main").maybeSingle(),
    ]);
    setProjects((projData ?? []) as Project[]);
    setSettings(mergeSettings(siteRow?.data));
  }, []);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  if (!session || !settings) return <p className="p-6 text-slate-500">Loading...</p>;

  const primaryProfileSec =
    settings.sections.find((s) => s.type === "profile" && !s.sourceId) ??
    settings.sections.find((s) => s.type === "profile");

  const webmaps: WebMapLinkItem[] = primaryProfileSec?.profile?.webmaps ?? [];
  const articles: ArticleItem[] = primaryProfileSec?.profile?.articles ?? [];
  const cartoItems: SectionImage[] = primaryProfileSec?.profile?.gallery ?? [];

  async function saveSettings(next: SiteSettings) {
    setSettings(next);
    await supabase
      .from("site_settings")
      .upsert({ id: "main", data: next, updated_at: new Date().toISOString() });
  }

  async function togglePublish(p: Project) {
    await supabase.from("projects").update({ published: !p.published }).eq("id", p.id);
    load();
  }

  async function removeProject(p: Project) {
    if (!confirm(`Delete "${p.title}" and its layers?`)) return;
    await supabase.from("projects").delete().eq("id", p.id);
    load();
  }

  async function removeWebMap(wm: WebMapLinkItem) {
    if (!confirm(`Delete webmap "${wm.title}"?`)) return;
    if (wm.projectId) {
      await supabase.from("projects").delete().eq("id", wm.projectId);
    }
    if (primaryProfileSec && settings) {
      const nextWebmaps = webmaps.filter((w) => w.id !== wm.id);
      const nextSections = settings.sections.map((s) =>
        s.id === primaryProfileSec.id
          ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), webmaps: nextWebmaps } }
          : s
      );
      await saveSettings({ ...settings, sections: nextSections });
    }
    load();
  }

  async function removeArticle(art: ArticleItem) {
    if (!confirm(`Delete article "${art.title}"?`)) return;
    if (!primaryProfileSec || !settings) return;
    const nextArticles = articles.filter((a) => a.id !== art.id);
    const nextSections = settings.sections.map((s) =>
      s.id === primaryProfileSec.id
        ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), articles: nextArticles } }
        : s
    );
    await saveSettings({ ...settings, sections: nextSections });
  }

  async function removeCarto(idx: number, title: string) {
    if (!confirm(`Delete cartography "${title}"?`)) return;
    if (!primaryProfileSec || !settings) return;
    const nextGallery = cartoItems.filter((_, j) => j !== idx);
    const nextSections = settings.sections.map((s) =>
      s.id === primaryProfileSec.id
        ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), gallery: nextGallery } }
        : s
    );
    await saveSettings({ ...settings, sections: nextSections });
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Admin Workbench</h1>
          <p className="text-xs text-slate-500">
            Manage interactive GIS projects, GEE/ArcGIS webmap links, articles, cartography albums &amp; macOS desktop layout
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/new" className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
            + New project
          </Link>
          <Link href="/admin/webmaps/new" className="rounded-lg bg-cyan-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-cyan-700">
            + New webmap
          </Link>
          <Link href="/admin/articles/new" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700">
            + New article
          </Link>
          <Link href="/admin/cartography/new" className="rounded-lg bg-pink-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-pink-700">
            + New cartography
          </Link>
          <Link href="/admin/site" className="rounded-lg border bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-50">
            Landing page
          </Link>
          <button className="rounded-lg border px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>

      {/* 4 Content Switcher Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        <button
          onClick={() => setTab("projects")}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "projects" ? "bg-blue-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Projects ({projects.length})
        </button>
        <button
          onClick={() => setTab("webmaps")}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "webmaps" ? "bg-cyan-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Webmaps ({webmaps.length})
        </button>
        <button
          onClick={() => setTab("articles")}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "articles" ? "bg-emerald-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Articles ({articles.length})
        </button>
        <button
          onClick={() => setTab("cartography")}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "cartography" ? "bg-pink-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Cartography ({cartoItems.length})
        </button>
      </div>

      {/* Tab 1: Projects */}
      {tab === "projects" && (
        <div className="space-y-2">
          {projects.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.title}</p>
                <p className="text-xs text-slate-500">/{p.slug} &middot; {p.published ? "Published" : "Draft"}</p>
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <button onClick={() => togglePublish(p)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                  {p.published ? "Unpublish" : "Publish"}
                </button>
                <button onClick={() => removeProject(p)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
          {projects.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No projects yet. Click <strong>+ New project</strong> above to create one.
            </p>
          )}
        </div>
      )}

      {/* Tab 2: Webmaps (GEE / ArcGIS Online / Custom WebGIS links) */}
      {tab === "webmaps" && (
        <div className="space-y-2">
          {webmaps.map((wm) => (
            <div key={wm.id} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex min-w-0 items-center gap-3">
                {wm.thumbnailUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={wm.thumbnailUrl} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{wm.title}</p>
                    <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-medium text-cyan-700">
                      {wm.displayMode === "embed" ? "Embedded + New Page" : "New Page"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500">{wm.url}</p>
                  <p className="truncate text-[11px] text-slate-400">
                    {[wm.platform, wm.category, wm.projectId ? "Linked to My Portfolio" : "Landing page only"].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <a
                  href={wm.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border px-2.5 py-1 hover:bg-slate-50"
                >
                  Open
                </a>
                <button onClick={() => removeWebMap(wm)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
          {webmaps.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No webmap links yet. Click <strong>+ New webmap</strong> above to add a Google Earth Engine, ArcGIS Online, or custom WebGIS link.
            </p>
          )}
        </div>
      )}

      {/* Tab 3: Articles */}
      {tab === "articles" && (
        <div className="space-y-2">
          {articles.map((art) => (
            <div key={art.id} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex min-w-0 items-center gap-3">
                {art.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={art.coverUrl} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                )}
                <div className="min-w-0">
                  <p className="truncate font-medium">{art.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {[art.category, art.date, art.subtitle].filter(Boolean).join(" · ") || "Connected to my articles window"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <button onClick={() => removeArticle(art)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
          {articles.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No articles yet. Click <strong>+ New article</strong> above—it connects automatically to your <em>my articles</em> window on the landing page.
            </p>
          )}
        </div>
      )}

      {/* Tab 4: Cartography */}
      {tab === "cartography" && (
        <div className="space-y-2">
          {cartoItems.map((item, idx) => (
            <div key={item.url + idx} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
              <div className="flex min-w-0 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" className="h-14 w-14 shrink-0 rounded bg-slate-100 object-contain" />
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.title || item.alt || `Map plate ${idx + 1}`}</p>
                  <p className="truncate text-xs text-slate-500">
                    {[item.category, item.tools, item.year].filter(Boolean).join(" · ")}
                  </p>
                  {item.caption && <p className="truncate text-xs text-slate-400">{item.caption}</p>}
                </div>
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <button
                  onClick={() => removeCarto(idx, item.title || item.alt || `Map plate ${idx + 1}`)}
                  className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {cartoItems.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No cartography plates yet. Click <strong>+ New cartography</strong> above—it connects automatically to your <em>carto albums</em> window on the landing page.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
