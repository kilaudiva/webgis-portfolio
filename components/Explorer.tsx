"use client";

import { useState } from "react";
import MapViewer from "./MapViewer";
import Legend from "./Legend";
import type { BasemapKey, MapLayer } from "@/lib/types";

export default function Explorer({ layers }: { layers: MapLayer[] }) {
  const [visible, setVisible] = useState<string[]>(
    layers.filter((l) => l.visible_by_default).map((l) => l.id)
  );
  const [basemap, setBasemap] = useState<BasemapKey>("light");

  const toggle = (id: string) =>
    setVisible((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full">
      <MapViewer layers={layers} visibleLayerIds={visible} basemap={basemap} />
      <Legend layers={layers} visibleIds={visible} />
      <div className="absolute left-3 top-3 max-w-[220px] rounded-lg bg-white/95 p-3 text-sm shadow">
        <p className="mb-1 font-semibold">Layers</p>
        {layers.length === 0 && <p className="text-slate-500">No layers yet</p>}
        {layers.map((l) => (
          <label key={l.id} className="flex items-center gap-2 py-0.5">
            <input type="checkbox" checked={visible.includes(l.id)} onChange={() => toggle(l.id)} />
            <span>{l.name}</span>
          </label>
        ))}
        <p className="mb-1 mt-3 font-semibold">Basemap</p>
        <select
          value={basemap}
          onChange={(e) => setBasemap(e.target.value as BasemapKey)}
          className="w-full rounded border px-1 py-1"
        >
          <option value="light">Light</option>
          <option value="osm">OpenStreetMap</option>
          <option value="satellite">Satellite</option>
        </select>
      </div>
    </div>
  );
}
