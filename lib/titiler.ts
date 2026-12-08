import type { CameraState, StyleConfig } from "./types";

export const TITILER_URL = (process.env.NEXT_PUBLIC_TITILER_URL ?? "").replace(/\/$/, "");
// Path differs between TiTiler versions; override in .env.local if yours is older
const TILE_PATH =
  process.env.NEXT_PUBLIC_TITILER_TILE_PATH ?? "/cog/tiles/WebMercatorQuad/{z}/{x}/{y}.png";

function hexToRgba(hex: string): number[] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/** XYZ tile URL (served by TiTiler) for a Cloud Optimized GeoTIFF */
export function cogTileUrl(sourceUrl: string, style: StyleConfig): string {
  const q = new URLSearchParams({ url: sourceUrl });
  const r = style.raster;

  if (r?.mode === "classified" && r.classes?.length) {
    const cm: Record<string, number[]> = {};
    r.classes.forEach((c) => (cm[String(c.value)] = hexToRgba(c.color)));
    q.set("colormap", JSON.stringify(cm));
    // class values must not be blended: nearest neighbour (param name differs by version)
    q.set("resampling", "nearest");
    q.set("resampling_method", "nearest");
  } else {
    if (r?.min !== undefined && r?.max !== undefined) q.set("rescale", `${r.min},${r.max}`);
    q.set("colormap_name", r?.colormap ?? "viridis");
  }
  return `${TITILER_URL}${TILE_PATH}?${q.toString()}`;
}

/** Ask TiTiler for the COG extent and turn it into a camera */
export async function fetchCogCamera(sourceUrl: string): Promise<CameraState | undefined> {
  if (!TITILER_URL || !sourceUrl) return undefined;
  try {
    const res = await fetch(`${TITILER_URL}/cog/bounds?url=${encodeURIComponent(sourceUrl)}`);
    if (!res.ok) return undefined;
    const { bounds } = await res.json();
    const [minX, minY, maxX, maxY] = bounds as number[];
    const span = Math.max(maxX - minX, maxY - minY, 0.001);
    return {
      center: [(minX + maxX) / 2, (minY + maxY) / 2],
      zoom: Math.max(1, Math.min(15, Math.log2(600 / span))),
      pitch: 0,
      bearing: 0,
    };
  } catch {
    return undefined;
  }
}
