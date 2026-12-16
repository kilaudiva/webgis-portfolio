"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { CameraState, MapLayer, StyleConfig } from "@/lib/types";

export type EsriBasemapKey =
  | "esri_dark_gray"
  | "esri_imagery"
  | "esri_light_gray"
  | "esri_national_geographic"
  | "esri_physical"
  | "esri_shaded_relief"
  | "esri_street"
  | "esri_terrain"
  | "esri_topographic"
  | "osm";

export const ESRI_BASEMAPS: {
  key: EsriBasemapKey;
  label: string;
  tiles: string[];
  attribution: string;
}[] = [
  {
    key: "esri_dark_gray",
    label: "Esri Dark Gray",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, HERE, Garmin, (c) OpenStreetMap contributors",
  },
  {
    key: "esri_imagery",
    label: "Esri Imagery",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community",
  },
  {
    key: "esri_light_gray",
    label: "Esri Light Gray",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, HERE, Garmin, (c) OpenStreetMap contributors",
  },
  {
    key: "esri_national_geographic",
    label: "Esri National Geographic",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, National Geographic, DeLorme, NAVTEQ, UNEP-WCMC",
  },
  {
    key: "esri_physical",
    label: "Esri Physical",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, US National Park Service",
  },
  {
    key: "esri_shaded_relief",
    label: "Esri Shaded Relief",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri",
  },
  {
    key: "esri_street",
    label: "Esri Street",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCAN, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC",
  },
  {
    key: "esri_terrain",
    label: "Esri Terrain",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, USGS, NOAA",
  },
  {
    key: "esri_topographic",
    label: "Esri Topographic",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Tiles &copy; Esri, HERE, Garmin, Intermap, increment P Corp., GEBCO, USGS, FAO, NPS, NRCAN, GeoBase, IGN, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), (c) OpenStreetMap contributors",
  },
  {
    key: "osm",
    label: "OpenStreetMap (Custom API / Tile URL)",
    tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
    attribution: "&copy; OpenStreetMap contributors",
  },
];

const DEFAULT_CAMERA: CameraState = { center: [106.82, -6.2], zoom: 5, pitch: 0, bearing: 0 };

function buildBaseStyle(
  active: EsriBasemapKey,
  osmCustomUrl?: string
): maplibregl.StyleSpecification {
  const sources: Record<string, maplibregl.RasterSourceSpecification> = {};
  const layers: maplibregl.LayerSpecification[] = [];

  ESRI_BASEMAPS.forEach((bm) => {
    const tiles =
      bm.key === "osm" && osmCustomUrl?.trim()
        ? [osmCustomUrl.trim()]
        : bm.tiles;
    sources[`base-${bm.key}`] = {
      type: "raster",
      tiles,
      tileSize: 256,
      attribution: bm.attribution,
    };
    layers.push({
      id: `base-${bm.key}`,
      type: "raster",
      source: `base-${bm.key}`,
      layout: { visibility: bm.key === active ? "visible" : "none" },
    });
  });

  return { version: 8, sources, layers };
}

function fillColorExpr(s: StyleConfig): any {
  if (s.categorized && s.categorized.stops.length) {
    const expr: any[] = ["match", ["to-string", ["get", s.categorized.field]]];
    s.categorized.stops.forEach((st) => expr.push(String(st.value), st.color));
    expr.push(s.categorized.fallback ?? "#999999");
    return expr;
  }
  return s.fillColor ?? "#3b82f6";
}

type Props = {
  camera?: CameraState;
  layers: MapLayer[];
  visibleLayerIds?: string[];
  basemap?: EsriBasemapKey | string;
  osmCustomUrl?: string;
  className?: string;
  flyDuration?: number;
  onMapReady?: (map: maplibregl.Map) => void;
};

