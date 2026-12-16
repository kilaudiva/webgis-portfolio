"use client";

import ButtonColorFields from "@/components/admin/ButtonColorFields";
import { useState, type ReactNode } from "react";
import Desktop from "@/components/Desktop";
import { uploadPublic } from "@/lib/upload";
import {
  defaultDesktop,
  desktopPreset,
  fontVars,
  type Desktop as DesktopCfg,
  type DesktopIcon,
  type Section,
  type SiteSettings,
  type StickyNote,
} from "@/lib/siteSettings";

const input = "w-full rounded border px-2 py-1.5 text-sm";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2 rounded-lg border bg-white p-3">
      <p className="text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value?: string; onChange: (v?: string) => void }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <input type="color" value={value || "#ffffff"} onChange={(e) => onChange(e.target.value)} />
      <span className="flex-1">
        {label}
        {!value && <span className="text-slate-400"> (default)</span>}
      </span>
      {value && (
        <button type="button" className="text-xs text-slate-500 underline" onClick={() => onChange(undefined)}>
          clear
        </button>
      )}
    </div>
  );
}

const MAC_WALLPAPERS: { name: string; wall: Partial<DesktopCfg["wallpaper"]>; label: string }[] = [
  {
    name: "macOS Sand Desk",
    wall: { type: "gradient", color: "#ede6d6", color2: "#d8ccb8", pattern: "dots", patternColor: "#8c7f6a" },
    label: "#1d1d1f",
  },
  {
    name: "macOS Sequoia Dusk",
    wall: { type: "gradient", color: "#1e1b4b", color2: "#6d28d9", pattern: "none" },
    label: "#ffffff",
  },
  {
    name: "macOS Sonoma Horizon",
    wall: { type: "gradient", color: "#0369a1", color2: "#f97316", pattern: "none" },
    label: "#ffffff",
  },
  {
    name: "macOS Ventura",
    wall: { type: "gradient", color: "#0284c7", color2: "#fbbf24", pattern: "none" },
    label: "#1e293b",
  },
  {
    name: "macOS Monterey",
    wall: { type: "gradient", color: "#311042", color2: "#db2777", pattern: "none" },
    label: "#ffffff",
  },
  {
    name: "macOS Big Sur",
    wall: { type: "gradient", color: "#0ea5e9", color2: "#ec4899", pattern: "none" },
    label: "#ffffff",
  },
  {
    name: "Midnight Grid",
    wall: { type: "gradient", color: "#0f172a", color2: "#1e293b", pattern: "grid", patternColor: "#94a3b8" },
    label: "#f8fafc",
  },
  {
    name: "Studio Paper",
    wall: { type: "color", color: "#faf8f5", pattern: "lines", patternColor: "#d6d3d1" },
    label: "#1c1917",
  },
];

const NOTE_PALETTE = [
  { name: "Butter", bg: "#fef08a", text: "#422006" },
  { name: "Mint", bg: "#bbf7d0", text: "#052e16" },
  { name: "Sky", bg: "#bae6fd", text: "#0c4a6e" },
  { name: "Blossom", bg: "#fbcfe8", text: "#500724" },
  { name: "Lavender", bg: "#e9d5ff", text: "#3b0764" },
  { name: "Cream", bg: "#fffbeb", text: "#292524" },
];

