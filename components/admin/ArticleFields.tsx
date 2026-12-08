"use client";

import { useState } from "react";
import { uploadPublic } from "@/lib/upload";

// This editor defines the article fields itself, so the build no longer depends on
// which fields lib/siteSettings.ts declares (it may be an older version).
type ArticleItem = {
  id: string;
  title: string;
  body: string;
  published: boolean;
  subtitle?: string;
  date?: string;
  category?: string;
  tags?: string;
  summary?: string;
  coverUrl?: string;
  externalUrl?: string;
};

const input = "w-full rounded border px-2.5 py-1.5 text-sm";

export default function ArticleFields({
  articles: rawArticles,
  onChange,
}: {
  articles: any[];
  onChange: (items: any[]) => void;
}) {
  const articles = rawArticles as ArticleItem[];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  function addNew() {
    const id = `art-${Math.random().toString(36).slice(2, 7)}`;
    const next: ArticleItem = {
      id,
      title: "Untitled article",
      subtitle: "",
      date: new Date().toISOString().slice(0, 10),
      category: "Spatial Analysis",
      tags: "",
      summary: "",
      body: "Write your article in **Markdown** here...",
      published: true,
    };
    onChange([next, ...articles]);
    setEditingId(id);
  }

  function update(id: string, patch: Partial<ArticleItem>) {
    onChange(articles.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= articles.length) return;
    const copy = [...articles];
    [copy[idx], copy[j]] = [copy[j], copy[idx]];
    onChange(copy);
  }

  async function uploadCover(id: string, file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return setStatus("Use PNG, JPG, WEBP or GIF.");
    if (file.size > 8 * 1024 * 1024) return setStatus("File is over 8 MB.");
    setStatus("Uploading cover...");
    try {
      const url = await uploadPublic(file, "site");
      update(id, { coverUrl: url });
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  async function insertInlineImage(a: ArticleItem, file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return setStatus("Use PNG, JPG, WEBP or GIF.");
    if (file.size > 8 * 1024 * 1024) return setStatus("File is over 8 MB.");
    setStatus("Uploading inline image...");
    try {
      const url = await uploadPublic(file, "site");
      update(a.id, { body: `${a.body}\n\n![${file.name.replace(/\.[^.]+$/, "")}](${url})\n` });
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-white p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Articles &amp; Field Notes ({articles.length})</p>
          <p className="text-xs text-slate-500">Create full articles just like projects. They appear inside any Articles section/window.</p>
        </div>
        <button
          type="button"
          onClick={addNew}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
        >
          + New article
        </button>
      </div>

      {status && <p className="text-xs text-slate-600">{status}</p>}

      {articles.length === 0 && (
        <p className="rounded border border-dashed p-4 text-center text-xs text-slate-500">
          No articles yet. Click <strong>+ New article</strong> to write your first post.
        </p>
      )}

      <div className="space-y-2">
        {articles.map((a, idx) => {
          const isOpen = editingId === a.id;
          return (
            <div key={a.id} className="rounded-lg border border-slate-200 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {a.title || "Untitled"}{" "}
                    {!a.published && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600">Draft</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {[a.category, a.date].filter(Boolean).join(" · ") || "No category/date"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  <button type="button" onClick={() => move(idx, -1)} className="underline">Up</button>
                  <button type="button" onClick={() => move(idx, 1)} className="underline">Down</button>
                  <button
                    type="button"
                    onClick={() => setEditingId(isOpen ? null : a.id)}
                    className="rounded border px-2 py-1 font-medium"
                  >
                    {isOpen ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete article "${a.title}"?`)) onChange(articles.filter((x) => x.id !== a.id));
                    }}
                    className="text-red-600 underline"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 space-y-2 border-t pt-3">
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={a.published}
                      onChange={(e) => update(a.id, { published: e.target.checked })}
                    />
                    Published (visible on live site)
                  </label>

                  <input
                    className={input}
                    placeholder="Article title"
                    value={a.title}
                    onChange={(e) => update(a.id, { title: e.target.value })}
                  />
                  <input
                    className={input}
                    placeholder="Subtitle (optional)"
                    value={a.subtitle ?? ""}
                    onChange={(e) => update(a.id, { subtitle: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className={input}
                      placeholder="Category (e.g. Remote Sensing)"
                      value={a.category ?? ""}
                      onChange={(e) => update(a.id, { category: e.target.value })}
                    />
                    <input
                      className={input}
                      type="date"
                      value={a.date ?? ""}
                      onChange={(e) => update(a.id, { date: e.target.value })}
                    />
                  </div>
                  <input
                    className={input}
                    placeholder="Tags, comma separated (e.g. QGIS, Sentinel-2, Urban)"
                    value={a.tags ?? ""}
                    onChange={(e) => update(a.id, { tags: e.target.value })}
                  />
                  <textarea
                    className={input}
                    rows={2}
                    placeholder="Short summary shown on the article card"
                    value={a.summary ?? ""}
                    onChange={(e) => update(a.id, { summary: e.target.value })}
                  />

                  <div className="space-y-1 text-xs">
                    <p className="font-medium">Cover image (optional)</p>
                    <input type="file" accept="image/*" onChange={(e) => uploadCover(a.id, e.target.files?.[0])} />
                    {a.coverUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={a.coverUrl} alt="" className="h-12 w-20 rounded object-cover" />
                        <button
                          type="button"
                          onClick={() => update(a.id, { coverUrl: undefined })}
                          className="text-red-600 underline"
                        >
                          Remove cover
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Body (Markdown)</span>
                      <label className="cursor-pointer text-blue-600 underline">
                        + Insert photo into text
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            insertInlineImage(a, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                    <textarea
                      className={input}
                      rows={8}
                      placeholder="Write your full article in Markdown..."
                      value={a.body}
                      onChange={(e) => update(a.id, { body: e.target.value })}
                    />
                  </div>

                  <input
                    className={input}
                    placeholder="External link (optional, e.g. Medium / Substack / Journal URL)"
                    value={a.externalUrl ?? ""}
                    onChange={(e) => update(a.id, { externalUrl: e.target.value })}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