export default function MapViewer({
  camera,
  layers,
  visibleLayerIds,
  basemap = "esri_topographic",
  osmCustomUrl,
  className = "h-full w-full",
  flyDuration = 2000,
  onMapReady,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onMapReadyRef = useRef(onMapReady);
  onMapReadyRef.current = onMapReady;

  const addedRef = useRef<{ layerIds: string[]; sourceIds: string[] }>({
    layerIds: [],
    sourceIds: [],
  });
  const [ready, setReady] = useState(false);

  const normalizedBasemap: EsriBasemapKey = ESRI_BASEMAPS.some((b) => b.key === basemap)
    ? (basemap as EsriBasemapKey)
    : basemap === "satellite"
    ? "esri_imagery"
    : basemap === "light"
    ? "esri_light_gray"
    : "esri_topographic";

  useEffect(() => {
    if (!containerRef.current) return;
    const c = camera ?? DEFAULT_CAMERA;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildBaseStyle(normalizedBasemap, osmCustomUrl),
      center: c.center,
      zoom: c.zoom,
      pitch: c.pitch ?? 0,
      bearing: c.bearing ?? 0,
    });
    map.addControl(new maplibregl.NavigationControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl(), "bottom-left");
    map.on("load", () => {
      setReady(true);
      onMapReadyRef.current?.(map);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update OSM custom tile URL source dynamically if provided
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !osmCustomUrl?.trim()) return;
    const src = map.getSource("base-osm") as maplibregl.RasterTileSource | undefined;
    if (src && typeof src.setTiles === "function") {
      src.setTiles([osmCustomUrl.trim()]);
    }
  }, [osmCustomUrl, ready]);

  // Basemap switching
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    ESRI_BASEMAPS.forEach((bm) => {
      const layerId = `base-${bm.key}`;
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(
          layerId,
          "visibility",
          bm.key === normalizedBasemap ? "visible" : "none"
        );
      }
    });
  }, [normalizedBasemap, ready]);

  // Camera changes -> flyTo
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !camera) return;
    map.flyTo({
      center: camera.center,
      zoom: camera.zoom,
      pitch: camera.pitch ?? 0,
      bearing: camera.bearing ?? 0,
      duration: flyDuration,
      essential: true,
    });
  }, [camera, ready, flyDuration]);

  // Sync data layers whenever layers / visibility change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    addedRef.current.layerIds.forEach((id) => map.getLayer(id) && map.removeLayer(id));
    addedRef.current.sourceIds.forEach((id) => map.getSource(id) && map.removeSource(id));
    addedRef.current = { layerIds: [], sourceIds: [] };

    const visible = new Set(
      visibleLayerIds ?? layers.filter((l) => l.visible_by_default).map((l) => l.id)
    );

    [...layers]
      .sort((a, b) => a.z_index - b.z_index)
      .forEach((layer) => {
        if (!visible.has(layer.id)) return;
        const style = layer.style_config ?? {};
        const srcId = `src-${layer.id}`;

        if (layer.layer_type === "xyz_tile") {
          map.addSource(srcId, { type: "raster", tiles: [layer.source_url], tileSize: 256 });
          map.addLayer({
            id: `${layer.id}-raster`,
            type: "raster",
            source: srcId,
            paint: { "raster-opacity": style.opacity ?? 1 },
          });
          addedRef.current.layerIds.push(`${layer.id}-raster`);
          addedRef.current.sourceIds.push(srcId);
        } else if (layer.layer_type === "geojson") {
          map.addSource(srcId, { type: "geojson", data: layer.source_url });
          const fill = `${layer.id}-fill`;
          const line = `${layer.id}-line`;
          const circle = `${layer.id}-circle`;
          map.addLayer({
            id: fill,
            type: "fill",
            source: srcId,
            filter: ["==", ["geometry-type"], "Polygon"],
            paint: {
              "fill-color": fillColorExpr(style),
              "fill-opacity": style.fillOpacity ?? 0.6,
            },
          });
          map.addLayer({
            id: line,
            type: "line",
            source: srcId,
            filter: [
              "any",
              ["==", ["geometry-type"], "Polygon"],
              ["==", ["geometry-type"], "LineString"],
            ],
            paint: {
              "line-color": style.strokeColor ?? "#1e3a8a",
              "line-width": style.strokeWidth ?? 1,
            },
          });
          map.addLayer({
            id: circle,
            type: "circle",
            source: srcId,
            filter: ["==", ["geometry-type"], "Point"],
            paint: {
              "circle-color": fillColorExpr(style),
              "circle-radius": style.pointRadius ?? 5,
              "circle-stroke-color": style.strokeColor ?? "#ffffff",
              "circle-stroke-width": style.strokeWidth ?? 1,
            },
          });
          addedRef.current.layerIds.push(fill, line, circle);
          addedRef.current.sourceIds.push(srcId);

          [fill, circle].forEach((id) => {
            map.on("click", id, (e) => {
              const f = e.features?.[0];
              if (!f) return;
              const rows = Object.entries(f.properties ?? {})
                .map(
                  ([k, v]) =>
                    `<tr><td style="padding:2px 8px 2px 0;font-weight:600">${k}</td><td>${v}</td></tr>`
                )
                .join("");
              new maplibregl.Popup({ maxWidth: "300px" })
                .setLngLat(e.lngLat)
                .setHTML(`<table style="font-size:12px">${rows}</table>`)
                .addTo(map);
            });
            map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
            map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
          });
        }
      });
  }, [layers, visibleLayerIds, ready]);

  return <div ref={containerRef} className={className} />;
}
