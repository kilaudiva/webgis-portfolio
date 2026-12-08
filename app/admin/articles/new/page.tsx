"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import {
  desktopPreset,
  mergeSettings,
  newProfile,
  newSection,
  type ArticleItem,
  type SiteSettings,
} from "@/lib/siteSettings";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const input = "w-full rounded border px-3 py-2 text-sm";

export default function NewArticlePage() {
  const session = useAdminSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Spatial Analysis");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [tags, setTags] = useState("");
  const [body, setBody] = useState("");
  const [cover, setCover] = useState<File | null>(null);
  const [inlineImgStatus, setInlineImgStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!session) return <p className="p-6 text-slate-500">Loading...</p>;

  async function insertInlinePhoto(file?: File) {
    if (!file) return;
    setInlineImgStatus("Uploading inline image...");
    try {
      const bucket = supabase.storage.from("geodata");
      const ext = file.name.split(".").pop() || "png";
      const path = `articles/inline-${Date.now()}.${ext}`;
      const { error: upErr } = await bucket.upload(path, file);
      if (upErr) throw upErr;
      const url = bucket.getPublicUrl(path).data.publicUrl;
      const alt = file.name.replace(/\.[^.]+$/, "");
      setBody((prev) => `${prev}\n\n![${alt}](${url})\n`);
      setInlineImgStatus("");
    } catch (e: any) {
      setInlineImgStatus(`Image upload failed: ${e.message ?? e}`);
    }
  }

  async function save() {
    setError("");
    if (!title.trim() || !body.trim()) {
      return setError("Title and article body are required.");
    }
    setSaving(true);
    try {
      const bucket = supabase.storage.from("geodata");

      let coverUrl: string | undefined;
      if (cover) {
        const ext = cover.name.split(".").pop() || "jpg";
        const path = `articles/${slugify(title) || "cover"}-${Date.now()}.${ext}`;
        const { error: upErr } = await bucket.upload(path, cover);
        if (upErr) throw upErr;
        coverUrl = bucket.getPublicUrl(path).data.publicUrl;
      }

      // 1. Load existing site_settings
      const { data: row, error: fetchErr } = await supabase
        .from("site_settings")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (fetchErr) throw fetchErr;

      let settings: SiteSettings = mergeSettings(row?.data);

      // Ensure desktop preset & primary profile section exist so "my articles" window is connected
      if (settings.layout === "desktop" && (!settings.desktop?.icons || settings.desktop.icons.length === 0)) {
        settings = desktopPreset(settings);
      }

      let primaryIdx = settings.sections.findIndex((s) => s.type === "profile" && !s.sourceId);
      if (primaryIdx < 0) {
        primaryIdx = settings.sections.findIndex((s) => s.type === "profile");
      }

      let sections = [...settings.sections];
      let primaryId: string;

      if (primaryIdx < 0) {
        primaryId = "profile";
        sections.push(
          newSection("profile", {
            id: primaryId,
            visible: false,
            bgColor: "#f5f5f7",
            textColor: "#1d1d1f",
            profile: newProfile(),
          })
        );
        primaryIdx = sections.length - 1;
      } else {
        primaryId = sections[primaryIdx].id;
      }

      const newArticle: ArticleItem = {
        id: `art-${Date.now().toString(36)}`,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        category: category.trim() || undefined,
        date: date.trim() || undefined,
        tags: tags.trim() || undefined,
        coverUrl,
        body: body.trim(),
      };

      const curProfile = { ...newProfile(), ...(sections[primaryIdx].profile ?? {}) };
      sections[primaryIdx] = {
        ...sections[primaryIdx],
        profile: {
          ...curProfile,
          articles: [newArticle, ...(curProfile.articles ?? [])],
        },
      };

      // Guarantee "win-articles" section & "articles" desktop icon point to this profile data
      const hasWinArticles = sections.some((s) => s.id === "win-articles");
      if (!hasWinArticles) {
        sections.push(
          newSection("profile", {
            id: "win-articles",
            visible: false,
            sourceId: primaryId,
            profileShow: ["articles"],
            bgColor: "#fffdf9",
            textColor: "#1d1d1f",
          })
        );
      } else {
        sections = sections.map((s) =>
          s.id === "win-articles"
            ? {
                ...s,
                type: "profile",
                sourceId: primaryId,
                profileShow: s.profileShow?.includes("articles") ? s.profileShow : ["articles"],
              }
            : s
        );
      }

      const desktop = settings.desktop;
      if (desktop) {
        const hasIcon = desktop.icons.some((ic) => ic.id === "articles" || ic.sectionIds.includes("win-articles"));
        const updatedIcons = hasIcon
          ? desktop.icons.map((ic) =>
              ic.id === "articles" && !ic.sectionIds.includes("win-articles")
                ? { ...ic, sectionIds: [...ic.sectionIds, "win-articles"] }
                : ic
            )
          : [
              ...desktop.icons,
              {
                id: "articles",
                label: "my articles",
                style: "notes" as const,
                color: "#10b981",
                sectionIds: ["win-articles"],
                windowSize: "lg" as const,
                x: 32,
                y: 56,
              },
            ];
        settings = { ...settings, sections, desktop: { ...desktop, icons: updatedIcons } };
      } else {
        settings = { ...settings, sections };
      }

      const { error: saveErr } = await supabase
        .from("site_settings")
        .upsert({ id: "main", data: settings, updated_at: new Date().toISOString() });
      if (saveErr) throw saveErr;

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
      <div>
        <h1 className="text-xl font-bold">New article</h1>
        <p className="text-xs text-slate-500">
          Publishes directly into your <strong>my articles</strong> window on the landing page.
        </p>
      </div>

      <div className="space-y-2">
        <input
          className={input}
          placeholder="Article title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          className={input}
          placeholder="Subtitle or short abstract (optional)"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            className={input}
            placeholder="Category (e.g. Marine Spatial)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <input
            type="date"
            className={input}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <input
            className={input}
            placeholder="Tags, comma separated (QGIS, KKPRL)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>
        <label className="block text-sm">
          Cover image (optional)
          <input
            type="file"
            accept="image/*"
            className="mt-1 block text-sm"
            onChange={(e) => setCover(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold">Article content (Markdown)</label>
          <label className="cursor-pointer rounded border bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-50">
            + Insert photo in text
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                insertInlinePhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {inlineImgStatus && <p className="text-xs text-blue-600">{inlineImgStatus}</p>}
        <textarea
          className={input}
          rows={10}
          placeholder={"Write your article in Markdown...\n\n## Methodology\nExplain your spatial analysis, datasets, and findings."}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </div>

      {body.trim() && (
        <div className="rounded-lg border bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Live Preview</p>
          <h2 className="text-lg font-bold">{title || "Untitled Article"}</h2>
          {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
          <div className="md mt-3 text-sm leading-relaxed text-slate-800">
            <ReactMarkdown>{body}</ReactMarkdown>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded bg-emerald-600 py-2.5 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save article"}
      </button>
    </main>
  );
}
