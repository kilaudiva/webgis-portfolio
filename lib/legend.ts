import type { MapLayer } from "./types";

export type LegendEntry = {
  layerId: string;
  title: string;
  items?: { label: string; color: string }[];
  gradient?: { colors: string[]; min: number; max: number };
};

export const GRADIENTS: Record<string, string[]> = {
  viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  magma: ["#000004", "#51127c", "#b73779", "#fc8961", "#fcfdbf"],
  inferno: ["#000004", "#57106e", "#bc3754", "#f98e09", "#fcffa4"],
  plasma: ["#0d0887", "#7e03a8", "#cc4778", "#f89540", "#f0f921"],
  rdylgn: ["#a50026", "#f46d43", "#ffffbf", "#a6d96a", "#006837"],
  spectral: ["#9e0142", "#f46d43", "#ffffbf", "#66c2a5", "#5e4fa2"],
  terrain: ["#333399", "#00b2ee", "#7fd04a", "#d8c78a", "#ffffff"],
  greens: ["#f7fcf5", "#a1d99b", "#006d2c"],
  blues: ["#f7fbff", "#6baed6", "#08306b"],
  ylorrd: ["#ffffcc", "#fd8d3c", "#800026"],
  gray: ["#000000", "#ffffff"],
};

export function buildLegend(layer: MapLayer): LegendEntry | null {
  const s = layer.style_config ?? {};
  const title = s.legendTitle || layer.name;

  if (layer.layer_type === "geojson") {
    if (s.categorized?.stops.length) {
      return {
        layerId: layer.id,
        title,
        items: s.categorized.stops.map((st) => ({ label: String(st.value), color: st.color })),
      };
    }
    return { layerId: layer.id, title, items: [{ label: layer.name, color: s.fillColor ?? "#3b82f6" }] };
  }

  if (layer.layer_type === "cog") {
    const r = s.raster;
    if (r?.mode === "classified" && r.classes?.length) {
      return {
        layerId: layer.id,
        title,
        items: r.classes.map((c) => ({ label: c.label || String(c.value), color: c.color })),
      };
    }
    return {
      layerId: layer.id,
      title,
      gradient: {
        colors: GRADIENTS[r?.colormap ?? "viridis"] ?? GRADIENTS.viridis,
        min: r?.min ?? 0,
        max: r?.max ?? 1,
      },
    };
  }
  return null; // raw XYZ tiles carry no style info
}
