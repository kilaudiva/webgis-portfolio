"use client";

import { useState } from "react";
import { uploadPublic } from "@/lib/upload";

// Defined here so the build does not depend on lib/siteSettings.ts exporting this type.
type CartoItem = {
  id: string;
  title: string;
  imageUrl: string;
  published: boolean;
  description?: string;
  date?: string;
  region?: string;
  tools?: string;
  category?: string;
};

const input = "w-full rounded border px-2.5 py-1.5 text-sm";

export default function CartoFields({
  items: rawItems,
  onChange,
}: {
  items: any[];
  onChange: (items: any[]) => void;
}) {
  const items = rawItems as CartoItem[];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  async function addCartoFromFiles(files: FileList | null) {
    if (!files || !files.length) return;
    const added: CartoItem[] = [];
    for (const file of Array.from(files)) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
        setStatus(`${file.name}: use PNG, JPG, WEBP or GIF.`);
        continue;
      }
      if (file.size > 12 * 1024 * 1024) {
        setStatus(`${file.name} is over 12 MB. Compress it slightly first.`);
        continue;
      }
      setStatus(`Uploading ${file.name}...`);
      try {
        const url = await uploadPublic(file, "site");
        added.push({
          id: `carto-${Math.random().toString(36).slice(2, 7)}`,
          title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
          imageUrl: url,
          description: "",
          date: new Date().toISOString().slice(0, 10),
          region: "",
          tools: "QGIS",
          category: "Thematic Map",
          published: true,
        });
      } catch (e: any) {
        setStatus(`Upload failed: ${e.message ?? e}`);
      }
    }
    if (added.length) {
      onChange([...added, ...items]);
      setEditingId(added[0].id);
      setStatus("");
    }
  }

  function addEmptyCarto() {
    const id = `carto-${Math.random().toString(36).slice(2, 7)}`;
    onChange([
      {
        id,
        title: "New Cartography Plate",
        imageUrl: "",
        description: "",
        date: new Date().toISOString().slice(0, 10),
        region: "",
        tools: "QGIS",
        category: "Thematic Map",
        published: true,
      },
      ...items,
    ]);
    setEditingId(id);
  }

  function update(id: string, patch: Partial<CartoItem>) {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= items.length) return;
    const copy = [...items];
    [copy[idx], copy[j]] = [copy[j], copy[idx]];
    onChange(copy);
  }

  async function replaceImage(id: string, file?: File) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return setStatus("Use PNG, JPG, WEBP or GIF.");
    if (file.size > 12 * 1024 * 1024) return setStatus("File is over 12 MB.");
    setStatus("Uploading map image...");
    try {
      const url = await uploadPublic(file, "site");
      update(id, { imageUrl: url });
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Cartography &amp; Map Plates ({items.length})</p>
          <p className="text-xs text-slate-500">
            Upload high-res PNG/JPG map layouts with descriptions, tools, and region metadata. Visitors can zoom every plate.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <label className="cursor-pointer rounded-lg bg-pink-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-pink-700">
            + Upload map PNG(s)
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                addCartoFromFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={addEmptyCarto}
            className="rounded-lg border px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50"
          >
            + Add by URL
          </button>
        </div>
      </div>

      {status && <p className="text-xs text-slate-600">{status}</p>}

      {items.length === 0 && (
        <p className="rounded border border-dashed p-4 text-center text-xs text-slate-500">
          No cartography plates yet. Click <strong>+ Upload map PNG(s)</strong> to add your maps.
        </p>
      )}

      <div className="space-y-2">
        {items.map((it, idx) => {
          const isOpen = editingId === it.id;
          return (
            <div key={it.id} className="rounded-lg border border-slate-200 p-2.5">
              <div className="flex items-center gap-3">
                {it.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded bg-slate-100 object-cover" />
                ) : (
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] text-slate-400">
                    No PNG
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {it.title || "Untitled plate"}{" "}
                    {!it.published && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600">Draft</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {[it.category, it.region, it.tools].filter(Boolean).join(" · ") || "No metadata"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  <button type="button" onClick={() => move(idx, -1)} className="underline">Up</button>
                  <button type="button" onClick={() => move(idx, 1)} className="underline">Down</button>
                  <button
                    type="button"
                    onClick={() => setEditingId(isOpen ? null : it.id)}
                    className="rounded border px-2 py-1 font-medium"
                  >
                    {isOpen ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete cartography "${it.title}"?`)) onChange(items.filter((x) => x.id !== it.id));
                    }}
                    className="text-red-600 underline"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 space-y-2 border-t pt-3">
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={it.published}
                      onChange={(e) => update(it.id, { published: e.target.checked })}
                    />
                    Published (visible in Carto Albums)
                  </label>

                  <input
                    className={input}
                    placeholder="Map title"
                    value={it.title}
                    onChange={(e) => update(it.id, { title: e.target.value })}
                  />

                  <div className="space-y-1 text-xs">
                    <p className="font-medium">Map PNG / Image</p>
                    <input type="file" accept="image/*" onChange={(e) => replaceImage(it.id, e.target.files?.[0])} />
                    <input
                      className={input}
                      placeholder="Or paste image URL (https://...)"
                      value={it.imageUrl}
                      onChange={(e) => update(it.id, { imageUrl: e.target.value })}
                    />
                  </div>

                  <textarea
                    className={input}
                    rows={4}
                    placeholder="Description shown below the zoomed map (Markdown supported)"
                    value={it.description ?? ""}
                    onChange={(e) => update(it.id, { description: e.target.value })}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className={input}
                      placeholder="Category (e.g. Bathymetry, LULC, Coastal)"
                      value={it.category ?? ""}
                      onChange={(e) => update(it.id, { category: e.target.value })}
                    />
                    <input
                      className={input}
                      placeholder="Region (e.g. Teluk Banten)"
                      value={it.region ?? ""}
                      onChange={(e) => update(it.id, { region: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className={input}
                      placeholder="Tools used (e.g. QGIS, GEE, Python)"
                      value={it.tools ?? ""}
                      onChange={(e) => update(it.id, { tools: e.target.value })}
                    />
                    <input
                      className={input}
                      type="date"
                      value={it.date ?? ""}
                      onChange={(e) => update(it.id, { date: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