function HeadingFields({
  icon,
  sections,
  onChange,
}: {
  icon: DesktopIcon;
  sections: Section[];
  onChange: (p: Partial<DesktopIcon>) => void;
}) {
  // the first ticked section provides the default text
  const first = icon.sectionIds.map((id) => sections.find((s) => s.id === id)).find(Boolean);
  const own = first && first.type !== "profile" ? first : undefined;

  return (
    <div className="space-y-1.5 rounded border bg-white p-2 text-sm">
      <p className="text-xs font-semibold text-slate-700">Popup heading and description</p>

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={!icon.hideHeading} onChange={(e) => onChange({ hideHeading: !e.target.checked })} />
        Show heading
      </label>
      {!icon.hideHeading && (
        <input
          className={input}
          aria-label="Popup heading"
          placeholder={own?.title || "Add a heading (optional)"}
          value={icon.headingText ?? ""}
          onChange={(e) => onChange({ headingText: e.target.value || undefined })}
        />
      )}

      <label className="flex items-center gap-2">
        <input type="checkbox" checked={!icon.hideDescription} onChange={(e) => onChange({ hideDescription: !e.target.checked })} />
        Show description
      </label>
      {!icon.hideDescription && (
        <textarea
          className={input}
          rows={2}
          aria-label="Popup description"
          placeholder={own?.body || "Add a description (optional)"}
          value={icon.descriptionText ?? ""}
          onChange={(e) => onChange({ descriptionText: e.target.value || undefined })}
        />
      )}

      <p className="text-xs text-slate-500">
        Leave a box empty to keep the original text (shown in grey). Changes apply to this icon&apos;s popup only.
        {own?.type === "text" && " In this text window, the description is the main text, so hiding it hides that text."}
      </p>
    </div>
  );
}

const secLabel = (s: Section) => `${s.eyebrow || s.navLabel || s.title || s.type} (${s.id})`;

