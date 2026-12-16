"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import {
  fontVars,
  mergeSettings,
  newProfile,
  newSection,
  resolveSection,
  type ArticleItem,
  type Section,
  type SectionImage,
  type SiteSettings,
  type WebMapLinkItem,
} from "@/lib/siteSettings";
import FontLoader from "@/components/FontLoader";
import ProfileEditor from "@/components/admin/ProfileFields";
import SectionView from "@/components/SectionView";
import SortableList from "@/components/admin/SortableList";
import {
  ArticleEditPanel,
  CartoEditPanel,
  ProjectEditPanel,
  WebMapEditPanel,
  type ArticleDraft,
  type CartoDraft,
  type ProjectDraft,
  type WebMapDraft,
} from "@/components/admin/EditPanels";
import { applyOrder } from "@/lib/ordering";
import type { Project } from "@/lib/types";

type SourcedWebMap = { sectionId: string; item: WebMapLinkItem };
type SourcedArticle = { sectionId: string; item: ArticleItem };
type SourcedCarto = { sectionId: string; indexInSection: number; item: SectionImage };

export default function AdminHome() {
  const session = useAdminSession();
  const [tab, setTab] = useState<"profile" | "projects" | "webmaps" | "articles" | "cartography">("profile");
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [orderMsg, setOrderMsg] = useState("");
  const [editKey, setEditKey] = useState<string | null>(null); // which row is open for editing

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

  // Aggregate across all profile sections (primary + any standalone profile sections)
  // while deduplicating items inherited via sourceId
  const profileSections = settings.sections.filter((s) => s.type === "profile");

  const webmaps: SourcedWebMap[] = [];
  const seenWebmapIds = new Set<string>();
  for (const s of profileSections) {
    for (const wm of s.profile?.webmaps ?? []) {
      const key = wm.id || `${wm.title}-${wm.url}`;
      if (!seenWebmapIds.has(key)) {
        seenWebmapIds.add(key);
        webmaps.push({ sectionId: s.id, item: wm });
      }
    }
  }

  const articles: SourcedArticle[] = [];
  const seenArticleIds = new Set<string>();
  for (const s of profileSections) {
    for (const art of s.profile?.articles ?? []) {
      const key = art.id || art.title;
      if (!seenArticleIds.has(key)) {
        seenArticleIds.add(key);
        articles.push({ sectionId: s.id, item: art });
      }
    }
  }

  const cartoItems: SourcedCarto[] = [];
  const seenCartoKeys = new Set<string>();
  for (const s of profileSections) {
    (s.profile?.gallery ?? []).forEach((item, indexInSection) => {
      const key = item.id || `${item.url}-${item.title ?? ""}`;
      if (!seenCartoKeys.has(key)) {
        seenCartoKeys.add(key);
        cartoItems.push({ sectionId: s.id, indexInSection, item });
      }
    });
  }

  async function saveSettings(next: SiteSettings) {
    setSettings(next);
    await supabase
      .from("site_settings")
      .upsert({ id: "main", data: next, updated_at: new Date().toISOString() });
  }

  function patchPrimaryProfileSection(patch: Partial<Section>) {
    if (!settings) return;
    if (primaryProfileSec) {
      const nextSections = settings.sections.map((s) =>
        s.id === primaryProfileSec.id ? { ...s, ...patch } : s
      );
      setSettings({ ...settings, sections: nextSections });
    } else {
      const created = newSection("profile", {
        id: "profile",
        visible: settings.layout !== "desktop",
        navLabel: "Profile",
        bgColor: "#f5f5f7",
        textColor: "#1d1d1f",
        profile: newProfile(),
        ...patch,
      });
      setSettings({ ...settings, sections: [...settings.sections, created] });
    }
  }

  async function saveProfileWorkbench() {
    if (!settings) return;
    setProfileSaving(true);
    setProfileMsg("");
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "main", data: settings, updated_at: new Date().toISOString() });
    setProfileSaving(false);
    setProfileMsg(error ? `Error: ${error.message}` : "Profile saved! Live site updates within a minute.");
  }

  async function ensureProfileSection() {
    if (!settings) return;
    const created = newSection("profile", {
      id: "profile",
      visible: settings.layout !== "desktop",
      navLabel: "Profile",
      bgColor: "#f5f5f7",
      textColor: "#1d1d1f",
      profile: newProfile(),
    });
    await saveSettings({ ...settings, sections: [...settings.sections, created] });
  }

  // ---------- Phase 21: reorder My Portfolio (projects), Webmaps and Cartography ----------
  const orderedProjects = applyOrder(projects, settings.order?.projects, (p) => p.id);
  const webmapKey = (wm: WebMapLinkItem) => wm.id || `${wm.title}-${wm.url}`;
  const cartoKey = (g: SectionImage) => g.id || `${g.url}-${g.title ?? ""}`;

  async function persistOrder(next: SiteSettings, okText: string) {
    setSettings(next);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "main", data: next, updated_at: new Date().toISOString() });
    setOrderMsg(error ? `Error saving order: ${error.message}` : okText);
  }

  /** Sorts `list` so that items follow `keys`; anything not in `keys` keeps its place at the end. */
  function sortByKeys<T>(list: T[], keys: string[], keyOf: (x: T) => string): T[] {
    const rank = new Map(keys.map((k, i) => [k, i] as const));
    return [...list].sort((a, b) => (rank.get(keyOf(a)) ?? 9999) - (rank.get(keyOf(b)) ?? 9999));
  }

  async function reorderProjects(ids: string[]) {
    await persistOrder(
      { ...settings!, order: { ...(settings!.order ?? {}), projects: ids } },
      'My Portfolio order saved. The live site updates within a minute.'
    );
  }

  async function resetProjectOrder() {
    await persistOrder(
      { ...settings!, order: { ...(settings!.order ?? {}), projects: undefined } },
      "My Portfolio order reset to newest first."
    );
  }

  async function reorderWebmaps(keys: string[]) {
    const nextSections = settings!.sections.map((s) =>
      s.type === "profile" && s.profile?.webmaps?.length
        ? { ...s, profile: { ...s.profile, webmaps: sortByKeys(s.profile.webmaps, keys, webmapKey) } }
        : s
    );
    await persistOrder({ ...settings!, sections: nextSections }, "Webmap order saved. The live site updates within a minute.");
  }

  async function reorderCarto(keys: string[]) {
    const nextSections = settings!.sections.map((s) =>
      s.type === "profile" && s.profile?.gallery?.length
        ? { ...s, profile: { ...s.profile, gallery: sortByKeys(s.profile.gallery, keys, cartoKey) } }
        : s
    );
    await persistOrder({ ...settings!, sections: nextSections }, "Carto gallery order saved. The live site updates within a minute.");
  }

  async function reorderArticles(keys: string[]) {
    const keyOf = (a: { id?: string; title: string }) => a.id || a.title;
    const nextSections = settings!.sections.map((s) =>
      s.type === "profile" && s.profile?.articles?.length
        ? { ...s, profile: { ...s.profile, articles: sortByKeys(s.profile.articles, keys, keyOf) } }
        : s
    );
    await persistOrder({ ...settings!, sections: nextSections }, "Article order saved. The live site updates within a minute.");
  }

  // ---------- Phase 23: edit projects, webmaps, articles and cartography ----------
  const splitTools = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

  async function writeSettings(next: SiteSettings): Promise<string | undefined> {
    setSettings(next);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "main", data: next, updated_at: new Date().toISOString() });
    return error ? error.message : undefined;
  }

  const mapProfiles = (fn: (s: Section) => Section) => ({
    ...settings!,
    sections: settings!.sections.map((s) => (s.type === "profile" && s.profile ? fn(s) : s)),
  });

  async function saveProjectEdit(p: Project, d: ProjectDraft): Promise<string | void> {
    const isLink = !!p.external_url;
    const patch: Record<string, unknown> = {
      title: d.title.trim(),
      category: d.category.trim() || null,
      tools: splitTools(d.tools),
      summary: d.summary.trim() || null,
      thumbnail_url: d.thumbnail_url ?? null,
      published: d.published,
    };
    if (isLink) {
      patch.external_url = d.external_url.trim();
      patch.embed_mode = d.embed_mode;
    }
    const { error } = await supabase.from("projects").update(patch).eq("id", p.id);
    if (error) return error.message;

    // keep a linked webmap card in sync
    const linked = profileSections.some((s) => (s.profile?.webmaps ?? []).some((w) => w.projectId === p.id));
    if (linked) {
      const next = mapProfiles((s) => ({
        ...s,
        profile: {
          ...s.profile!,
          webmaps: (s.profile!.webmaps ?? []).map((w) =>
            w.projectId === p.id
              ? {
                  ...w,
                  title: d.title.trim(),
                  summary: d.summary.trim(),
                  category: d.category.trim(),
                  tools: d.tools,
                  thumbnailUrl: d.thumbnail_url,
                  ...(isLink ? { url: d.external_url.trim(), displayMode: d.embed_mode === "link" ? ("new_tab" as const) : ("embed" as const) } : {}),
                }
              : w
          ),
        },
      }));
      const err = await writeSettings(next);
      if (err) return err;
    }
    setEditKey(null);
    setOrderMsg(`Saved "${d.title.trim()}". The live site updates within a minute.`);
    load();
  }

  async function saveWebMapEdit(entry: SourcedWebMap, d: WebMapDraft): Promise<string | void> {
    const key = webmapKey(entry.item);
    if (entry.item.projectId) {
      const { error } = await supabase
        .from("projects")
        .update({
          title: d.title.trim(),
          summary: (d.summary ?? "").trim() || null,
          category: (d.category ?? "").trim() || null,
          tools: splitTools(d.tools ?? ""),
          thumbnail_url: d.thumbnailUrl ?? null,
          external_url: d.url,
          embed_mode: d.displayMode === "embed" ? "embed" : "link",
        })
        .eq("id", entry.item.projectId);
      if (error) return error.message;
    }
    const next = mapProfiles((s) => ({
      ...s,
      profile: {
        ...s.profile!,
        webmaps: (s.profile!.webmaps ?? []).map((w) => (webmapKey(w) === key ? { ...w, ...d, title: d.title.trim() } : w)),
      },
    }));
    const err = await writeSettings(next);
    if (err) return err;
    setEditKey(null);
    setOrderMsg(`Saved webmap "${d.title.trim()}". The live site updates within a minute.`);
    load();
  }

  async function saveArticleEdit(entry: SourcedArticle, d: ArticleDraft): Promise<string | void> {
    const id = entry.item.id;
    const next = mapProfiles((s) => ({
      ...s,
      profile: {
        ...s.profile!,
        articles: (s.profile!.articles ?? []).map((a) => (a.id === id ? { ...a, ...d, title: d.title.trim() } : a)),
      },
    }));
    const err = await writeSettings(next);
    if (err) return err;
    setEditKey(null);
    setOrderMsg(`Saved article "${d.title.trim()}". The live site updates within a minute.`);
  }

  async function saveCartoEdit(entry: SourcedCarto, d: CartoDraft): Promise<string | void> {
    const key = cartoKey(entry.item);
    const next = mapProfiles((s) => ({
      ...s,
      profile: {
        ...s.profile!,
        gallery: (s.profile!.gallery ?? []).map((g) => (cartoKey(g) === key ? { ...g, ...d } : g)),
      },
    }));
    const err = await writeSettings(next);
    if (err) return err;
    setEditKey(null);
    setOrderMsg("Cartography saved. The live site updates within a minute.");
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

  async function removeWebMap(entry: SourcedWebMap) {
    const wm = entry.item;
    if (!confirm(`Delete webmap "${wm.title}"?`)) return;
    if (wm.projectId) {
      await supabase.from("projects").delete().eq("id", wm.projectId);
    }
    if (settings) {
      const nextSections = settings.sections.map((s) => {
        if (s.type !== "profile") return s;
        const current = s.profile?.webmaps ?? [];
        const filtered = current.filter((w) => w.id !== wm.id);
        return filtered.length !== current.length
          ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), webmaps: filtered } }
          : s;
      });
      await saveSettings({ ...settings, sections: nextSections });
    }
    load();
  }

  async function removeArticle(entry: SourcedArticle) {
    const art = entry.item;
    if (!confirm(`Delete article "${art.title}"?`)) return;
    if (!settings) return;
    const nextSections = settings.sections.map((s) => {
      if (s.type !== "profile") return s;
      const current = s.profile?.articles ?? [];
      const filtered = current.filter((a) => a.id !== art.id);
      return filtered.length !== current.length
        ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), articles: filtered } }
        : s;
    });
    await saveSettings({ ...settings, sections: nextSections });
  }

  async function removeCarto(entry: SourcedCarto, title: string) {
    if (!confirm(`Delete cartography "${title}"?`)) return;
    if (!settings) return;
    const target = entry.item;
    const nextSections = settings.sections.map((s) => {
      if (s.type !== "profile") return s;
      const current = s.profile?.gallery ?? [];
      const filtered = current.filter((g, idx) => {
        if (s.id === entry.sectionId) return idx !== entry.indexInSection;
        if (target.id && g.id) return g.id !== target.id;
        return g.url !== target.url || g.title !== target.title;
      });
      return filtered.length !== current.length
        ? { ...s, profile: { ...newProfile(), ...(s.profile ?? {}), gallery: filtered } }
        : s;
    });
    await saveSettings({ ...settings, sections: nextSections });
  }

  const orderNote = orderMsg ? (
    <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">{orderMsg}</p>
  ) : null;

  return (
    <main className="mx-auto max-w-4xl space-y-5 p-4">
      <FontLoader fonts={settings.fonts} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Admin Workbench</h1>
          <p className="text-xs text-slate-500">
            Edit your .exe profile card, interactive GIS projects, GEE/ArcGIS webmaps, articles, cartography albums &amp; macOS desktop layout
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

      {/* 5 Content Switcher Tabs (Profile + Projects + Webmaps + Articles + Cartography) */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        <button
          onClick={() => { setTab("profile"); setOrderMsg(""); }}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "profile" ? "bg-amber-800 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Profile (.exe)
        </button>
        <button
          onClick={() => { setTab("projects"); setOrderMsg(""); }}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "projects" ? "bg-blue-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Projects ({projects.length})
        </button>
        <button
          onClick={() => { setTab("webmaps"); setOrderMsg(""); }}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "webmaps" ? "bg-cyan-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Webmaps ({webmaps.length})
        </button>
        <button
          onClick={() => { setTab("articles"); setOrderMsg(""); }}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "articles" ? "bg-emerald-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Articles ({articles.length})
        </button>
        <button
          onClick={() => { setTab("cartography"); setOrderMsg(""); }}
          className={`rounded-full px-3.5 py-1 text-sm font-medium ${
            tab === "cartography" ? "bg-pink-600 text-white" : "bg-white border text-slate-700"
          }`}
        >
          Cartography ({cartoItems.length})
        </button>
      </div>

      {/* Tab 0: Profile (.exe Card, Logos, Frame, Opacity, Buttons, Fonts & Mobile Preview) */}
      {tab === "profile" && (
        <div className="space-y-4">
          {primaryProfileSec ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Profile Section Editor &amp; Live Preview</p>
                  <p className="text-xs text-slate-500">
                    Customize your .exe card, picture frame, opacity, buttons, fonts, and upload logos for Experience, Education &amp; Achievements.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1 rounded-lg border bg-slate-50 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        previewDevice === "desktop" ? "bg-slate-900 text-white" : "text-slate-600"
                      }`}
                    >
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        previewDevice === "mobile" ? "bg-slate-900 text-white" : "text-slate-600"
                      }`}
                    >
                      Mobile
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={saveProfileWorkbench}
                    disabled={profileSaving}
                    className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {profileSaving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </div>

              {profileMsg && (
                <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                  {profileMsg}
                </p>
              )}

              {/* Live Responsive Preview */}
              <div className="flex justify-center rounded-xl border bg-slate-100 p-3">
                <div
                  className={`overflow-hidden rounded-xl border bg-white shadow-sm transition-all ${
                    previewDevice === "mobile" ? "w-[375px]" : "w-full"
                  }`}
                  style={{ ...fontVars(settings), fontFamily: "var(--font-body, ui-sans-serif, system-ui, sans-serif)" }}
                >
                  <SectionView
                    section={resolveSection(
                      { ...primaryProfileSec, profileShow: ["top", "experience", "education", "certifications", "skills", "about", "languages"] },
                      settings.sections
                    )}
                    projects={[]}
                  />
                </div>
              </div>

              <ProfileEditor
                section={primaryProfileSec}
                fonts={settings.fonts}
                onChange={patchPrimaryProfileSection}
                allSections={settings.sections}
              />

              {profileMsg && (
                <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                  {profileMsg}
                </p>
              )}

              <button
                type="button"
                onClick={saveProfileWorkbench}
                disabled={profileSaving}
                className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {profileSaving ? "Saving..." : "Save Profile Changes"}
              </button>
            </>
          ) : (
            <div className="rounded-lg border border-dashed bg-white p-6 text-center text-sm text-slate-600">
              <p className="mb-3">No Profile section found yet.</p>
              <button
                type="button"
                onClick={ensureProfileSection}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                + Initialize Profile (.exe) Section
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 1: Projects (My Portfolio) - drag or use arrows to set the order shown on the site */}
      {tab === "projects" && (
        <div className="space-y-2">
          {projects.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-3">
              <p className="text-xs text-slate-600">
                Drag a row (or use the arrows) to set the order of <strong>My Portfolio</strong>. Top = first on the site. New projects appear at the top until you move them.
              </p>
              {settings.order?.projects?.length ? (
                <button type="button" onClick={resetProjectOrder} className="rounded border px-2.5 py-1 text-xs hover:bg-slate-50">
                  Reset to newest first
                </button>
              ) : null}
            </div>
          )}
          {orderNote}
          <SortableList
            onReorder={reorderProjects}
            rows={orderedProjects.map((p) => ({
              key: p.id,
              content: (
                <div className="flex items-center justify-between gap-2 flex-wrap rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="text-xs text-slate-500">/{p.slug} &middot; {p.published ? "Published" : "Draft"}</p>
                  </div>
                  <div className="flex shrink-0 gap-2 text-sm">
                    <button onClick={() => togglePublish(p)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {p.published ? "Unpublish" : "Publish"}
                    </button>
                    <button onClick={() => setEditKey(editKey === `p:${p.id}` ? null : `p:${p.id}`)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {editKey === `p:${p.id}` ? "Close" : "Edit"}
                    </button>
                    <button onClick={() => removeProject(p)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                      Delete
                    </button>
                  </div>
                  {editKey === `p:${p.id}` && (
                    <ProjectEditPanel project={p} onSave={(d) => saveProjectEdit(p, d)} onCancel={() => setEditKey(null)} />
                  )}
                </div>
              ),
            }))}
          />
          {projects.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No projects yet. Click <strong>+ New project</strong> above to create one.
            </p>
          )}
        </div>
      )}

      {/* Tab 2: Webmaps (GEE / ArcGIS Online / Custom WebGIS links) - drag or use arrows to reorder */}
      {tab === "webmaps" && (
        <div className="space-y-2">
          {webmaps.length > 1 && (
            <p className="rounded-lg border bg-white p-3 text-xs text-slate-600">
              Drag a row (or use the arrows) to set the order of your <strong>webmaps</strong>. Top = first on the site.
            </p>
          )}
          {orderNote}
          <SortableList
            onReorder={reorderWebmaps}
            rows={webmaps.map((entry) => {
              const wm = entry.item;
              return {
                key: webmapKey(wm),
                content: (
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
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
                      <button onClick={() => setEditKey(editKey === `w:${webmapKey(wm)}` ? null : `w:${webmapKey(wm)}`)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {editKey === `w:${webmapKey(wm)}` ? "Close" : "Edit"}
                    </button>
                    <button onClick={() => removeWebMap(entry)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                        Delete
                      </button>
                    </div>
                  {editKey === `w:${webmapKey(wm)}` && (
                    <WebMapEditPanel item={wm} onSave={(d) => saveWebMapEdit(entry, d)} onCancel={() => setEditKey(null)} />
                  )}
                  </div>
                ),
              };
            })}
          />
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
          {articles.length > 1 && (
            <p className="rounded-lg border bg-white p-3 text-xs text-slate-600">
              Drag a row (or use the arrows) to set the order of your <strong>articles</strong>. Top = first on the site.
            </p>
          )}
          {orderNote}
          <SortableList
            onReorder={reorderArticles}
            rows={articles.map((entry) => {
            const art = entry.item;
            return {
              key: art.id || art.title,
              content: (
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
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
                  <button onClick={() => setEditKey(editKey === `a:${art.id || art.title}` ? null : `a:${art.id || art.title}`)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {editKey === `a:${art.id || art.title}` ? "Close" : "Edit"}
                    </button>
                    <button onClick={() => removeArticle(entry)} className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50">
                    Delete
                  </button>
                </div>
                {editKey === `a:${art.id || art.title}` && (
                  <ArticleEditPanel item={art} onSave={(d) => saveArticleEdit(entry, d)} onCancel={() => setEditKey(null)} />
                )}
              </div>
              ),
            };
            })}
          />
          {articles.length === 0 && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">
              No articles yet. Click <strong>+ New article</strong> above—it connects automatically to your <em>my articles</em> window on the landing page.
            </p>
          )}
        </div>
      )}

      {/* Tab 4: Cartography (Carto Gallery) - drag or use arrows to reorder */}
      {tab === "cartography" && (
        <div className="space-y-2">
          {cartoItems.length > 1 && (
            <p className="rounded-lg border bg-white p-3 text-xs text-slate-600">
              Drag a row (or use the arrows) to set the order of your <strong>carto gallery</strong>. Top = first on the site.
            </p>
          )}
          {orderNote}
          <SortableList
            onReorder={reorderCarto}
            rows={cartoItems.map((entry, idx) => {
              const item = entry.item;
              return {
                key: cartoKey(item),
                content: (
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200/70">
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
                      <button onClick={() => setEditKey(editKey === `c:${cartoKey(item)}` ? null : `c:${cartoKey(item)}`)} className="rounded border px-2.5 py-1 hover:bg-slate-50">
                      {editKey === `c:${cartoKey(item)}` ? "Close" : "Edit"}
                    </button>
                    <button
                        onClick={() => removeCarto(entry, item.title || item.alt || `Map plate ${idx + 1}`)}
                        className="rounded px-2.5 py-1 text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  {editKey === `c:${cartoKey(item)}` && (
                    <CartoEditPanel item={item} onSave={(d) => saveCartoEdit(entry, d)} onCancel={() => setEditKey(null)} />
                  )}
                  </div>
                ),
              };
            })}
          />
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
