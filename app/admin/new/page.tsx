"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import MapViewer, { ESRI_BASEMAPS, type EsriBasemapKey } from "@/components/MapViewer";
import LayerForm, { DraftLayer, newDraft } from "@/components/admin/LayerForm";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import type { CameraState, MapLayer } from "@/lib/types";

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const input = "w-full rounded border px-3 py-2 text-sm";

export default function NewProject() {
  const session = useAdminSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState("");
  const [tools, setTools] = useState("");
  const [summary, setSummary] = useState("");
  const [basemap, setBasemap] = useState<EsriBasemapKey>("esri_topographic");
  const [osmTileUrl, setOsmTileUrl] = useState("");
  const [osmApiKey, setOsmApiKey] = useState("");
  const [thumb, setThumb] = useState<File | null>(null);
  const [published, setPublished] = useState(false);
  const [drafts, setDrafts] = useState<DraftLayer[]>([newDraft()]);
  const [camera, setCamera] = useState<CameraState | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const effectiveOsmUrl = useMemo(() => {
    const raw = osmTileUrl.trim();
    if (!raw) return "";
    if (!osmApiKey.trim()) return raw;
    return raw.includes("{apiKey}")
      ? raw.replace("{apiKey}", osmApiKey.trim())
      : raw.includes("?")
      ? `${raw}&apikey=${encodeURIComponent(osmApiKey.trim())}`
      : `${raw}?apikey=${encodeURIComponent(osmApiKey.trim())}`;
  }, [osmTileUrl, osmApiKey]);

  const previewLayers: MapLayer[] = useMemo(
    () =>
      drafts
        .map((d, i) => ({
          id: d.key,
          project_id: "",
          name: d.name || `Layer ${i + 1}`,
          layer_type: d.type,
          source_url: d.type === "geojson" ? d.previewUrl : d.xyzUrl,
          style_config: d.style,
          z_index: i,
          visible_by_default: d.visible,
        }))
        .filter((l) => l.source_url) as MapLayer[],
    [drafts]
  );

  if (!session) return <p className="p-6 text-slate-500">Loading...</p>;

  const updateDraft = (i: number, d: DraftLayer) =>
    setDrafts((x) => x.map((o, j) => (j === i ? d : o)));

  async function save() {
    setError("");
    if (!title.trim() || !slug.trim()) return setError("Title and slug are required.");
    setSaving(true);
    let projectId: string | null = null;
    try {
      const bucket = supabase.storage.from("geodata");

      let thumbnail_url: string | null = null;
      if (thumb) {
        const ext = thumb.name.split(".").pop();
        const path = `thumbnails/${slug}-${Date.now()}.${ext}`;
        const { error } = await bucket.upload(path, thumb);
        if (error) throw error;
        thumbnail_url = bucket.getPublicUrl(path).data.publicUrl;
      }

      const basePayload: Record<string, any> = {
        title,
        slug,
        summary,
        category,
        thumbnail_url,
        published,
        tools: tools
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      };

      let { data: project, error: pErr } = await supabase
        .from("projects")
        .insert({
          ...basePayload,
          default_basemap: basemap,
        })
        .select()
        .single();

      if (pErr && /column .* does not exist/i.test(pErr.message)) {
        const fallback = await supabase.from("projects").insert(basePayload).select().single();
        project = fallback.data;
        pErr = fallback.error;
      }

      if (pErr) throw pErr;
      projectId = project.id;

      for (let i = 0; i < drafts.length; i++) {
        const d = drafts[i];
        let source_url = d.xyzUrl;
        if (d.type === "geojson") {
          if (!d.geojson) continue;
          const path = `layers/${slug}/${Date.now()}-${slugify(d.name || `layer-${i}`)}.geojson`;
          const blob = new Blob([JSON.stringify(d.geojson)], { type: "application/geo+json" });
          const { error } = await bucket.upload(path, blob, { contentType: "application/geo+json" });
          if (error) throw error;
          source_url = bucket.getPublicUrl(path).data.publicUrl;
        }
        if (!source_url) continue;
        const { error: lErr } = await supabase.from("map_layers").insert({
          project_id: projectId,
          name: d.name || `Layer ${i + 1}`,
          layer_type: d.type,
          source_url,
          style_config: d.style,
          z_index: i,
          visible_by_default: d.visible,
        });
        if (lErr) throw lErr;
      }
      router.push("/admin");
    } catch (e: any) {
      if (projectId) await supabase.from("projects").delete().eq("id", projectId);
      setError(e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <Link href="/admin" className="text-sm text-blue-600">
        &larr; Back
      </Link>
      <h1 className="text-xl font-bold">New project</h1>

      <div className="space-y-2">
        <input
          className={input}
          placeholder="Title"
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
        <input
          className={input}
          placeholder="Category (e.g. Remote Sensing)"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <input
          className={input}
          placeholder="Tools, comma separated (QGIS, GEE, Python)"
          value={tools}
          onChange={(e) => setTools(e.target.value)}
        />
        <textarea
          className={input}
          rows={3}
          placeholder="Short summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <label className="block text-sm">
          Thumbnail
          <input
            type="file"
            accept="image/*"
            className="mt-1 block text-sm"
            onChange={(e) => setThumb(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {/* Basemap Switcher (Esri Public Tile Services — No API Key Required) */}
      <div className="space-y-2.5 rounded-lg border bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-sm font-semibold">
            Basemap (Esri — No API Key Required)
          </label>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            Free Esri Public Tiles
          </span>
        </div>

        <select
          className={input}
          value={basemap}
          onChange={(e) => setBasemap(e.target.value as EsriBasemapKey)}
        >
          {ESRI_BASEMAPS.map((bm) => (
            <option key={bm.key} value={bm.key}>
              {bm.label}
            </option>
          ))}
        </select>

        {/* Quick-switch pills for all 9 Esri basemaps */}
        <div className="flex flex-wrap gap-1.5">
          {ESRI_BASEMAPS.filter((b) => b.key !== "osm").map((bm) => (
            <button
              key={bm.key}
              type="button"
              onClick={() => setBasemap(bm.key)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                basemap === bm.key
                  ? "bg-blue-600 text-white"
                  : "border bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {bm.label}
            </button>
          ))}
        </div>

        {/* Optional Custom OSM / Tile Provider URL + API Key if OSM is selected */}
        {basemap === "osm" && (
          <div className="space-y-2 rounded border bg-slate-50 p-2.5">
            <p className="text-xs font-medium text-slate-700">
              Custom OSM / Provider Tile URL &amp; API Key (optional)
            </p>
            <input
              className={input}
              placeholder="Tile URL template (e.g. https://tile.openstreetmap.org/{z}/{x}/{y}.png)"
              value={osmTileUrl}
              onChange={(e) => setOsmTileUrl(e.target.value)}
            />
            <input
              type="password"
              className={input}
              placeholder="API Key (optional, appended or replaces {apiKey})"
              value={osmApiKey}
              onChange={(e) => setOsmApiKey(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="h-80 overflow-hidden rounded-lg border">
        <MapViewer
          layers={previewLayers}
          camera={camera}
          basemap={basemap}
          osmCustomUrl={effectiveOsmUrl}
        />
      </div>

      <div className="space-y-3">
        <h2 className="font-semibold">Layers</h2>
        {drafts.map((d, i) => (
          <LayerForm
            key={d.key}
            draft={d}
            onChange={(nd) => updateDraft(i, nd)}
            onRemove={() => setDrafts((x) => x.filter((_, j) => j !== i))}
            onCamera={setCamera}
          />
        ))}
        <button
          onClick={() => setDrafts((x) => [...x, newDraft()])}
          className="rounded border px-3 py-1.5 text-sm"
        >
          + Add layer
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={published}
          onChange={(e) => setPublished(e.target.checked)}
        />
        Publish immediately
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={save}
        disabled={saving}
        className="w-full rounded bg-blue-600 py-2.5 font-medium text-white disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save project"}
      </button>
    </main>
  );
}
