"use client";

const FIELDS = [
  ["btn-bg", "Button fill", "#fdf2f4"],
  ["btn-border", "Button outline", "#8c7a75"],
  ["btn-text", "Button text", "#4a3b36"],
  ["pill-bg", "Selected fill", "#e3e8ff"],
  ["pill-border", "Selected outline", "#8c7a75"],
  ["pill-text", "Selected text", "#3d2f2b"],
];

export default function ButtonColorFields({
  title,
  value,
  onChange,
}: {
  title: string;
  value?: Record<string, string | undefined>;
  onChange: (v: Record<string, string | undefined> | undefined) => void;
}) {
  return (
    <div className="col-span-full space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <button type="button" onClick={() => onChange(undefined)} className="rounded border px-2 py-1 text-xs">
          Reset
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FIELDS.map(([key, label, fallback]) => (
          <label key={key} className="flex items-center gap-2 text-xs">
            <input type="color" value={value?.[key] ?? fallback} onChange={(e) => onChange({ ...value, [key]: e.target.value })} />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
