"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import { uploadPublic } from "@/lib/upload";
import type { Project } from "@/lib/types";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const input = "w-full rounded border px-3 py-2 text-sm";

type Check = { status: "ok" | "blocked" | "restricted" | "unknown"; detail: string };
const CHECK_STYLE: Record<Check["status"], string> = {
  ok: "bg-emerald-50 text-emerald-800",
  blocked: "bg-red-50 text-red-800",
  restricted: "bg-amber-50 text-amber-800",
  unknown: "bg-slate-100 text-slate-700",
};

export default function LinkProjectForm({ id }: { id?: string }) {
  const session = useAdminSession();
  const router = useRouter();

  const [loaded, setLoaded] = useState(!id);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [category, setCategory] = useState("");
  const [tools, setTools] = useState("");
  const [summary, setSummary] = useState("");
  const [url, setUrl] = useState("");
  const [mode, setMode] = useState<"embed" | "link">("embed");
  const [published, setPublished] = useState(false);
  const [thumb, setThumb] = useState<File | null>(null);
  const [existingThumb, setExistingThumb] = useState<string | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session || !id) return;
    supabase
      .from("projects")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data) {
          const p = data as Project;
          setTitle(p.title);
          setSlug(p.slug);
          setCategory(p.category ?? "");
          setTools((p.tools ?? []).join(", "));
          setSummary(p.summary ?? "");
          setUrl(p.external_url ?? "");
          setMode(p.embed_mode === "link" ? "link" : "embed");
          setPublished(p.published);
          setExistingThumb(p.thumbnail_url);
        }
        setLoaded(true);
      });
  }, [session, id]);

  if (!session || !loaded) return <p className="p-6 text-slate-500">Loading...</p>;

  async function runCheck() {
    setError("");
    setCheck(null);
    if (!/^https?:\/\//i.test(url.trim())) return setError("Paste the full link, starting with https://");
    setChecking(true);
    try {
      const res = await fetch("/api/check-embed", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session!.access_token}` },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Check failed");
      setCheck(data);
      if (data.status === "blocked") setMode("link");
    } catch (e: any) {
      setCheck({ status: "unknown", detail: e.message ?? String(e) });
    } finally {
      setChecking(false);
    }
  }

  async function save() {
    setError("");
    const link = url.trim();
    if (!title.trim() || !slug.trim()) return setError("Title and slug are required.");
    if (!/^https?:\/\//i.test(link)) return setError("The link must start with https://");
    if (mode === "embed" && !/^https:\/\//i.test(link))
      return setError("Embedding needs an https:// link. Use https, or choose 'Open in a new page only'.");
    setSaving(true);
    try {
      let thumbnail_url = existingThumb;
      if (thumb) thumbnail_url = await uploadPublic(thumb, "thumbnails");
      const row = {
        title,
        slug,
        summary,
        category,
        thumbnail_url,
        published,
        external_url: link,
        embed_mode: mode,
        tools: tools.split(",").map((t) => t.trim()).filter(Boolean),
      };
      const { error } = id
        ? await supabase.from("projects").update(row).eq("id", id)
        : await supabase.from("projects").insert(row);
      if (error) throw error;
      router.push("/admin");
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <Link href="/admin" className="text-sm text-blue-600">&larr; Back</Link>
      <h1 className="text-xl font-bold">{id ? "Edit web app link" : "Add a web app by link"}</h1>
      <p className="text-sm text-slate-600">
        For Google Earth Engine apps, ArcGIS apps, or any web map that has its own link.
      </p>

      <div className="space-y-2">
        <input className={input} placeholder="Title" value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }} />
        <input className={input} placeholder="slug" value={slug}
          onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} />
        <input className={input} placeholder="Category (e.g. Remote Sensing)" value={category}
          onChange={(e) => setCategory(e.target.value)} />
        <input className={input} placeholder="Tools, comma separated" value={tools}
          onChange={(e) => setTools(e.target.value)} />
        <textarea className={input} rows={3} placeholder="Short summary" value={summary}
          onChange={(e) => setSummary(e.target.value)} />
        <label className="block text-sm">
          Thumbnail {existingThumb && !thumb && <span className="text-slate-400">(current one is kept)</span>}
          <input type="file" accept="image/*" className="mt-1 block text-sm"
            onChange={(e) => setThumb(e.target.files?.[0] ?? null)} />
        </label>
      </div>

      <div className="space-y-2 rounded-lg border bg-white p-3">
        <p className="text-sm font-semibold">App link</p>
        <input className={input} placeholder="https://yourname.users.earthengine.app/view/your-app" value={url}
          onChange={(e) => { setUrl(e.target.value); setCheck(null); }} />
        <div className="flex gap-2">
          <button onClick={runCheck} disabled={checking} className="rounded border px-3 py-1.5 text-sm disabled:opacity-50">
            {checking ? "Checking..." : "Check if it can be embedded"}
          </button>
          <button onClick={() => setPreview((p) => !p)} className="rounded border px-3 py-1.5 text-sm">
            {preview ? "Hide preview" : "Preview"}
          </button>
        </div>
        {check && <p className={`rounded p-2 text-sm ${CHECK_STYLE[check.status]}`}>{check.detail}</p>}
        {preview && /^https:\/\//i.test(url.trim()) && (
          <iframe
            src={url.trim()}
            title="preview"
            className="h-72 w-full rounded border"
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          />
        )}

        <label className="block text-sm">
          How should visitors see it?
          <select className={input} value={mode} onChange={(e) => setMode(e.target.value as "embed" | "link")}>
            <option value="embed">Inside my site (plus a button to open in a new page)</option>
            <option value="link">Open in a new page only</option>
          </select>
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Published
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button onClick={save} disabled={saving}
        className="w-full rounded bg-blue-600 py-2.5 font-medium text-white disabled:opacity-50">
        {saving ? "Saving..." : "Save"}
      </button>
    </main>
  );
}
