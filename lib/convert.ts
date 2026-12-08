import { kml } from "@tmcw/togeojson";
import type { CameraState } from "./types";

export const PALETTE = [
  "#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00", "#ffd92f",
  "#a65628", "#f781bf", "#66c2a5", "#8da0cb", "#a6d854", "#999999",
];

/** .geojson/.json, .kml, or zipped Shapefile -> GeoJSON FeatureCollection */
export async function fileToGeoJSON(file: File): Promise<any> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".zip")) {
    // @ts-ignore (shpjs typing varies by version)
    const shp = (await import("shpjs")).default;
    const res: any = await shp(await file.arrayBuffer());
    return Array.isArray(res)
      ? { type: "FeatureCollection", features: res.flatMap((r: any) => r.features) }
      : res;
  }
  if (name.endsWith(".kml")) {
    const dom = new DOMParser().parseFromString(await file.text(), "text/xml");
    return kml(dom);
  }
  const gj = JSON.parse(await file.text());
  if (gj.type === "FeatureCollection") return gj;
  if (gj.type === "Feature") return { type: "FeatureCollection", features: [gj] };
  return { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: gj }] };
}

export function listFields(fc: any): string[] {
  const keys = new Set<string>();
  (fc?.features ?? []).slice(0, 200).forEach((f: any) =>
    Object.keys(f.properties ?? {}).forEach((k) => keys.add(k))
  );
  return [...keys];
}

export function uniqueValues(fc: any, field: string, max = 12): string[] {
  const vals = new Set<string>();
  for (const f of fc?.features ?? []) {
    const v = f.properties?.[field];
    if (v !== undefined && v !== null) vals.add(String(v));
    if (vals.size >= max) break;
  }
  return [...vals];
}

function walk(coords: any, cb: (lng: number, lat: number) => void) {
  if (typeof coords[0] === "number") cb(coords[0], coords[1]);
  else coords.forEach((c: any) => walk(c, cb));
}

/** Rough camera that frames the data */
export function bboxCamera(fc: any): CameraState | undefined {
  let minX = 180, minY = 90, maxX = -180, maxY = -90, n = 0;
  for (const f of fc?.features ?? []) {
    if (!f.geometry?.coordinates) continue;
    walk(f.geometry.coordinates, (x, y) => {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      n++;
    });
  }
  if (!n) return undefined;
  const span = Math.max(maxX - minX, maxY - minY, 0.001);
  const zoom = Math.max(1, Math.min(15, Math.log2(600 / span)));
  return { center: [(minX + maxX) / 2, (minY + maxY) / 2], zoom, pitch: 0, bearing: 0 };
}