export default function DesktopFields({
  settings,
  onChange,
}: {
  settings: SiteSettings;
  onChange: (p: Partial<SiteSettings>) => void;
}) {
  const d = settings.desktop ?? defaultDesktop();
  const icons = d.icons;
  const notes = d.stickyNotes ?? [];
  const [status, setStatus] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  const setD = (p: Partial<DesktopCfg>) => onChange({ desktop: { ...d, ...p } });
  const setWall = (p: Partial<DesktopCfg["wallpaper"]>) => setD({ wallpaper: { ...d.wallpaper, ...p } });
  const setMenu = (p: Partial<DesktopCfg["menuBar"]>) => setD({ menuBar: { ...d.menuBar, ...p } });
  const setDock = (p: Partial<NonNullable<DesktopCfg["dock"]>>) => setD({ dock: { show: true, ...d.dock, ...p } });
  const setWin = (p: Partial<DesktopCfg["windowStyle"]>) => setD({ windowStyle: { ...d.windowStyle, ...p } });

  const setIcon = (i: number, p: Partial<DesktopIcon>) =>
    setD({ icons: icons.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const moveIcon = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= icons.length) return;
    const a = [...icons];
    [a[i], a[j]] = [a[j], a[i]];
    setD({ icons: a });
  };

  const setNote = (i: number, p: Partial<StickyNote>) =>
    setD({ stickyNotes: notes.map((n, j) => (j === i ? { ...n, ...p } : n)) });

  async function upload(file: File | undefined, apply: (url: string) => void, maxMb = 8) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) return setStatus("Use a PNG, JPG, WEBP, GIF or SVG image.");
    if (file.size > maxMb * 1024 * 1024) return setStatus(`That file is over ${maxMb} MB. Compress it first (squoosh.app).`);
    setStatus("Uploading...");
    try {
      apply(await uploadPublic(file, "site"));
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  const fontSelect = (label: string, value: string | undefined, apply: (v?: string) => void) => (
    <label className="block text-sm">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => apply(e.target.value || undefined)}>
        <option value="">Site default</option>
        {settings.fonts.map((f) => (
          <option key={f.family} value={f.family}>
            {f.family}
          </option>
        ))}
      </select>
    </label>
  );

  const slider = (label: string, value: number, min: number, max: number, apply: (n: number) => void, step = 1) => (
    <label className="block text-sm">
      {label}: {value}
      <input type="range" className="w-full" min={min} max={max} step={step} value={value} onChange={(e) => apply(+e.target.value)} />
    </label>
  );

  const isDesktop = settings.layout === "desktop";

  return (
    <div className="space-y-3">
      <Panel title="Landing page style">
        <select
          className={input}
          value={settings.layout ?? "classic"}
          onChange={(e) => {
            const layout = e.target.value as "classic" | "desktop";
            if (layout === "desktop" && icons.length === 0) onChange(desktopPreset({ ...settings, layout }));
            else onChange({ layout });
          }}
        >
          <option value="classic">Classic: sections scroll down the page</option>
          <option value="desktop">macOS Spatial Desktop: draggable icons, sticky notes &amp; windows</option>
        </select>
        <p className="text-xs text-slate-500">
          Switch back and forth anytime. Both styles share your sections, biodata, articles, carto albums and fonts.
        </p>
      </Panel>

      {isDesktop && (
        <>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Live macOS Preview (drag icons &amp; sticky notes directly here to save position)
              </p>
              <div className="flex gap-1 rounded-lg border bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewDevice === "desktop" ? "bg-slate-900 text-white" : "text-slate-600"
                  }`}
                >
                  Desktop View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewDevice === "mobile" ? "bg-slate-900 text-white" : "text-slate-600"
                  }`}
                >
                  Mobile View
                </button>
              </div>
            </div>
            <div className="flex justify-center rounded-xl border bg-slate-100 p-2">
              <div
                className={`overflow-hidden rounded-xl border bg-white shadow-md transition-all ${
                  previewDevice === "mobile" ? "h-[600px] w-[375px]" : "h-[560px] w-full"
                }`}
                style={{ ...fontVars(settings), fontFamily: "var(--font-body, -apple-system, BlinkMacSystemFont, sans-serif)" }}
              >
                <Desktop
                  settings={settings}
                  projects={[]}
                  editable
                  onMoveIcon={(id, x, y) => {
                    setD({
                      arrangement: "free",
                      icons: icons.map((ic) => (ic.id === id ? { ...ic, x, y } : ic)),
                    });
                  }}
                  onChangeNotes={(updated) => setD({ stickyNotes: updated })}
                />
              </div>
            </div>
          </div>

          <Panel title="macOS Wallpaper">
            <p className="text-xs text-slate-500">Pick a macOS preset or upload your own wallpaper photo:</p>
            <div className="flex flex-wrap gap-1.5">
              {MAC_WALLPAPERS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className="rounded-full border px-3 py-1 text-xs font-medium hover:bg-slate-50"
                  onClick={() => setD({ wallpaper: { ...d.wallpaper, ...p.wall, image: undefined }, iconLabelColor: p.label })}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <label className="block text-sm">
              Wallpaper type
              <select className={input} value={d.wallpaper.type} onChange={(e) => setWall({ type: e.target.value as DesktopCfg["wallpaper"]["type"] })}>
                <option value="color">Solid color</option>
                <option value="gradient">macOS Gradient</option>
                <option value="image">Custom Photo / Wallpaper image</option>
              </select>
            </label>
            <ColorField label="Primary color" value={d.wallpaper.color} onChange={(v) => setWall({ color: v || "#ede6d6" })} />
            {d.wallpaper.type === "gradient" && (
              <ColorField label="Gradient second color" value={d.wallpaper.color2} onChange={(v) => setWall({ color2: v || "#d8ccb8" })} />
            )}
            {d.wallpaper.type === "image" && (
              <div className="space-y-1.5 rounded border bg-slate-50 p-2 text-sm">
                <p className="text-xs font-medium">Upload custom macOS wallpaper (JPG, PNG, WEBP)</p>
                <input
                  type="file"
                  accept="image/*"
                  className="text-xs"
                  onChange={(e) => upload(e.target.files?.[0], (url) => setWall({ image: url }), 10)}
                />
                {d.wallpaper.image && (
                  <button type="button" className="block text-xs text-red-600 underline" onClick={() => setWall({ image: undefined })}>
                    Remove wallpaper image
                  </button>
                )}
                {slider("Dark overlay", d.wallpaper.overlay, 0, 0.85, (n) => setWall({ overlay: n }), 0.05)}
              </div>
            )}
            <label className="block text-sm">
              Subtle texture overlay
              <select className={input} value={d.wallpaper.pattern} onChange={(e) => setWall({ pattern: e.target.value as DesktopCfg["wallpaper"]["pattern"] })}>
                <option value="none">None</option>
                <option value="dots">Dots</option>
                <option value="grid">Grid</option>
                <option value="lines">Diagonal lines</option>
              </select>
            </label>
            {d.wallpaper.pattern !== "none" && (
              <ColorField label="Texture color" value={d.wallpaper.patternColor} onChange={(v) => setWall({ patternColor: v || "#8c7f6a" })} />
            )}
            {status && <p className="text-xs font-medium text-blue-600">{status}</p>}
          </Panel>

          <Panel title="macOS Top Menu Bar (LinkedIn, GitHub, Email) & Dock">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.menuBar.show} onChange={(e) => setMenu({ show: e.target.checked })} />
              Show top macOS menu bar
            </label>
            <input
              className={input}
              placeholder="Title on the left (empty = your site name)"
              value={d.menuBar.text}
              onChange={(e) => setMenu({ text: e.target.value })}
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                className={input}
                placeholder="LinkedIn URL (https://linkedin.com/in/...)"
                value={d.menuBar.linkedinUrl ?? ""}
                onChange={(e) => setMenu({ linkedinUrl: e.target.value })}
              />
              <input
                className={input}
                placeholder="GitHub URL (https://github.com/...)"
                value={d.menuBar.githubUrl ?? ""}
                onChange={(e) => setMenu({ githubUrl: e.target.value })}
              />
              <input
                className={input}
                placeholder="Email (you@example.com)"
                value={d.menuBar.email ?? ""}
                onChange={(e) => setMenu({ email: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.menuBar.showClock} onChange={(e) => setMenu({ showClock: e.target.checked })} />
              Show macOS date &amp; clock on top right
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={d.dock?.show !== false}
                onChange={(e) => setDock({ show: e.target.checked })}
              />
              Show translucent macOS Dock at bottom
            </label>
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Menu bar background" value={d.menuBar.bg} onChange={(v) => setMenu({ bg: v || "rgba(255,255,255,0.76)" })} />
              <ColorField label="Menu bar text color" value={d.menuBar.color} onChange={(v) => setMenu({ color: v || "#1d1d1f" })} />
            </div>
            {fontSelect("Menu bar font", d.menuBar.font, (v) => setMenu({ font: v }))}
          </Panel>

          <Panel title="Sticky Notes (Decorate & Customize Fonts)">
            <p className="text-xs text-slate-500">
              Add decorative sticky notes onto your desktop. Drag them in the preview above or set coordinates below.
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={d.allowVisitorNoteEdit !== false}
                onChange={(e) => setD({ allowVisitorNoteEdit: e.target.checked })}
              />
              Allow visitors to add/move sticky notes during their visit
            </label>

            {notes.map((n, i) => (
              <div key={n.id} className="space-y-2 rounded-lg border bg-slate-50/50 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Sticky Note #{i + 1}</span>
                  <button
                    type="button"
                    className="text-xs text-red-600 underline"
                    onClick={() => setD({ stickyNotes: notes.filter((_, j) => j !== i) })}
                  >
                    Delete
                  </button>
                </div>
                <input
                  className={input}
                  placeholder="Note header (e.g. Field Note, Todo)"
                  value={n.title ?? ""}
                  onChange={(e) => setNote(i, { title: e.target.value })}
                />
                <textarea
                  className={input}
                  rows={3}
                  placeholder="Write note text..."
                  value={n.text}
                  onChange={(e) => setNote(i, { text: e.target.value })}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-500">Presets:</span>
                  {NOTE_PALETTE.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setNote(i, { color: c.bg, textColor: c.text })}
                      className="rounded-full border px-2 py-0.5 text-[11px]"
                      style={{ backgroundColor: c.bg, color: c.text }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Note color" value={n.color} onChange={(v) => setNote(i, { color: v || "#fef08a" })} />
                  <ColorField label="Text color" value={n.textColor} onChange={(v) => setNote(i, { textColor: v || "#422006" })} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <label>
                    Decoration
                    <select
                      className={input}
                      value={n.decoration ?? "tape"}
                      onChange={(e) => setNote(i, { decoration: e.target.value as StickyNote["decoration"] })}
                    >
                      <option value="none">Plain</option>
                      <option value="tape">Washi Tape</option>
                      <option value="pin">Red Pushpin</option>
                      <option value="paperclip">Paperclip</option>
                      <option value="stamp">Carto Stamp</option>
                    </select>
                  </label>
                  <label>
                    Font size
                    <select
                      className={input}
                      value={n.fontSize ?? "sm"}
                      onChange={(e) => setNote(i, { fontSize: e.target.value as StickyNote["fontSize"] })}
                    >
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                    </select>
                  </label>
                  {fontSelect("Note font", n.font, (v) => setNote(i, { font: v }))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {slider("Tilt (°)", n.rotate ?? 0, -12, 12, (v) => setNote(i, { rotate: v }), 0.5)}
                  {slider("X (%)", n.x, 5, 95, (v) => setNote(i, { x: v }))}
                  {slider("Y (%)", n.y, 8, 88, (v) => setNote(i, { y: v }))}
                </div>
              </div>
            ))}

            <button
              type="button"
              className="rounded border px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
              onClick={() =>
                setD({
                  stickyNotes: [
                    ...notes,
                    {
                      id: `note-${Math.random().toString(36).slice(2, 7)}`,
                      title: "Field Note",
                      text: "Write your sticky note here...",
                      color: "#fef08a",
                      textColor: "#422006",
                      fontSize: "md",
                      decoration: "tape",
                      rotate: -1.5,
                      x: 75,
                      y: 35,
                      width: 245,
                    },
                  ],
                })
              }
            >
              + Add Sticky Note
            </button>
          </Panel>

          <Panel title="Icon layout and labels">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={d.allowVisitorIconDrag !== false}
                onChange={(e) => setD({ allowVisitorIconDrag: e.target.checked })}
              />
              Allow moving every icon freely on desktop
            </label>
            <label className="block text-sm">
              Default arrangement
              <select className={input} value={d.arrangement} onChange={(e) => setD({ arrangement: e.target.value as DesktopCfg["arrangement"] })}>
                <option value="free">Free: movable icons anywhere</option>
                <option value="grid-left">Grid, top left</option>
                <option value="grid-center">Grid, centered</option>
              </select>
            </label>
            <label className="block text-sm">
              Icon size
              <select className={input} value={d.iconSize} onChange={(e) => setD({ iconSize: e.target.value as DesktopCfg["iconSize"] })}>
                <option value="sm">Medium (60px)</option>
                <option value="md">Large (78px — recommended)</option>
                <option value="lg">Extra Large (94px)</option>
              </select>
            </label>
            <ColorField label="Label color" value={d.iconLabelColor} onChange={(v) => setD({ iconLabelColor: v || "#1d1d1f" })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.labelChip} onChange={(e) => setD({ labelChip: e.target.checked })} />
              Frosted glass pill behind icon labels
            </label>
            {fontSelect("Label font", d.iconFont, (v) => setD({ iconFont: v }))}
          </Panel>

          <Panel title="Default Popup Window Style (Color, Gradient or Background Image)">
            <div className="grid grid-cols-2 gap-2">
              <ColorField label="Title bar color" value={d.windowStyle.titleBg} onChange={(v) => setWin({ titleBg: v || "#f5f5f7" })} />
              <ColorField label="Title bar text color" value={d.windowStyle.titleColor} onChange={(v) => setWin({ titleColor: v || "#1d1d1f" })} />
              <ColorField label="Window background color" value={d.windowStyle.bodyBg} onChange={(v) => setWin({ bodyBg: v || "#ffffff" })} />
              <ColorField label="Window gradient to" value={d.windowStyle.bodyBg2} onChange={(v) => setWin({ bodyBg2: v })} />
            </div>
            <div className="space-y-1 rounded border bg-slate-50 p-2 text-sm">
              <p className="text-xs font-medium">Default Popup Window Background Image (optional)</p>
              <input
                type="file"
                accept="image/*"
                className="text-xs"
                onChange={(e) => upload(e.target.files?.[0], (url) => setWin({ bodyImage: url }), 8)}
              />
              {d.windowStyle.bodyImage && (
                <>
                  {slider("Soft white wash overlay", d.windowStyle.bodyOverlay ?? 0.25, 0, 0.85, (n) => setWin({ bodyOverlay: n }), 0.05)}
                  <button type="button" className="text-xs text-red-600 underline" onClick={() => setWin({ bodyImage: undefined })}>
                    Remove default window background image
                  </button>
                </>
              )}
            </div>
            {slider("Rounded corners (px)", d.windowStyle.radius, 0, 28, (n) => setWin({ radius: n }))}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={d.windowStyle.shadow} onChange={(e) => setWin({ shadow: e.target.checked })} />
              macOS Window Drop Shadow
            </label>
            {fontSelect("Title bar font", d.windowStyle.titleFont, (v) => setWin({ titleFont: v }))}
          </Panel>

          <Panel title="Icons & Per-Popup Window Customization">
            {icons.map((ic, i) => (
              <div key={ic.id} className="space-y-2 rounded-lg border bg-slate-50/40 p-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={input}
                    placeholder="Icon label"
                    value={ic.label}
                    onChange={(e) => setIcon(i, { label: e.target.value })}
                  />
                  <input
                    className={input}
                    placeholder="Custom popup window title (optional)"
                    value={ic.windowTitle ?? ""}
                    onChange={(e) => setIcon(i, { windowTitle: e.target.value || undefined })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <label>
                    Icon style
                    <select className={input} value={ic.style} onChange={(e) => setIcon(i, { style: e.target.value as DesktopIcon["style"] })}>
                      <option value="text">Text file (.txt)</option>
                      <option value="folder">macOS Folder</option>
                      <option value="app">Compass / Map App</option>
                      <option value="notes">Articles Notebook</option>
                      <option value="badge">Achievement Badge</option>
                      <option value="album">Carto Photo Album</option>
                      <option value="map">Folded Map</option>
                      <option value="resume">Resume / CV (.pdf)</option>
                    </select>
                  </label>
                  <label>
                    Popup window size
                    <select className={input} value={ic.windowSize ?? "md"} onChange={(e) => setIcon(i, { windowSize: e.target.value as DesktopIcon["windowSize"] })}>
                      <option value="sm">Small (540px)</option>
                      <option value="md">Medium (780px)</option>
                      <option value="lg">Large (1040px)</option>
                      <option value="full">Full screen</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ColorField label="Icon accent color" value={ic.color} onChange={(v) => setIcon(i, { color: v })} />
                  <ButtonColorFields title="Buttons in this icon's window" value={ic.buttonColors} onChange={(v) => setIcon(i, { buttonColors: v })} />
                  <ColorField label="Popup title bar bg" value={ic.windowTitleBg} onChange={(v) => setIcon(i, { windowTitleBg: v })} />
                  <ColorField label="Popup body color" value={ic.windowBg} onChange={(v) => setIcon(i, { windowBg: v })} />
                  <ColorField label="Popup gradient to" value={ic.windowBgColor2} onChange={(v) => setIcon(i, { windowBgColor2: v })} />
                  <ColorField label="Popup title text" value={ic.windowTitleColor} onChange={(v) => setIcon(i, { windowTitleColor: v })} />
                  <ColorField label="Popup body text" value={ic.windowTextColor} onChange={(v) => setIcon(i, { windowTextColor: v })} />
                </div>

                <HeadingFields icon={ic} sections={settings.sections} onChange={(p) => setIcon(i, p)} />

                {/* Per-Popup Background Image Upload */}
                <div className="space-y-1 rounded border bg-white p-2 text-xs">
                  <p className="font-medium text-slate-700">Popup Window Background Image (optional)</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => upload(e.target.files?.[0], (url) => setIcon(i, { windowBgImage: url }), 8)}
                  />
                  {ic.windowBgImage && (
                    <div className="pt-1">
                      {slider("Soft overlay", ic.windowBgOverlay ?? 0.25, 0, 0.85, (n) => setIcon(i, { windowBgOverlay: n }), 0.05)}
                      <button
                        type="button"
                        className="text-red-600 underline"
                        onClick={() => setIcon(i, { windowBgImage: undefined })}
                      >
                        Remove popup background image
                      </button>
                    </div>
                  )}
                </div>

                {fontSelect("Popup window font override", ic.windowFont, (v) => setIcon(i, { windowFont: v }))}

                <div className="text-sm">
                  <p className="text-xs text-slate-600">Or upload custom PNG icon</p>
                  <input
                    type="file"
                    accept="image/*"
                    className="text-xs"
                    onChange={(e) => upload(e.target.files?.[0], (url) => setIcon(i, { customIcon: url }), 4)}
                  />
                  {ic.customIcon && (
                    <button type="button" className="ml-2 text-xs text-red-600 underline" onClick={() => setIcon(i, { customIcon: undefined })}>
                      Remove custom icon
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {slider("Horizontal X (%)", ic.x ?? 50, 5, 95, (n) => setIcon(i, { x: n }))}
                  {slider("Vertical Y (%)", ic.y ?? 50, 8, 88, (n) => setIcon(i, { y: n }))}
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!ic.autoOpen} onChange={(e) => setIcon(i, { autoOpen: e.target.checked })} />
                  Auto-open this popup when visitor lands
                </label>

                <div className="rounded border bg-white p-2 text-sm">
                  <p className="mb-1 text-xs font-semibold text-slate-700">Window Content (tick one or more sections):</p>
                  {settings.sections.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 py-0.5 text-xs">
                      <input
                        type="checkbox"
                        checked={ic.sectionIds.includes(s.id)}
                        onChange={() =>
                          setIcon(i, {
                            sectionIds: ic.sectionIds.includes(s.id)
                              ? ic.sectionIds.filter((x) => x !== s.id)
                              : [...ic.sectionIds, s.id],
                          })
                        }
                      />
                      {secLabel(s)}
                    </label>
                  ))}
                </div>

                <div className="flex gap-3 text-xs">
                  <button type="button" className="underline" onClick={() => moveIcon(i, -1)}>Move Up</button>
                  <button type="button" className="underline" onClick={() => moveIcon(i, 1)}>Move Down</button>
                  <button type="button" className="text-red-600 underline" onClick={() => setD({ icons: icons.filter((_, j) => j !== i) })}>
                    Remove icon
                  </button>
                </div>
              </div>
            ))}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded border px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                onClick={() =>
                  setD({
                    icons: [
                      ...icons,
                      {
                        id: `icon-${Math.random().toString(36).slice(2, 7)}`,
                        label: "new folder",
                        style: "folder",
                        sectionIds: [],
                        windowSize: "md",
                        x: 50,
                        y: 50,
                      },
                    ],
                  })
                }
              >
                + Add icon
              </button>
              <button
                type="button"
                className="rounded border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
                onClick={() => {
                  const resumeSec = settings.sections.find((s) => s.id === "win-resume" || s.type === "pdf");
                  setD({
                    icons: [
                      ...icons,
                      {
                        id: `resume-${Math.random().toString(36).slice(2, 7)}`,
                        label: "resume / CV.pdf",
                        style: "resume",
                        color: "#dc2626",
                        sectionIds: resumeSec ? [resumeSec.id] : [],
                        windowSize: "lg",
                        x: 14,
                        y: 72,
                      },
                    ],
                  });
                }}
              >
                + Add Resume / CV Icon
              </button>
              <button
                type="button"
                className="rounded border px-3 py-1.5 text-sm hover:bg-slate-50"
                onClick={() => {
                  if (confirm("Reset icons to the default macOS folders/files (including Resume / CV)? Your content is kept."))
                    onChange(desktopPreset({ ...settings, desktop: { ...d, icons: [] } }));
                }}
              >
                Reset to default icons
              </button>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
