"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type maplibregl from "maplibre-gl";
import MapViewer from "@/components/MapViewer";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import type { CameraState, MapLayer, Project, StoryChapter } from "@/lib/types";

type Draft = {
  key: string;
  heading: string;
  body: string;
  camera?: CameraState;
  layerIds: string[];
};

const blank = (): Draft => ({ key: crypto.randomUUID(), heading: "", body: "", layerIds: [] });
const input = "w-full rounded border px-3 py-2 text-sm";

export default function StoryEditor() {
  const session = useAdminSession();
  const { id } = useParams<{ id: string }>();
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [project, setProject] = useState<Project | null>(null);
  const [layers, setLayers] = useState<MapLayer[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [sel, setSel] = useState(0);
  const [camera, setCamera] = useState<CameraState | undefined>();
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const [{ data: p }, { data: l }, { data: c }] = await Promise.all([
        supabase.from("projects").select("*").eq("id", id).single(),
        supabase.from("map_layers").select("*").eq("project_id", id).order("z_index"),
        supabase.from("story_chapters").select("*").eq("project_id", id).order("order_index"),
      ]);
      setProject(p as Project);
      setLayers((l ?? []) as MapLayer[]);
      const loaded = ((c ?? []) as StoryChapter[]).map((x) => ({
        key: x.id,
        heading: x.heading ?? "",
        body: x.body_markdown ?? "",
        camera: x.camera_state ?? undefined,
        layerIds: x.active_layer_ids ?? [],
      }));
      setDrafts(loaded.length ? loaded : [blank()]);
      if (loaded[0]?.camera) setCamera({ ...loaded[0].camera });
    })();
  }, [session, id]);

  if (!session || !project) return <p className="p-6 text-slate-500">Loading...</p>;

  const cur = drafts[sel];
  const update = (patch: Partial<Draft>) =>
    setDrafts((d) => d.map((x, i) => (i === sel ? { ...x, ...patch } : x)));

  function select(i: number) {
    setSel(i);
    const cam = drafts[i]?.camera;
    if (cam) setCamera({ ...cam }); // new object -> triggers flyTo
  }

  function capture() {
    const m = mapRef.current;
    if (!m) return;
    const c = m.getCenter();
    update({
      camera: {
        center: [+c.lng.toFixed(5), +c.lat.toFixed(5)],
        zoom: +m.getZoom().toFixed(2),
        pitch: Math.round(m.getPitch()),
        bearing: Math.round(m.getBearing()),
      },
    });
    setMsg("View captured for this chapter.");
  }

  function move(dir: -1 | 1) {
    const j = sel + dir;
    if (j < 0 || j >= drafts.length) return;
    setDrafts((d) => {
      const a = [...d];
      [a[sel], a[j]] = [a[j], a[sel]];
      return a;
    });
    setSel(j);
  }

  function remove() {
    setDrafts((d) => {
      const a = d.filter((_, i) => i !== sel);
      return a.length ? a : [blank()];
    });
    setSel(Math.max(0, sel - 1));
  }

  async function save() {
    setSaving(true);
    setMsg("");
    try {
      const { data: old } = await supabase.from("story_chapters").select("id").eq("project_id", id);
      const rows = drafts
        .filter((d) => d.heading.trim() || d.body.trim())
        .map((d, i) => ({
          project_id: id,
          order_index: i,
          heading: d.heading,
          body_markdown: d.body,
          camera_state: d.camera ?? null,
          active_layer_ids: d.layerIds,
        }));
      // insert new first, then remove old -> never lose chapters on failure
      if (rows.length) {
        const { error } = await supabase.from("story_chapters").insert(rows);
        if (error) throw error;
      }
      const oldIds = (old ?? []).map((o: { id: string }) => o.id);
      if (oldIds.length) {
        const { error } = await supabase.from("story_chapters").delete().in("id", oldIds);
        if (error) throw error;
      }
      setMsg(`Saved ${rows.length} chapter(s).`);
    } catch (e: unknown) {
      setMsg(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl">
      <div className="sticky top-0 z-10 bg-slate-50 p-3 pb-2">
        <div className="mb-2 flex items-center justify-between text-sm">
          <Link href="/admin" className="text-blue-600">&larr; Back</Link>
          <span className="truncate font-medium">{project.title}</span>
        </div>
        <div className="h-64 overflow-hidden rounded-lg border">
          <MapViewer
            layers={layers}
            camera={camera}
            visibleLayerIds={cur.layerIds.length ? cur.layerIds : undefined}
            onMapReady={(m) => {
              mapRef.current = m;
            }}
            flyDuration={1200}
          />
        </div>
        <div className="mt-2 flex gap-2">
          <button onClick={capture} className="flex-1 rounded bg-emerald-600 py-2 text-sm font-medium text-white">
            Capture current view
          </button>
          <button
            onClick={() => cur.camera && setCamera({ ...cur.camera })}
            disabled={!cur.camera}
            className="rounded border px-3 py-2 text-sm disabled:opacity-40"
          >
            Go to saved
          </button>
        </div>
      </div>

      <div className="space-y-3 p-3">
        <div className="flex gap-1 overflow-x-auto pb-1">
          {drafts.map((d, i) => (
            <button
              key={d.key}
              onClick={() => select(i)}
              className={`shrink-0 rounded-full px-3 py-1 text-sm ${
                i === sel ? "bg-blue-600 text-white" : "border bg-white"
              }`}
            >
              {i + 1}. {d.heading ? d.heading.slice(0, 14) : "Untitled"}
              {d.camera ? " 📍" : ""}
            </button>
          ))}
          <button
            onClick={() => {
              setDrafts((d) => [...d, blank()]);
              setSel(drafts.length);
            }}
            className="shrink-0 rounded-full border border-dashed px-3 py-1 text-sm"
          >
            + Chapter
          </button>
        </div>

        <input className={input} placeholder="Chapter heading" value={cur.heading}
          onChange={(e) => update({ heading: e.target.value })} />
        <textarea className={input} rows={8} placeholder="Narrative (Markdown supported)" value={cur.body}
          onChange={(e) => update({ body: e.target.value })} />

        <div className="rounded-lg border bg-white p-3 text-sm">
          <p className="mb-1 font-medium">Layers shown in this chapter</p>
          <p className="mb-2 text-xs text-slate-500">None ticked = layers visible by default.</p>
          {layers.map((l) => (
            <label key={l.id} className="flex items-center gap-2 py-0.5">
              <input
                type="checkbox"
                checked={cur.layerIds.includes(l.id)}
                onChange={() =>
                  update({
                    layerIds: cur.layerIds.includes(l.id)
                      ? cur.layerIds.filter((x) => x !== l.id)
                      : [...cur.layerIds, l.id],
                  })
                }
              />
              {l.name}
            </label>
          ))}
          {layers.length === 0 && <p className="text-slate-500">This project has no layers.</p>}
        </div>

        <div className="flex gap-2 text-sm">
          <button onClick={() => move(-1)} className="rounded border px-3 py-1.5">Up</button>
          <button onClick={() => move(1)} className="rounded border px-3 py-1.5">Down</button>
          <button onClick={remove} className="rounded px-3 py-1.5 text-red-600">Delete chapter</button>
        </div>

        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        <button onClick={save} disabled={saving}
          className="w-full rounded bg-blue-600 py-2.5 font-medium text-white disabled:opacity-50">
          {saving ? "Saving..." : "Save story"}
        </button>
      </div>
    </main>
  );
}
