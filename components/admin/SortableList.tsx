"use client";

import { useState, type ReactNode } from "react";
import { moveItem } from "@/lib/ordering";

export type SortableRow = { key: string; content: ReactNode };

/**
 * Reorderable list for the Admin Workbench.
 *  - Desktop: grab the handle and drag a row to a new place.
 *  - Phone / keyboard: use the arrow buttons (drag & drop does not work on touch screens).
 * The list only reports the new order of keys; the parent decides how to save it.
 */
export default function SortableList({
  rows,
  onReorder,
  disabled,
}: {
  rows: SortableRow[];
  onReorder: (keys: string[]) => void;
  disabled?: boolean;
}) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [armedKey, setArmedKey] = useState<string | null>(null); // row whose grip is being held

  const keys = rows.map((r) => r.key);
  const commit = (from: number, to: number) => {
    if (from === to) return;
    onReorder(moveItem(keys, from, to));
  };

  const drop = (targetKey: string) => {
    if (dragKey && dragKey !== targetKey) commit(keys.indexOf(dragKey), keys.indexOf(targetKey));
    setDragKey(null);
    setOverKey(null);
    setArmedKey(null);
  };

  const btn =
    "flex h-7 w-7 items-center justify-center rounded border bg-white text-xs text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div
          key={r.key}
          draggable={!disabled && armedKey === r.key}
          onDragStart={(e) => {
            setDragKey(r.key);
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", r.key);
          }}
          onDragOver={(e) => {
            if (!dragKey) return;
            e.preventDefault();
            if (overKey !== r.key) setOverKey(r.key);
          }}
          onDrop={(e) => {
            e.preventDefault();
            drop(r.key);
          }}
          onDragEnd={() => {
            setDragKey(null);
            setOverKey(null);
            setArmedKey(null);
          }}
          className={`flex items-stretch gap-2 rounded-lg transition ${dragKey === r.key ? "opacity-40" : ""} ${
            overKey === r.key && dragKey && dragKey !== r.key ? "ring-2 ring-blue-500 ring-offset-1" : ""
          }`}
        >
          <div className="flex shrink-0 flex-col items-center justify-center gap-1">
            <button
              type="button"
              className={btn}
              disabled={disabled || i === 0}
              onClick={() => commit(i, i - 1)}
              aria-label="Move up"
              title="Move up"
            >
              &#9650;
            </button>
            <span
              className={`select-none text-base leading-none text-slate-400 ${disabled ? "" : "cursor-grab active:cursor-grabbing"}`}
              title="Drag to reorder"
              aria-hidden
              onMouseDown={() => setArmedKey(r.key)}
              onMouseUp={() => setArmedKey(null)}
            >
              &#8942;&#8942;
            </span>
            <button
              type="button"
              className={btn}
              disabled={disabled || i === rows.length - 1}
              onClick={() => commit(i, i + 1)}
              aria-label="Move down"
              title="Move down"
            >
              &#9660;
            </button>
          </div>
          <div className="min-w-0 flex-1">{r.content}</div>
        </div>
      ))}
    </div>
  );
}
