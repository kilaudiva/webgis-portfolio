"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import { uploadPublic } from "@/lib/upload";
import {
  mergeSettings,
  newProfile,
  type ArticleItem,
  type SectionImage,
  type SiteSettings,
  type WebMapLinkItem,
} from "@/lib/siteSettings";
import type { Project } from "@/lib/types";

const input = "w-full rounded border px-2.5 py-1.5 text-sm";

function sortByOrder<T extends { id: string }>(items: T[], order?: string[]): T[] {
  if (!order || !order.length) return items;
  const idxMap = new Map(order.map((id, i) => [id, i]));
  return [...items].sort((a, b) => {
    const ia = idxMap.has(a.id) ? idxMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const ib = idxMap.has(b.id) ? idxMap.get(b.id)! : Number.MAX_SAFE_INTEGER;
    return ia - ib;
  });
}

export default function AdminHome() {
  const session = useAdminSession();
  const [tab, setTab] = useState<"projects" | "webmaps" | "articles" | "cartography">("projects");
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [status, setStatus] = useState("");
  const [savingOrder, setSavingOrder] = useState(false);

  // Inline edit state for Projects
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projDraft, setProjDraft] = useState<{
    title: string;
    slug: string;
    summary: string;
    category: string;
    toolsText: string;
    externalUrl: string;
    published: boolean;
  }>({
    title: "",
    slug: "",
    summary: "",
    category: "",
    toolsText: "",
    externalUrl: "",
    published: true,
  });
  const [savingProj, setSavingProj] = useState(false);

  // Inline edit state for Webmaps
  const [editingWmId, setEditingWmId] = useState<string | null>(null);
  const [wmDraft, setWmDraft] = useState<WebMapLinkItem | null>(null);

  // Inline edit state for Cartography
  const [editingCartoIdx, setEditingCartoIdx] = useState<number | null>(null);
  const [cartoDraft, setCartoDraft] = useState<SectionImage | null>(null);

  const load = useCallback(async () => {
    const [{ data: projData }, { data: siteRow }] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("site_settings").select("data").eq("id", "main").maybeSingle(),
    ]);
    const merged = mergeSettings(siteRow?.data);
    const loadedProjects = sortByOrder((projData ?? []) as Project[], merged.projectOrder);
    setProjects(loadedProjects);
    setSettings(merged);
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

  async function persistSettings(next: SiteSettings, message?: string) {
    setSettings(next);
    setSavingOrder(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "main", data: next, updated_at: new Date().toISOString() });
    setSavingOrder(false);
    if (error) {
      setStatus(`Save failed: ${error.message}`);
    } else if (message) {
      setStatus(message);
    }
  }

  function updatePrimaryProfile(updater: (cur: ReturnType<typeof newProfile>) => ReturnType<typeof newProfile>, msg?: string) {
    if (!primaryProfileSec) return;
    const nextSections = settings!.sections.map((s) => {
      if (s.id !== primaryProfileSec.id) return s;
      const base = { ...newProfile(), ...(s.profile ?? {}) };
      return { ...s, profile: updater(base) };
    });
    return persistSettings({ ...settings!, sections: nextSections }, msg);
  }

  // ---------------- PROJECTS: Edit & Reorder ----------------
  function startEditProject(p: Project) {
    const anyP = p as any;
    setEditingProjId(p.id);
    setProjDraft({
      title: p.title ?? "",
      slug: p.slug ?? "",
      summary: p.summary ?? "",
      category: anyP.category ?? "",
      toolsText: Array.isArray(anyP.tools) ? anyP.tools.join(", ") : anyP.tools ?? "",
      externalUrl: anyP.external_url ?? "",
      published: !!p.published,
    });
  }

  async function saveEditedProject(projId: string) {
    if (!projDraft.title.trim()) return setStatus("Project title cannot be empty.");
    setSavingProj(true);
    setStatus("");
    const toolsArr = projDraft.toolsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Record<string, any> = {
      title: projDraft.title.trim(),
      slug: projDraft.slug.trim(),
      summary: projDraft.summary.trim() || null,
      category: projDraft.category.trim() || null,
      tools: toolsArr,
      published: projDraft.published,
    };
    if (projDraft.externalUrl.trim()) {
      payload.external_url = projDraft.externalUrl.trim();
    }

    let { error } = await supabase.from("projects").update(payload).eq("id", projId);
    if (error && /column .* does not exist/i.test(error.message)) {
      delete payload.external_url;
      delete payload.category;
      delete payload.tools;
      const retry = await supabase.from("projects").update(payload).eq("id", projId);
      error = retry.error;
    }

    setSavingProj(false);
    if (error) {
      setStatus(`Failed to update project: ${error.message}`);
      return;
    }
    setEditingProjId(null);
    setStatus("Project updated.");
    await load();
  }

  async function moveProject(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const nextList = [...projects];
    [nextList[index], nextList[target]] = [nextList[target], nextList[index]];
    setProjects(nextList);
    await persistSettings(
      { ...settings!, projectOrder: nextList.map((x) => x.id) },
      "Portfolio order updated."
    );
  }

  async function togglePublish(p: Project) {
    await supabase.from("projects").update({ published: !p.published }).eq("id", p.id);
    load();
  }

  async function removeProject(p: Project) {
    if (!confirm(`Delete "${p.title}" and its layers?`)) return;
    await supabase.from("projects").delete().eq("id", p.id);
    const nextOrder = (settings!.projectOrder ?? []).filter((id) => id !== p.id);
    await persistSettings({ ...settings!, projectOrder: nextOrder });
    load();
  }

  // ---------------- WEBMAPS: Edit & Reorder ----------------
  function startEditWebmap(wm: WebMapLinkItem) {
    setEditingWmId(wm.id);
    setWmDraft({ ...wm });
  }

  async function saveEditedWebmap() {
    if (!wmDraft) return;
    if (!wmDraft.title.trim() || !/^https?:\/\//i.test(wmDraft.url.trim())) {
      return setStatus("Webmap requires a valid title and https:// URL.");
    }
    const nextList = webmaps.map((w) => (w.id === wmDraft.id ? { ...wmDraft } : w));
    await updatePrimaryProfile((prof) => ({ ...prof, webmaps: nextList }), "Webmap updated.");
    setEditingWmId(null);
    setWmDraft(null);
  }

  async function moveWebmap(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= webmaps.length) return;
    const nextList = [...webmaps];
    [nextList[index], nextList[target]] = [nextList[target], nextList[index]];
    await updatePrimaryProfile((prof) => ({ ...prof, webmaps: nextList }), "Webmap order updated.");
  }

  async function removeWebMap(wm: WebMapLinkItem) {
    if (!confirm(`Delete webmap "${wm.title}"?`)) return;
    if (wm.projectId) {
      await supabase.from("projects").delete().eq("id", wm.projectId);
    }
    const nextWebmaps = webmaps.filter((w) => w.id !== wm.id);
    await updatePrimaryProfile((prof) => ({ ...prof, webmaps: nextWebmaps }), "Webmap removed.");
    load();
  }

  // ---------------- CARTOGRAPHY: Edit & Reorder ----------------
  function startEditCarto(idx: number, item: SectionImage) {
    setEditingCartoIdx(idx);
    setCartoDraft({ ...item });
  }

  async function replaceCartoImage(file?: File) {
    if (!file || !cartoDraft) return;
    setStatus("Uploading replacement map image...");
    try {
      const url = await uploadPublic(file, "site");
      setCartoDraft({ ...cartoDraft, url });
      setStatus("Replacement map uploaded. Click Save plate to keep.");
    } catch (err: any) {
      setStatus(`Upload failed: ${err.message ?? err}`);
    }
  }

  async function saveEditedCarto() {
    if (editingCartoIdx === null || !cartoDraft) return;
    const nextGallery = cartoItems.map((item, idx) =>
      idx === editingCartoIdx
        ? { ...cartoDraft, alt: cartoDraft.title || cartoDraft.alt || "" }
        : item
    );
    await updatePrimaryProfile((prof) => ({ ...prof, gallery: nextGallery }), "Cartography plate updated.");
    setEditingCartoIdx(null);
    setCartoDraft(null);
  }

  async function moveCarto(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= cartoItems.length) return;
    const nextGallery = [...cartoItems];
    [nextGallery[index], nextGallery[target]] = [nextGallery[target], nextGallery[index]];
    await updatePrimaryProfile((prof) => ({ ...prof, gallery: nextGallery }), "Cartography gallery order updated.");
  }

  async function removeCarto(idx: number, title: string) {
    if (!confirm(`Delete cartography "${title}"?`)) return;
    const nextGallery = cartoItems.filter((_, j) => j !== idx);
    await updatePrimaryProfile((prof) => ({ ...prof, gallery: nextGallery }), "Cartography plate deleted.");
  }

  async function removeArticle(art: ArticleItem) {
    if (!confirm(`Delete article "${art.title}"?`)) return;
    const nextArticles = articles.filter((a) => a.id !== art.id);
    await updatePrimaryProfile((prof) => ({ ...prof, articles: nextArticles }), "Article deleted.");
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Admin Workbench</h1>
          <p className="text-xs text-slate-500">
            Edit and reorder projects, GEE/ArcGIS webmaps, cartography albums, articles &amp; macOS desktop layout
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

      {(status || savingOrder) && (
        <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
          {savingOrder ? "Saving changes..." : status}
        </p>
      )}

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

      {/* Tab 1: Projects (Edit + Reorder) */}
      {tab === "projects" && (
        <div className="space-y-2">
          {projects.map((p, idx) => {
            const isEditing = editingProjId === p.id;
            return (
              <div key={p.id} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                        {idx + 1}
                      </span>
                      <p className="truncate font-medium">{p.title}</p>
                    </div>
                    <p className="pl-7 text-xs text-slate-500">
                      /{p.slug} &middot; {p.published ? "Published" : "Draft"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveProject(idx, -1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move up"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === projects.length - 1}
                      onClick={() => moveProject(idx, 1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move down"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingProjId(null) : startEditProject(p))}
                      className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-700 hover:bg-blue-100"
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </button>
                    <button onClick={() => togglePublish(p)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {p.published ? "Unpublish" : "Publish"}
                    </button>
                    <button onClick={() => removeProject(p)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                      Delete
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        className={input}
                        placeholder="Title"
                        value={projDraft.title}
                        onChange={(e) => setProjDraft({ ...projDraft, title: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="Slug"
                        value={projDraft.slug}
                        onChange={(e) => setProjDraft({ ...projDraft, slug: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        className={input}
                        placeholder="Category"
                        value={projDraft.category}
                        onChange={(e) => setProjDraft({ ...projDraft, category: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="Tools (comma separated)"
                        value={projDraft.toolsText}
                        onChange={(e) => setProjDraft({ ...projDraft, toolsText: e.target.value })}
                      />
                    </div>
                    <input
                      className={input}
                      placeholder="External WebMap URL (optional)"
                      value={projDraft.externalUrl}
                      onChange={(e) => setProjDraft({ ...projDraft, externalUrl: e.target.value })}
                    />
                    <textarea
                      className={input}
                      rows={2}
                      placeholder="Summary"
                      value={projDraft.summary}
                      onChange={(e) => setProjDraft({ ...projDraft, summary: e.target.value })}
                    />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={projDraft.published}
                          onChange={(e) => setProjDraft({ ...projDraft, published: e.target.checked })}
                        />
                        Published
                      </label>
                      <button
                        type="button"
                        disabled={savingProj}
                        onClick={() => saveEditedProject(p.id)}
                        className="rounded bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {savingProj ? "Saving..." : "Save project"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {projects.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No projects yet. Click <strong>+ New project</strong> above to create one.
            </p>
          )}
        </div>
      )}

      {/* Tab 2: Webmaps (Edit + Reorder) */}
      {tab === "webmaps" && (
        <div className="space-y-2">
          {webmaps.map((wm, idx) => {
            const isEditing = editingWmId === wm.id && wmDraft;
            return (
              <div key={wm.id} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                      {idx + 1}
                    </span>
                    {wm.thumbnailUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={wm.thumbnailUrl} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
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
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWebmap(idx, -1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move up"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === webmaps.length - 1}
                      onClick={() => moveWebmap(idx, 1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move down"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      onClick={() => (isEditing ? (setEditingWmId(null), setWmDraft(null)) : startEditWebmap(wm))}
                      className="rounded border border-cyan-200 bg-cyan-50 px-2.5 py-1 font-medium text-cyan-700 hover:bg-cyan-100"
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </button>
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

                {isEditing && wmDraft && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        className={input}
                        placeholder="Webmap title"
                        value={wmDraft.title}
                        onChange={(e) => setWmDraft({ ...wmDraft, title: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="https://..."
                        value={wmDraft.url}
                        onChange={(e) => setWmDraft({ ...wmDraft, url: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        className={input}
                        placeholder="Platform"
                        value={wmDraft.platform ?? ""}
                        onChange={(e) => setWmDraft({ ...wmDraft, platform: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="Category"
                        value={wmDraft.category ?? ""}
                        onChange={(e) => setWmDraft({ ...wmDraft, category: e.target.value })}
                      />
                      <select
                        className={input}
                        value={wmDraft.displayMode}
                        onChange={(e) => setWmDraft({ ...wmDraft, displayMode: e.target.value as "embed" | "new_tab" })}
                      >
                        <option value="embed">Run here + New page</option>
                        <option value="new_tab">Open in new page</option>
                      </select>
                    </div>
                    <textarea
                      className={input}
                      rows={2}
                      placeholder="Summary"
                      value={wmDraft.summary ?? ""}
                      onChange={(e) => setWmDraft({ ...wmDraft, summary: e.target.value })}
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={saveEditedWebmap}
                        className="rounded bg-cyan-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700"
                      >
                        Save webmap
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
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

      {/* Tab 4: Cartography (Edit + Reorder) */}
      {tab === "cartography" && (
        <div className="space-y-2">
          {cartoItems.map((item, idx) => {
            const isEditing = editingCartoIdx === idx && cartoDraft;
            return (
              <div key={item.id || item.url + idx} className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                      {idx + 1}
                    </span>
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
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCarto(idx, -1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move up"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === cartoItems.length - 1}
                      onClick={() => moveCarto(idx, 1)}
                      className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-35"
                      title="Move down"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? (setEditingCartoIdx(null), setCartoDraft(null)) : startEditCarto(idx, item)
                      }
                      className="rounded border border-pink-200 bg-pink-50 px-2.5 py-1 font-medium text-pink-700 hover:bg-pink-100"
                    >
                      {isEditing ? "Cancel" : "Edit"}
                    </button>
                    <button
                      onClick={() => removeCarto(idx, item.title || item.alt || `Map plate ${idx + 1}`)}
                      className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {isEditing && cartoDraft && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    <input
                      className={input}
                      placeholder="Map title"
                      value={cartoDraft.title ?? cartoDraft.alt ?? ""}
                      onChange={(e) => setCartoDraft({ ...cartoDraft, title: e.target.value, alt: e.target.value })}
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        className={input}
                        placeholder="Category"
                        value={cartoDraft.category ?? ""}
                        onChange={(e) => setCartoDraft({ ...cartoDraft, category: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="Tools"
                        value={cartoDraft.tools ?? ""}
                        onChange={(e) => setCartoDraft({ ...cartoDraft, tools: e.target.value })}
                      />
                      <input
                        className={input}
                        placeholder="Year"
                        value={cartoDraft.year ?? ""}
                        onChange={(e) => setCartoDraft({ ...cartoDraft, year: e.target.value })}
                      />
                    </div>
                    <textarea
                      className={input}
                      rows={2}
                      placeholder="Caption / description"
                      value={cartoDraft.caption ?? ""}
                      onChange={(e) => setCartoDraft({ ...cartoDraft, caption: e.target.value })}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs text-slate-600">
                        Replace image:{" "}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="text-xs"
                          onChange={(e) => replaceCartoImage(e.target.files?.[0])}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={saveEditedCarto}
                        className="rounded bg-pink-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-pink-700"
                      >
                        Save plate
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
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
