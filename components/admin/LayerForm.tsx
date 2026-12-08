"use client";

import { useState } from "react";
import { CogSource, CogStyle } from "./CogControls";
import { bboxCamera, fileToGeoJSON, listFields, PALETTE, uniqueValues } from "@/lib/convert";
import type { CameraState, StyleConfig } from "@/lib/types";

export type DraftLayer = {
  key: string;
  name: string;
  type: "geojson" | "xyz_tile" | "cog";
  xyzUrl: string;
  cogUrl: string;
  geojson?: any;
  previewUrl: string;
  fileName?: string;
  visible: boolean;
  style: StyleConfig;
  loading?: boolean;
  error?: string;
};

export const newDraft = (): DraftLayer => ({
  key: crypto.randomUUID(),
  name: "",
  type: "geojson",
  xyzUrl: "",
  cogUrl: "",
  previewUrl: "",
  visible: true,
  style: { fillColor: "#3b82f6", fillOpacity: 0.6, strokeColor: "#1e3a8a", strokeWidth: 1, opacity: 1 },
});

type Props = {
  draft: DraftLayer;
  onChange: (d: DraftLayer) => void;
  onRemove: () => void;
  onCamera: (c: CameraState) => void;
};

const input = "w-full rounded border px-2 py-1.5 text-sm";

export default function LayerForm({ draft, onChange, onRemove, onCamera }: Props) {
  const [fields, setFields] = useState<string[]>(listFields(draft.geojson));
  const set = (patch: Partial<DraftLayer>) => onChange({ ...draft, ...patch });
  const setStyle = (patch: Partial<StyleConfig>) => set({ style: { ...draft.style, ...patch } });

  async function handleFile(file?: File) {
    if (!file) return;
    set({ loading: true, error: undefined });
    try {
      const gj = await fileToGeoJSON(file);
      const url = URL.createObjectURL(new Blob([JSON.stringify(gj)], { type: "application/json" }));
      setFields(listFields(gj));
      onChange({
        ...draft,
        geojson: gj,
        previewUrl: url,
        fileName: file.name,
        name: draft.name || file.name.replace(/\.[^.]+$/, ""),
        loading: false,
        error: undefined,
      });
      const cam = bboxCamera(gj);
      if (cam) onCamera(cam);
    } catch (e: any) {
      set({ loading: false, error: `Could not read file: ${e.message ?? e}` });
    }
  }

  function pickField(field: string) {
    if (!field) return setStyle({ categorized: undefined });
    const stops = uniqueValues(draft.geojson, field).map((v, i) => ({
      value: v,
      color: PALETTE[i % PALETTE.length],
    }));
    setStyle({ categorized: { field, stops, fallback: "#999999" } });
  }

  const cat = draft.style.categorized;

  return (
    <div className="space-y-3 rounded-lg border bg-white p-3">
      <div className="flex items-center gap-2">
        <input
          className={input}
          placeholder="Layer name"
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
        />
        <button onClick={onRemove} className="rounded px-2 py-1 text-sm text-red-600">Remove</button>
      </div>

      <select
        className={input}
        value={draft.type}
        onChange={(e) => set({ type: e.target.value as DraftLayer["type"] })}
      >
        <option value="geojson">Vector file (GeoJSON / KML / zipped Shapefile)</option>
        <option value="cog">Raster COG (via TiTiler: LULC, NDVI, change detection)</option>
        <option value="xyz_tile">XYZ tiles (GEE, TiTiler, Sentinel Hub...)</option>
      </select>

      {draft.type === "geojson" ? (
        <>
          <input
            type="file"
            accept=".geojson,.json,.kml,.zip"
            className="text-sm"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {draft.loading && <p className="text-sm text-slate-500">Reading file...</p>}
          {draft.fileName && !draft.loading && (
            <p className="text-xs text-slate-500">
              {draft.fileName} - {draft.geojson?.features?.length ?? 0} features
            </p>
          )}
        </>
      ) : draft.type === "cog" ? (
        <CogSource draft={draft} set={set} onCamera={onCamera} />
      ) : (
        <input
          className={input}
          placeholder="https://.../{z}/{x}/{y}.png"
          value={draft.xyzUrl}
          onChange={(e) => set({ xyzUrl: e.target.value.trim() })}
        />
      )}
      {draft.error && <p className="text-sm text-red-600">{draft.error}</p>}

      {/* Style controls */}
      {draft.type === "cog" ? (
        <CogStyle draft={draft} setStyle={setStyle} />
      ) : draft.type === "xyz_tile" ? (
        <label className="block text-sm">
          Opacity: {(draft.style.opacity ?? 1).toFixed(2)}
          <input
            type="range" min={0} max={1} step={0.05} className="w-full"
            value={draft.style.opacity ?? 1}
            onChange={(e) => setStyle({ opacity: +e.target.value })}
          />
        </label>
      ) : (
        <div className="space-y-3 text-sm">
          <label className="block">
            Color by attribute
            <select className={input} value={cat?.field ?? ""} onChange={(e) => pickField(e.target.value)}>
              <option value="">Single color</option>
              {fields.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>

          {cat ? (
            <div className="space-y-1">
              {cat.stops.map((s, i) => (
                <div key={s.value} className="flex items-center gap-2">
                  <input
                    type="color" value={s.color}
                    onChange={(e) => {
                      const stops = cat.stops.map((x, j) => (j === i ? { ...x, color: e.target.value } : x));
                      setStyle({ categorized: { ...cat, stops } });
                    }}
                  />
                  <span className="truncate">{String(s.value)}</span>
                </div>
              ))}
              <p className="text-xs text-slate-500">Showing up to 12 unique values.</p>
            </div>
          ) : (
            <label className="flex items-center gap-2">
              Fill
              <input type="color" value={draft.style.fillColor}
                onChange={(e) => setStyle({ fillColor: e.target.value })} />
            </label>
          )}

          <label className="block">
            Fill opacity: {(draft.style.fillOpacity ?? 0.6).toFixed(2)}
            <input type="range" min={0} max={1} step={0.05} className="w-full"
              value={draft.style.fillOpacity ?? 0.6}
              onChange={(e) => setStyle({ fillOpacity: +e.target.value })} />
          </label>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2">
              Outline
              <input type="color" value={draft.style.strokeColor}
                onChange={(e) => setStyle({ strokeColor: e.target.value })} />
            </label>
            <label className="flex flex-1 items-center gap-2">
              Width {draft.style.strokeWidth}
              <input type="range" min={0} max={8} step={0.5} className="flex-1"
                value={draft.style.strokeWidth ?? 1}
                onChange={(e) => setStyle({ strokeWidth: +e.target.value })} />
            </label>
          </div>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={draft.visible} onChange={(e) => set({ visible: e.target.checked })} />
        Visible by default
      </label>
    </div>
  );
}
