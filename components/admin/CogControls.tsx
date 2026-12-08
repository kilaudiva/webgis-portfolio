"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { fetchCogCamera, TITILER_URL } from "@/lib/titiler";
import { GRADIENTS } from "@/lib/legend";
import { PALETTE } from "@/lib/convert";
import type { CameraState, StyleConfig } from "@/lib/types";
import type { DraftLayer } from "./LayerForm";

const input = "w-full rounded border px-2 py-1.5 text-sm";

export function CogSource({
  draft,
  set,
  onCamera,
}: {
  draft: DraftLayer;
  set: (p: Partial<DraftLayer>) => void;
  onCamera: (c: CameraState) => void;
}) {
  const [status, setStatus] = useState("");

  async function zoomTo(url: string) {
    const cam = await fetchCogCamera(url);
    if (cam) onCamera(cam);
    else setStatus("Could not read the raster extent. Check the URL and your TiTiler address.");
  }

  async function upload(file?: File) {
    if (!file) return;
    setStatus("Uploading...");
    const path = `cog/${crypto.randomUUID()}.tif`;
    const { error } = await supabase.storage
      .from("geodata")
      .upload(path, file, { contentType: "image/tiff" });
    if (error) return setStatus(`Upload failed: ${error.message}`);
    const url = supabase.storage.from("geodata").getPublicUrl(path).data.publicUrl;
    set({ cogUrl: url, fileName: file.name, name: draft.name || file.name.replace(/\.[^.]+$/, "") });
    setStatus("Uploaded.");
    zoomTo(url);
  }

  return (
    <div className="space-y-2 text-sm">
      {!TITILER_URL && (
        <p className="text-red-600">Set NEXT_PUBLIC_TITILER_URL in .env.local first (see docs/RASTER_SETUP.md).</p>
      )}
      <input className={input} placeholder="Public URL of a Cloud Optimized GeoTIFF" value={draft.cogUrl}
        onChange={(e) => set({ cogUrl: e.target.value.trim() })}
        onBlur={(e) => e.target.value && zoomTo(e.target.value.trim())} />
      <p className="text-xs text-slate-500">or upload a COG (.tif, max 50 MB on Supabase free):</p>
      <input type="file" accept=".tif,.tiff" className="text-sm" onChange={(e) => upload(e.target.files?.[0])} />
      {status && <p className="text-xs text-slate-600">{status}</p>}
    </div>
  );
}

export function CogStyle({
  draft,
  setStyle,
}: {
  draft: DraftLayer;
  setStyle: (p: Partial<StyleConfig>) => void;
}) {
  const r = draft.style.raster ?? { mode: "continuous" as const, colormap: "viridis", min: 0, max: 1 };
  const setR = (p: Partial<typeof r>) => setStyle({ raster: { ...r, ...p } });
  const classes = r.classes ?? [];

  return (
    <div className="space-y-3 text-sm">
      <select className={input} value={r.mode} onChange={(e) => setR({ mode: e.target.value as any })}>
        <option value="continuous">Continuous (NDVI, temperature, elevation...)</option>
        <option value="classified">Classified (LULC, change detection classes)</option>
      </select>

      {r.mode === "continuous" ? (
        <>
          <select className={input} value={r.colormap ?? "viridis"} onChange={(e) => setR({ colormap: e.target.value })}>
            {Object.keys(GRADIENTS).map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <div className="flex gap-2">
            <label className="flex-1">Min
              <input type="number" step="any" className={input} value={r.min ?? 0}
                onChange={(e) => setR({ min: +e.target.value })} />
            </label>
            <label className="flex-1">Max
              <input type="number" step="any" className={input} value={r.max ?? 1}
                onChange={(e) => setR({ max: +e.target.value })} />
            </label>
          </div>
        </>
      ) : (
        <div className="space-y-1">
          {classes.map((c, i) => (
            <div key={i} className="flex items-center gap-1">
              <input type="number" className="w-16 rounded border px-1 py-1" value={c.value}
                onChange={(e) => setR({ classes: classes.map((x, j) => (j === i ? { ...x, value: +e.target.value } : x)) })} />
              <input className="min-w-0 flex-1 rounded border px-1 py-1" placeholder="Label" value={c.label}
                onChange={(e) => setR({ classes: classes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
              <input type="color" value={c.color}
                onChange={(e) => setR({ classes: classes.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)) })} />
              <button className="px-1 text-red-600" onClick={() => setR({ classes: classes.filter((_, j) => j !== i) })}>x</button>
            </div>
          ))}
          <button className="rounded border px-2 py-1"
            onClick={() => setR({ classes: [...classes, { value: classes.length + 1, label: "", color: PALETTE[classes.length % PALETTE.length] }] })}>
            + Add class
          </button>
          <p className="text-xs text-slate-500">Value = the pixel value in your raster for that class.</p>
        </div>
      )}

      <label className="block">
        Opacity: {(draft.style.opacity ?? 1).toFixed(2)}
        <input type="range" min={0} max={1} step={0.05} className="w-full" value={draft.style.opacity ?? 1}
          onChange={(e) => setStyle({ opacity: +e.target.value })} />
      </label>
      <input className={input} placeholder="Legend title (optional)" value={draft.style.legendTitle ?? ""}
        onChange={(e) => setStyle({ legendTitle: e.target.value })} />
    </div>
  );
}
