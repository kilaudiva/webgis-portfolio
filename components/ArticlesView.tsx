"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { safeHref, type ArticleItem as BaseArticle } from "@/lib/siteSettings";

// Extra optional fields this view reads. Declared here so the build passes
// even if ArticleItem in lib/siteSettings.ts does not list them yet.
type ArticleItem = BaseArticle &
  Partial<{
    id: string;
    title: string;
    subtitle: string;
    summary: string;
    category: string;
    date: string;
    coverUrl: string;
    externalUrl: string;
    body: string;
    tags: string;
    published: boolean;
  }>;

export default function ArticlesView({ items }: { items: ArticleItem[] }) {
  const published = items.filter((a) => a.published !== false);
  const [cat, setCat] = useState<string>("All");
  const [openArticle, setOpenArticle] = useState<ArticleItem | null>(null);

  const categories = Array.from(new Set(published.map((a) => a.category?.trim()).filter(Boolean))) as string[];
  const filtered = cat === "All" ? published : published.filter((a) => a.category?.trim() === cat);

  if (published.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
        No articles yet. Add them in the admin under <strong>Articles</strong>.
      </div>
    );
  }

  if (openArticle) {
    const ext = safeHref(openArticle.externalUrl);
    return (
      <article className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setOpenArticle(null)}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            &larr; Back to articles
          </button>
          {ext && (
            <a
              href={ext}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Open original link &nearr;
            </a>
          )}
        </div>

        {openArticle.coverUrl && /^https?:\/\//.test(openArticle.coverUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={openArticle.coverUrl}
            alt={openArticle.title}
            className="max-h-72 w-full rounded-xl object-cover"
          />
        )}

        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {openArticle.category && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                {openArticle.category}
              </span>
            )}
            {openArticle.date && <span>{openArticle.date}</span>}
          </div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">{openArticle.title}</h2>
          {openArticle.subtitle && <p className="mt-1 text-sm text-slate-600">{openArticle.subtitle}</p>}
        </div>

        <div className="md prose-sm max-w-none leading-relaxed text-slate-800">
          <ReactMarkdown>{openArticle.body ?? ""}</ReactMarkdown>
        </div>

        {openArticle.tags && (
          <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
            {openArticle.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
              <span key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                #{t}
              </span>
            ))}
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="space-y-4">
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {["All", ...categories].map((c) => {
            const count = c === "All" ? published.length : published.filter((a) => a.category?.trim() === c).length;
            const on = cat === c;
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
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

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((a) => (
          <article
            key={a.id}
            onClick={() => setOpenArticle(a)}
            className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {a.coverUrl && /^https?:\/\//.test(a.coverUrl) && (
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={a.coverUrl}
                  alt={a.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
            )}
            <div className="flex flex-1 flex-col justify-between space-y-2 p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  {a.category && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                      {a.category}
                    </span>
                  )}
                  {a.date && <span>{a.date}</span>}
                </div>
                <h3 className="font-bold leading-snug text-slate-900 group-hover:text-blue-600">{a.title}</h3>
                {a.subtitle && <p className="text-xs font-medium text-slate-600">{a.subtitle}</p>}
                {a.summary && <p className="line-clamp-3 text-xs leading-relaxed text-slate-600">{a.summary}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 text-xs font-medium text-blue-600">
                <span>Read article &rarr;</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
