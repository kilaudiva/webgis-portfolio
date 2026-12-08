"use client";

import { useState } from "react";
import { buildLegend, LegendEntry } from "@/lib/legend";
import type { MapLayer } from "@/lib/types";

export default function Legend({ layers, visibleIds }: { layers: MapLayer[]; visibleIds?: string[] }) {
  const [open, setOpen] = useState(true);
  const ids = visibleIds ?? layers.filter((l) => l.visible_by_default).map((l) => l.id);
  const entries = layers
    .filter((l) => ids.includes(l.id))
    .map(buildLegend)
    .filter(Boolean) as LegendEntry[];
  if (!entries.length) return null;

  return (
    <div className="absolute bottom-8 left-3 z-10 w-44 text-xs">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded bg-white/95 px-2 py-1 font-semibold shadow"
      >
        Legend {open ? "−" : "+"}
      </button>
      {open && (
        <div className="mt-1 max-h-48 space-y-2 overflow-y-auto rounded bg-white/95 p-2 shadow">
          {entries.map((e) => (
            <div key={e.layerId}>
              <p className="mb-1 font-semibold">{e.title}</p>
              {e.items?.map((it) => (
                <div key={it.label} className="flex items-center gap-1.5 py-0.5">
                  <span className="h-3 w-3 shrink-0 rounded-sm border border-black/20" style={{ background: it.color }} />
                  <span className="truncate">{it.label}</span>
                </div>
              ))}
              {e.gradient && (
                <>
                  <div className="h-3 w-full rounded"
                    style={{ background: `linear-gradient(to right, ${e.gradient.colors.join(",")})` }} />
                  <div className="flex justify-between">
                    <span>{e.gradient.min}</span>
                    <span>{e.gradient.max}</span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
