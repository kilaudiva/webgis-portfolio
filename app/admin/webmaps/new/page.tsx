"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import {
  desktopPreset,
  mergeSettings,
  newProfile,
  newSection,
  type SiteSettings,
  type WebMapLinkItem,
} from "@/lib/siteSettings";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const input = "w-full rounded border px-3 py-2 text-sm";

function detectPlatform(url: string): string {
  const u = url.toLowerCase();
  if (u.includes("earthengine.app") || u.includes("google.com/earth")) return "Google Earth Engine";
  if (u.includes("arcgis.com") || u.includes("arcgisonline")) return "ArcGIS Online";
  if (u.includes("mapbox.com")) return "Mapbox";
  if (u.includes("felt.com")) return "Felt";
  if (u.includes("kepler.gl")) return "Kepler.gl";
  return "WebGIS App";
}

export default function NewWebMapPage() {
  const session = useAdminSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState("");
  const [category, setCategory] = useState("WebGIS App");
  const [tools, setTools] = useState("Google Earth Engine");
  const [summary, setSummary] = useState("");
  const [thumb, setThumb] = useState<File | null>(null);
  const [displayMode, setDisplayMode] = useState<"embed" | "new_tab">("embed");
  const [linkToPortfolio, setLinkToPortfolio] = useState(true);
  const [linkToLandingDesktop, setLinkToLandingDesktop] = useState(true);
  const [published, setPublished] = useState(true);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!session) return <p className="p-6 text-slate-500">Loading...</p>;

  const validUrl = /^https?:\/\//i.test(url.trim());

  async function save() {
    setError("");
    if (!title.trim() || !slug.trim()) return setError("Title and slug are required.");
    if (!validUrl) return setError("Please enter a valid https:// webmap URL (GEE, ArcGIS Online, etc.).");
    setSaving(true);
    let createdProjectId: string | null = null;

    try {
      const bucket = supabase.storage.from("geodata");

      let thumbnail_url: string | null = null;
      if (thumb) {
        const ext = thumb.name.split(".").pop() || "png";
        const path = `thumbnails/webmap-${slug}-${Date.now()}.${ext}`;
        const { error: upErr } = await bucket.upload(path, thumb);
        if (upErr) throw upErr;
        thumbnail_url = bucket.getPublicUrl(path).data.publicUrl;
      }

      const detectedPlatform = platform.trim() || detectPlatform(url.trim());
      const toolList = tools
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (detectedPlatform && !toolList.some((t) => t.toLowerCase() === detectedPlatform.toLowerCase())) {
        toolList.unshift(detectedPlatform);
      }

      // 1. Link into `projects` table so it appears inside "my portfolio" gallery & has its own /projects/[slug] route
      if (linkToPortfolio) {
        // Store webmap metadata cleanly in projects (compatible with Phase 10 web app links or standard project row)
        const basePayload: Record<string, any> = {
          title: title.trim(),
          slug,
          summary: summary.trim() || `${detectedPlatform} interactive webmap`,
          category: category.trim() || "WebGIS App",
          thumbnail_url,
          published,
          tools: toolList,
        };

        // Try inserting with external_url / embed_mode columns (Phase 10 schema); fallback gracefully if schema lacks those columns
        let { data: proj, error: pErr } = await supabase
          .from("projects")
          .insert({
            ...basePayload,
            external_url: url.trim(),
            embed_mode: displayMode,
          })
          .select()
          .single();

        if (pErr && /column .* does not exist/i.test(pErr.message)) {
          const fallback = await supabase
            .from("projects")
            .insert({
              ...basePayload,
              summary: `${summary.trim() ? summary.trim() + " — " : ""}Live WebMap: ${url.trim()}`,
            })
            .select()
            .single();
          proj = fallback.data;
          pErr = fallback.error;
        }

        if (pErr) throw pErr;
        createdProjectId = proj?.id ?? null;
      }

      // 2. Save into `site_settings` so it runs directly on the Landing Page (inside webmap popup + Open in new page button)
      const { data: row, error: fetchErr } = await supabase
        .from("site_settings")
        .select("data")
        .eq("id", "main")
        .maybeSingle();
      if (fetchErr) throw fetchErr;

      let settings: SiteSettings = mergeSettings(row?.data);
      if (settings.layout === "desktop" && (!settings.desktop?.icons || settings.desktop.icons.length === 0)) {
        settings = desktopPreset(settings);
      }

      let primaryIdx = settings.sections.findIndex((s) => s.type === "profile" && !s.sourceId);
      if (primaryIdx < 0) primaryIdx = settings.sections.findIndex((s) => s.type === "profile");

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

      const newWebmap: WebMapLinkItem = {
        id: `wm-${Date.now().toString(36)}`,
        title: title.trim(),
        slug,
        url: url.trim(),
        platform: detectedPlatform,
        category: category.trim() || "WebGIS App",
        tools: toolList.join(", "),
        summary: summary.trim() || undefined,
        thumbnailUrl: thumbnail_url ?? undefined,
        displayMode,
        projectId: createdProjectId ?? undefined,
        createdAt: new Date().toISOString().slice(0, 10),
      };

      const curProfile = { ...newProfile(), ...(sections[primaryIdx].profile ?? {}) };
      sections[primaryIdx] = {
        ...sections[primaryIdx],
        profile: {
          ...curProfile,
          webmaps: [newWebmap, ...(curProfile.webmaps ?? [])],
        },
      };

      // Ensure "win-webmaps" section & "webmaps" desktop icon exist if linked to landing page
      if (linkToLandingDesktop) {
        const hasWinWebmaps = sections.some((s) => s.id === "win-webmaps");
        if (!hasWinWebmaps) {
          sections.push(
            newSection("profile", {
              id: "win-webmaps",
              visible: false,
              sourceId: primaryId,
              profileShow: ["webmaps"],
              bgColor: "#f8fafc",
              textColor: "#0f172a",
            })
          );
        } else {
          sections = sections.map((s) =>
            s.id === "win-webmaps"
              ? {
                  ...s,
                  type: "profile",
                  sourceId: primaryId,
                  profileShow: s.profileShow?.includes("webmaps") ? s.profileShow : ["webmaps"],
                }
              : s
          );
        }

        const desktop = settings.desktop;
        if (desktop) {
          const hasIcon = desktop.icons.some((ic) => ic.id === "webmaps" || ic.sectionIds.includes("win-webmaps"));
          const updatedIcons = hasIcon
            ? desktop.icons.map((ic) =>
                ic.id === "webmaps" && !ic.sectionIds.includes("win-webmaps")
                  ? { ...ic, sectionIds: [...ic.sectionIds, "win-webmaps"] }
                  : ic
              )
            : [
                ...desktop.icons,
                {
                  id: "webmaps",
                  label: "webmaps",
                  style: "map" as const,
                  color: "#0891b2",
                  sectionIds: ["win-webmaps"],
                  windowSize: "lg" as const,
                  x: 74,
                  y: 36,
                },
              ];
          settings = { ...settings, sections, desktop: { ...desktop, icons: updatedIcons } };
        } else {
          settings = { ...settings, sections };
        }
      } else {
        settings = { ...settings, sections };
      }

      const { error: saveErr } = await supabase
        .from("site_settings")
        .upsert({ id: "main", data: settings, updated_at: new Date().toISOString() });
      if (saveErr) throw saveErr;

      router.push("/admin");
    } catch (e: any) {
      if (createdProjectId) {
        await supabase.from("projects").delete().eq("id", createdProjectId);
      }
      setError(e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <Link href="/admin" className="text-sm text-blue-600">&larr; Back</Link>
      <div>
        <h1 className="text-xl font-bold">New webmap (by link)</h1>
        <p className="text-xs text-slate-500">
          Embed a Google Earth Engine App, ArcGIS Online WebMap, Felt, or custom WebGIS URL—run it right inside your site and open in a new page.
        </p>
      </div>

      <div className="space-y-2.5 rounded-lg border bg-white p-4">
        <input
          className={input}
          placeholder="WebMap title (e.g. Mangrove Canopy Change Explorer — Google Earth Engine)"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
        <input
          className={input}
          placeholder="slug"
          value={slug}
          onChange={(e) => {
            setSlug(slugify(e.target.value));
            setSlugTouched(true);
          }}
        />
        <div className="space-y-1">
          <input
            className={input}
            placeholder="https://username.users.earthengine.app/view/your-app or https://www.arcgis.com/apps/..."
            value={url}
            onChange={(e) => {
              const val = e.target.value;
              setUrl(val);
              if (!platform) setPlatform(detectPlatform(val));
            }}
          />
          <p className="text-[11px] text-slate-500">
            Supports Google Earth Engine Apps, ArcGIS Online / Instant Apps / Experience Builder, Mapbox, Felt, or any HTTPS WebGIS link.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            className={input}
            placeholder="Platform (e.g. Google Earth Engine)"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          />
          <input
            className={input}
            placeholder="Category (e.g. Coastal Monitoring)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <input
            className={input}
            placeholder="Tools (GEE, Sentinel-2, ArcGIS)"
            value={tools}
            onChange={(e) => setTools(e.target.value)}
          />
        </div>

        <textarea
          className={input}
          rows={3}
          placeholder="Short description of what this interactive webmap shows..."
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />

        <label className="block text-sm">
          Thumbnail image (optional)
          <input
            type="file"
            accept="image/*"
            className="mt-1 block text-sm"
            onChange={(e) => setThumb(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {/* Display & Linking Options */}
      <div className="space-y-2.5 rounded-lg border bg-white p-4 text-sm">
        <p className="font-semibold">How visitors run this WebMap</p>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="displayMode"
            checked={displayMode === "embed"}
            onChange={() => setDisplayMode("embed")}
            className="mt-1"
          />
          <span>
            <strong>Run inside my web + Open in new page button</strong> (embeds live interactive map directly inside your window/page, with a button to launch full-screen in a new tab)
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="displayMode"
            checked={displayMode === "new_tab"}
            onChange={() => setDisplayMode("new_tab")}
            className="mt-1"
          />
          <span>
            <strong>Card that opens in a new page</strong> (best if the external host blocks iframe embedding via X-Frame-Options)
          </span>
        </label>

        <div className="my-2 border-t pt-2 space-y-1.5">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={linkToPortfolio}
              onChange={(e) => setLinkToPortfolio(e.target.checked)}
            />
            <span>Also link as a Project in <strong>My Portfolio</strong> gallery</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={linkToLandingDesktop}
              onChange={(e) => setLinkToLandingDesktop(e.target.checked)}
            />
            <span>Show on Landing Page desktop (<strong>webmaps</strong> icon &amp; popup window)</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            <span>Publish immediately</span>
          </label>
        </div>
      </div>

      {/* Live Iframe Embed Test Preview */}
      {validUrl && (
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-2">
            <span className="text-xs font-semibold text-slate-600">
              Live Embed Test ({platform || detectPlatform(url)})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLivePreview((v) => !v)}
                className="rounded border bg-white px-2.5 py-1 text-xs hover:bg-slate-100"
              >
                {showLivePreview ? "Hide iframe" : "Test iframe"}
              </button>
              <a
                href={url.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded bg-cyan-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-cyan-700"
              >
                Open in new page &nearr;
              </a>
            </div>
          </div>
          {showLivePreview && (
            <div className="relative h-80 w-full bg-slate-100">
              <iframe
                src={url.trim()}
                title={title || "WebMap Preview"}
                className="h-full w-full border-0"
                allow="geolocation; fullscreen"
                loading="lazy"
              />
            </div>
          )}
          <p className="bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
            If the frame above stays blank or shows a refused-to-connect message, that host blocks iframes—switch to <strong>Card that opens in a new page</strong> above.
          </p>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded bg-cyan-600 py-2.5 font-medium text-white hover:bg-cyan-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save webmap"}
      </button>
    </main>
  );
}
