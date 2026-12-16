"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { uploadPublic } from "@/lib/upload";
import type { Project } from "@/lib/types";
import type { ArticleItem, SectionImage, WebMapLinkItem } from "@/lib/siteSettings";

/**
 * Phase 23: inline editors used by the Admin Workbench lists
 * (Projects, Webmaps, Articles, Cartography). Each panel edits a local draft and only
 * writes when "Save changes" is pressed. onSave returns an error message, or nothing on success.
 */

const input = "w-full rounded border px-2.5 py-1.5 text-sm";
type SaveResult = Promise<string | void>;

function Shell({
  title,
  busy,
  error,
  onSave,
  onCancel,
  children,
  extra,
}: {
  title: string;
  busy: boolean;
  error: string;
  onSave: () => void;
  onCancel: () => void;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="mt-3 w-full basis-full space-y-3 rounded-lg border border-blue-200 bg-blue-50/40 p-3">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {children}
      {error && <p className="rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onSave}
          disabled={busy}
          className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Save changes"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-lg border bg-white px-4 py-1.5 text-sm hover:bg-slate-50">
          Cancel
        </button>
        {extra}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <div className="mt-0.5 font-normal text-slate-900">{children}</div>
    </label>
  );
}

function ImageField({
  label,
  url,
  onChange,
  folder = "thumbnails",
}: {
  label: string;
  url?: string | null;
  onChange: (url: string | undefined) => void;
  folder?: string;
}) {
  const [msg, setMsg] = useState("");
  async function pick(file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) return setMsg("Use a PNG, JPG, WEBP, GIF or SVG image.");
    if (file.size > 12 * 1024 * 1024) return setMsg("That image is over 12 MB. Compress it first.");
    setMsg("Uploading...");
    try {
      onChange(await uploadPublic(file, folder));
      setMsg("");
    } catch (e: any) {
      setMsg(`Upload failed: ${e.message ?? e}`);
    }
  }
  return (
    <div className="text-xs">
      <p className="font-medium text-slate-600">{label}</p>
      <div className="mt-1 flex items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-14 w-14 shrink-0 rounded border bg-white object-contain" />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border bg-white text-[10px] text-slate-400">none</div>
        )}
        <div className="min-w-0 space-y-1">
          <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
          {url && (
            <button type="button" className="block text-red-600 underline" onClick={() => onChange(undefined)}>
              Remove image
            </button>
          )}
          {msg && <p className="text-blue-700">{msg}</p>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Project (My Portfolio) ------------------------------ */

export type ProjectDraft = {
  title: string;
  category: string;
  tools: string; // comma separated
  summary: string;
  thumbnail_url?: string;
  published: boolean;
  external_url: string;
  embed_mode: "embed" | "link";
};

export function ProjectEditPanel({
  project,
  onSave,
  onCancel,
}: {
  project: Project;
  onSave: (d: ProjectDraft) => SaveResult;
  onCancel: () => void;
}) {
  const [d, setD] = useState<ProjectDraft>({
    title: project.title,
    category: project.category ?? "",
    tools: (project.tools ?? []).join(", "),
    summary: project.summary ?? "",
    thumbnail_url: project.thumbnail_url ?? undefined,
    published: project.published,
    external_url: project.external_url ?? "",
    embed_mode: project.embed_mode === "link" ? "link" : "embed",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p: Partial<ProjectDraft>) => setD((x) => ({ ...x, ...p }));
  const isLink = !!project.external_url;

  async function save() {
    if (!d.title.trim()) return setError("Title is required.");
    if (isLink && !/^https?:\/\//i.test(d.external_url.trim())) return setError("The web app link must start with https://");
    setBusy(true);
    setError("");
    const err = await onSave(d);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <Shell
      title={`Edit project: ${project.title}`}
      busy={busy}
      error={error}
      onSave={save}
      onCancel={onCancel}
      extra={
        <>
          {!isLink && (
            <Link href={`/admin/projects/${project.id}/story`} className="rounded-lg border bg-white px-3 py-1.5 text-xs hover:bg-slate-50">
              Edit story chapters
            </Link>
          )}
          {isLink && (
            <Link href={`/admin/link/${project.id}`} className="rounded-lg border bg-white px-3 py-1.5 text-xs hover:bg-slate-50">
              Open full link editor
            </Link>
          )}
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Title">
          <input className={input} value={d.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Category">
          <input className={input} value={d.category} onChange={(e) => set({ category: e.target.value })} placeholder="Sustainability" />
        </Field>
        <Field label="Tools (comma separated)">
          <input className={input} value={d.tools} onChange={(e) => set({ tools: e.target.value })} placeholder="QGIS, Google Earth Engine" />
        </Field>
        <Field label="Slug (link address, fixed)">
          <input className={`${input} bg-slate-100 text-slate-500`} value={project.slug} readOnly />
        </Field>
      </div>
      {isLink && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Web app link">
            <input className={input} value={d.external_url} onChange={(e) => set({ external_url: e.target.value })} placeholder="https://..." />
          </Field>
          <Field label="How it opens">
            <select className={input} value={d.embed_mode} onChange={(e) => set({ embed_mode: e.target.value as "embed" | "link" })}>
              <option value="embed">Run inside my site</option>
              <option value="link">Open in a new tab</option>
            </select>
          </Field>
        </div>
      )}
      <Field label="Summary">
        <textarea className={input} rows={3} value={d.summary} onChange={(e) => set({ summary: e.target.value })} />
      </Field>
      <ImageField label="Thumbnail" url={d.thumbnail_url} onChange={(u) => set({ thumbnail_url: u })} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={d.published} onChange={(e) => set({ published: e.target.checked })} />
        Published (visible on the live site)
      </label>
    </Shell>
  );
}

/* ---------------------------------------- Webmap ---------------------------------------- */

export type WebMapDraft = Pick<WebMapLinkItem, "title" | "url" | "platform" | "category" | "tools" | "summary" | "thumbnailUrl" | "displayMode">;

export function WebMapEditPanel({
  item,
  onSave,
  onCancel,
}: {
  item: WebMapLinkItem;
  onSave: (d: WebMapDraft) => SaveResult;
  onCancel: () => void;
}) {
  const [d, setD] = useState<WebMapDraft>({
    title: item.title,
    url: item.url,
    platform: item.platform ?? "",
    category: item.category ?? "",
    tools: item.tools ?? "",
    summary: item.summary ?? "",
    thumbnailUrl: item.thumbnailUrl,
    displayMode: item.displayMode === "new_tab" ? "new_tab" : "embed",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p: Partial<WebMapDraft>) => setD((x) => ({ ...x, ...p }));

  async function save() {
    if (!d.title.trim()) return setError("Title is required.");
    if (!/^https?:\/\//i.test(d.url.trim())) return setError("The webmap link must start with https://");
    setBusy(true);
    setError("");
    const err = await onSave({ ...d, url: d.url.trim() });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <Shell title={`Edit webmap: ${item.title}`} busy={busy} error={error} onSave={save} onCancel={onCancel}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Title">
          <input className={input} value={d.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Webmap link">
          <input className={input} value={d.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://..." />
        </Field>
        <Field label="Platform">
          <input className={input} value={d.platform ?? ""} onChange={(e) => set({ platform: e.target.value })} placeholder="Google Earth Engine" />
        </Field>
        <Field label="Category">
          <input className={input} value={d.category ?? ""} onChange={(e) => set({ category: e.target.value })} />
        </Field>
        <Field label="Tools (comma separated)">
          <input className={input} value={d.tools ?? ""} onChange={(e) => set({ tools: e.target.value })} />
        </Field>
        <Field label="How it opens">
          <select className={input} value={d.displayMode} onChange={(e) => set({ displayMode: e.target.value as "embed" | "new_tab" })}>
            <option value="embed">Run inside my site + open in new page</option>
            <option value="new_tab">Open in a new tab only</option>
          </select>
        </Field>
      </div>
      <Field label="Summary">
        <textarea className={input} rows={3} value={d.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} />
      </Field>
      <ImageField label="Thumbnail" url={d.thumbnailUrl} onChange={(u) => set({ thumbnailUrl: u })} />
      {item.projectId && <p className="text-[11px] text-slate-500">This webmap is linked to My Portfolio, so the shared details update there too.</p>}
    </Shell>
  );
}

/* ---------------------------------------- Article ---------------------------------------- */

export type ArticleDraft = Pick<ArticleItem, "title" | "subtitle" | "date" | "category" | "tags" | "coverUrl" | "body">;

export function ArticleEditPanel({
  item,
  onSave,
  onCancel,
}: {
  item: ArticleItem;
  onSave: (d: ArticleDraft) => SaveResult;
  onCancel: () => void;
}) {
  const [d, setD] = useState<ArticleDraft>({
    title: item.title,
    subtitle: item.subtitle ?? "",
    date: item.date ?? "",
    category: item.category ?? "",
    tags: item.tags ?? "",
    coverUrl: item.coverUrl,
    body: item.body ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p: Partial<ArticleDraft>) => setD((x) => ({ ...x, ...p }));

  async function save() {
    if (!d.title.trim()) return setError("Title is required.");
    setBusy(true);
    setError("");
    const err = await onSave(d);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <Shell title={`Edit article: ${item.title}`} busy={busy} error={error} onSave={save} onCancel={onCancel}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Title">
          <input className={input} value={d.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Subtitle">
          <input className={input} value={d.subtitle ?? ""} onChange={(e) => set({ subtitle: e.target.value })} />
        </Field>
        <Field label="Date">
          <input type="date" className={input} value={d.date ?? ""} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Category">
          <input className={input} value={d.category ?? ""} onChange={(e) => set({ category: e.target.value })} />
        </Field>
      </div>
      <Field label="Tags (comma separated)">
        <input className={input} value={d.tags ?? ""} onChange={(e) => set({ tags: e.target.value })} />
      </Field>
      <ImageField label="Cover image" url={d.coverUrl} onChange={(u) => set({ coverUrl: u })} folder="site" />
      <Field label="Article text (Markdown allowed)">
        <textarea className={`${input} font-mono`} rows={12} value={d.body} onChange={(e) => set({ body: e.target.value })} />
      </Field>
    </Shell>
  );
}

/* ------------------------------------- Cartography plate ------------------------------------- */

export type CartoDraft = Pick<SectionImage, "url" | "title" | "alt" | "caption" | "category" | "year" | "tools">;

export function CartoEditPanel({
  item,
  onSave,
  onCancel,
}: {
  item: SectionImage;
  onSave: (d: CartoDraft) => SaveResult;
  onCancel: () => void;
}) {
  const [d, setD] = useState<CartoDraft>({
    url: item.url,
    title: item.title ?? "",
    alt: item.alt ?? "",
    caption: item.caption ?? "",
    category: item.category ?? "",
    year: item.year ?? "",
    tools: item.tools ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (p: Partial<CartoDraft>) => setD((x) => ({ ...x, ...p }));

  async function save() {
    if (!d.url) return setError("A map image is required.");
    setBusy(true);
    setError("");
    const err = await onSave(d);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <Shell title={`Edit cartography: ${item.title || item.alt || "map plate"}`} busy={busy} error={error} onSave={save} onCancel={onCancel}>
      <ImageField label="Map image (choose a file to replace it)" url={d.url} onChange={(u) => u && set({ url: u })} folder="site" />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Title">
          <input className={input} value={d.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Category">
          <input className={input} value={d.category ?? ""} onChange={(e) => set({ category: e.target.value })} placeholder="Urban Planning" />
        </Field>
        <Field label="Tools">
          <input className={input} value={d.tools ?? ""} onChange={(e) => set({ tools: e.target.value })} />
        </Field>
        <Field label="Year">
          <input className={input} value={d.year ?? ""} onChange={(e) => set({ year: e.target.value })} />
        </Field>
      </div>
      <Field label="Description (shown under the map)">
        <textarea className={input} rows={3} value={d.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} />
      </Field>
      <Field label="Image description for screen readers (alt text)">
        <input className={input} value={d.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} />
      </Field>
    </Shell>
  );
}
