"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import type { ArticleItem } from "@/lib/siteSettings";

const input = "w-full rounded border px-2 py-1.5 text-sm";
const EMPTY = { title: "", subtitle: "", coverUrl: "", category: "", body: "", embeddable: false };

/** "my-first-map-1a2b3c4d" -> "My first map" (used when the site will not share its title) */
function titleFromUrl(u: URL) {
  const slug = u.pathname.split("/").filter(Boolean).pop() ?? "";
  const words = slug.replace(/-[0-9a-f]{8,}$/i, "").replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function AddArticleByLink({ onAdd }: { onAdd: (a: ArticleItem) => Promise<string | void> }) {
  const [url, setUrl] = useState("");
  const [draft, setDraft] = useState<typeof EMPTY | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const set = (p: Partial<typeof EMPTY>) => setDraft((d) => (d ? { ...d, ...p } : d));

  async function getDetails() {
    let parsed: URL;
    try {
      parsed = new URL(url.trim());
      if (!/^https?:$/.test(parsed.protocol)) throw new Error();
    } catch {
      return setMsg("Paste a full link that starts with https://");
    }
    setBusy(true);
    setMsg("");
    const next = { ...EMPTY, title: titleFromUrl(parsed) };
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/link-preview", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token}` },
        body: JSON.stringify({ url: parsed.href }),
      });
      const info = await res.json();
      if (!res.ok) setMsg(`${info.error} Fill in the details yourself.`);
      else
        Object.assign(next, {
          title: info.title || next.title,
          subtitle: info.subtitle,
          coverUrl: info.coverUrl,
          body: info.body ?? "",
          embeddable: info.embeddable,
        });
      if (info.note) setMsg(info.note);
    } catch {
      setMsg("Could not read the link. Fill in the details yourself.");
    }
    setDraft(next);
    setBusy(false);
  }

  async function add() {
    if (!draft?.title.trim()) return setMsg("Add a title first.");
    setBusy(true);
    const error = await onAdd({
      id: `art-${Math.random().toString(36).slice(2, 9)}`,
      ...draft,
      title: draft.title.trim(),
      url: new URL(url.trim()).href,
      date: new Date().toISOString().slice(0, 10),
    });
    setBusy(false);
    if (error) return setMsg(`Could not save: ${error}`);
    setUrl("");
    setDraft(null);
    setMsg("Article added. The live site updates within a minute.");
  }

  const field = (label: string, key: "title" | "subtitle" | "coverUrl" | "category") => (
    <label className="block text-sm">
      {label}
      <input className={input} value={draft![key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="space-y-2 rounded-lg border bg-white p-3">
      <p className="text-sm font-semibold">Add an article by link</p>
      <div className="flex gap-2">
        <input
          className={input}
          type="url"
          aria-label="Article link"
          placeholder="Medium, LinkedIn, blog or PDF link"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setDraft(null);
          }}
        />
        <button type="button" disabled={busy || !url.trim()} onClick={getDetails} className="shrink-0 rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Get details
        </button>
      </div>

      {draft && (
        <div className="space-y-2">
          {field("Title", "title")}
          {field("Short description", "subtitle")}
          {field("Cover image link", "coverUrl")}
          {field("Category", "category")}
          <p className="text-xs text-slate-600">
            {draft.body
              ? "Article text is filled in below. Visitors will read it on your site."
              : draft.embeddable
              ? "This page can be shown inside your site."
              : "This site may not allow being shown inside yours. To let visitors read it on your site, paste the article text below."}
          </p>
          <label className="block text-sm">
            Article text (optional, Markdown)
            <textarea className={input} rows={5} value={draft.body} onChange={(e) => set({ body: e.target.value })} />
          </label>
          <button type="button" disabled={busy} onClick={add} className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
            Add article
          </button>
        </div>
      )}
      {msg && <p role="status" className="text-xs font-medium text-blue-700">{msg}</p>}
    </div>
  );
}
