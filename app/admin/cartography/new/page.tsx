"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import {
  desktopPreset,
  mergeSettings,
  newProfile,
  newSection,
  type SectionImage,
  type SiteSettings,
} from "@/lib/siteSettings";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const input = "w-full rounded border px-3 py-2 text-sm";

export default function NewCartographyPage() {
  const session = useAdminSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [tools, setTools] = useState("QGIS");
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [description, setDescription] = useState("");
  const [mapFile, setMapFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!mapFile) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(mapFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [mapFile]);

  if (!session) return <p className="p-6 text-slate-500">Loading...</p>;

  async function save() {
    setError("");
    if (!title.trim()) return setError("Title is required.");
    if (!mapFile) return setError("Please upload a PNG, JPG, or WEBP map file.");
    setSaving(true);
    try {
      const bucket = supabase.storage.from("geodata");
      const ext = mapFile.name.split(".").pop() || "png";
      const path = `cartography/${slugify(title) || "map"}-${Date.now()}.${ext}`;
      const { error: upErr } = await bucket.upload(path, mapFile);
      if (upErr) throw upErr;
      const publicUrl = bucket.getPublicUrl(path).data.publicUrl;

      // 1. Load existing site_settings
      const { data: row, error: fetchErr } = await supabase
        .from("site_settings")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (fetchErr) throw fetchErr;

      let settings: SiteSettings = mergeSettings(row?.data);

      // Ensure desktop preset & primary profile section exist so "carto albums" window is connected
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

      const newPlate: SectionImage = {
        id: `carto-${Date.now().toString(36)}`,
        url: publicUrl,
        title: title.trim(),
        alt: title.trim(),
        caption: description.trim() || undefined,
        category: category.trim() || undefined,
        tools: tools.trim() || undefined,
        year: year.trim() || undefined,
      };

      const curProfile = { ...newProfile(), ...(sections[primaryIdx].profile ?? {}) };
      sections[primaryIdx] = {
        ...sections[primaryIdx],
        profile: {
          ...curProfile,
          gallery: [newPlate, ...(curProfile.gallery ?? [])],
        },
      };

      // Guarantee "win-albums" section & "albums" desktop icon point to this profile data
      const hasWinAlbums = sections.some((s) => s.id === "win-albums");
      if (!hasWinAlbums) {
        sections.push(
          newSection("profile", {
            id: "win-albums",
            visible: false,
            sourceId: primaryId,
            profileShow: ["gallery"],
            bgColor: "#f5f5f7",
            textColor: "#1d1d1f",
          })
        );
      } else {
        sections = sections.map((s) =>
          s.id === "win-albums"
            ? {
                ...s,
                type: "profile",
                sourceId: primaryId,
                profileShow: s.profileShow?.includes("gallery") ? s.profileShow : ["gallery"],
              }
            : s
        );
      }

      const desktop = settings.desktop;
      if (desktop) {
        const hasIcon = desktop.icons.some((ic) => ic.id === "albums" || ic.sectionIds.includes("win-albums"));
        const updatedIcons = hasIcon
          ? desktop.icons.map((ic) =>
              ic.id === "albums" && !ic.sectionIds.includes("win-albums")
                ? { ...ic, sectionIds: [...ic.sectionIds, "win-albums"] }
                : ic
            )
          : [
              ...desktop.icons,
              {
                id: "albums",
                label: "carto albums",
                style: "album" as const,
                color: "#ec4899",
                sectionIds: ["win-albums"],
                windowSize: "lg" as const,
                x: 54,
                y: 50,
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
        <h1 className="text-xl font-bold">New cartography</h1>
        <p className="text-xs text-slate-500">
          Publishes directly into your zoomable <strong>carto albums</strong> window on the landing page.
        </p>
      </div>

      <div className="space-y-2">
        <input
          className={input}
          placeholder="Map title (e.g. Bathymetry & KKPRL Zoning — Teluk Banten)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            className={input}
            placeholder="Category (e.g. Marine Spatial)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <input
            className={input}
            placeholder="Tools, comma separated (QGIS, GEE)"
            value={tools}
            onChange={(e) => setTools(e.target.value)}
          />
          <input
            className={input}
            placeholder="Year (e.g. 2026)"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
        <textarea
          className={input}
          rows={3}
          placeholder="Description shown below the map and inside the zoom lightbox"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <label className="block text-sm">
          Cartography map file (PNG, JPG, WEBP — high resolution supported for zoom)
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="mt-1 block text-sm"
            onChange={(e) => setMapFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {/* Live Carto Album Card Preview */}
      {previewUrl && (
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <p className="border-b bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500">
            Preview (how it appears in Carto Albums &amp; zoom modal)
          </p>
          <div className="flex max-h-80 items-center justify-center bg-slate-100 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={title} className="max-h-72 w-auto rounded object-contain shadow" />
          </div>
          <div className="border-t p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">{title || "Untitled Map"}</p>
              {category && (
                <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-xs font-medium text-pink-700">
                  {category}
                </span>
              )}
            </div>
            {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
            <p className="mt-1.5 text-xs text-slate-400">{[year, tools].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded bg-pink-600 py-2.5 font-medium text-white hover:bg-pink-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save cartography"}
      </button>
    </main>
  );
}
