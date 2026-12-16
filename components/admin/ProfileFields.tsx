"use client";

import { useState, type ReactNode } from "react";
import { uploadPublic } from "@/lib/upload";
import {
  defaultProfileTheme,
  newProfile,
  type ArticleItem,
  type FontEntry,
  type Profile,
  type ProfileTheme,
  type Section,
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
      <input type="color" value={value ?? "#ffffff"} onChange={(e) => onChange(e.target.value)} />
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

function ListEditor<T>({
  title,
  items,
  onChange,
  blank,
  addLabel,
  children,
}: {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  addLabel: string;
  children: (item: T, set: (p: Partial<T>) => void) => ReactNode;
}) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const a = [...items];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <Panel title={title}>
      {items.map((it, i) => (
        <div key={i} className="space-y-1.5 rounded border p-2.5">
          {children(it, (p) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x))))}
          <div className="flex gap-3 pt-1 text-xs">
            <button type="button" className="underline" onClick={() => move(i, -1)}>Up</button>
            <button type="button" className="underline" onClick={() => move(i, 1)}>Down</button>
            <button type="button" className="text-red-600 underline" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="rounded border px-3 py-1.5 text-sm font-medium hover:bg-slate-50" onClick={() => onChange([...items, blank()])}>
        + {addLabel}
      </button>
    </Panel>
  );
}

const PROFILE_THEME_PRESETS: { name: string; patch: Partial<ProfileTheme> }[] = [
  {
    name: "Blush Cocoa .exe (Default)",
    patch: {
      windowTitleBg: "#f2ece9",
      windowTitleColor: "#4a3b36",
      windowBg: "#ffffff",
      borderColor: "#8c7a75",
      photoBg: "#f8eff1",
      emblemColor: "#57433c",
      fieldBg: "#fdf2f4",
      fieldBorderColor: "#9c8a85",
      fieldLabelColor: "#57433c",
      fieldTextColor: "#3d2f2b",
      tabWindowBg: "#ffffff",
      tabActiveBg: "#ffffff",
      tabActiveText: "#3d2f2b",
      tabInactiveText: "#6e5c57",
      tabBarBg: "#f6f1ef",
      filterPillBg: "#e3e8ff",
      filterPillText: "#3d2f2b",
      rowBg: "#ffffff",
      rowBorderColor: "#a89893",
      iconBoxBg: "#fdf2f4",
      iconBoxBorderColor: "#9c8a85",
      buttonBg: "#fdf2f4",
      buttonText: "#4a3b36",
      buttonBorderColor: "#8c7a75",
      primaryTextColor: "#3d2f2b",
      mutedTextColor: "#75635e",
      accentColor: "#57433c",
    },
  },
  {
    name: "Y2K Baby Blue OS",
    patch: {
      windowTitleBg: "#dbeafe",
      windowTitleColor: "#1e3a8a",
      windowBg: "#ffffff",
      borderColor: "#3b82f6",
      photoBg: "#eff6ff",
      emblemColor: "#2563eb",
      fieldBg: "#eff6ff",
      fieldBorderColor: "#60a5fa",
      fieldLabelColor: "#1d4ed8",
      fieldTextColor: "#1e293b",
      tabWindowBg: "#ffffff",
      tabActiveBg: "#ffffff",
      tabActiveText: "#1e3a8a",
      tabInactiveText: "#64748b",
      tabBarBg: "#eff6ff",
      filterPillBg: "#dbeafe",
      filterPillText: "#1e3a8a",
      rowBg: "#ffffff",
      rowBorderColor: "#93c5fd",
      iconBoxBg: "#eff6ff",
      iconBoxBorderColor: "#60a5fa",
      buttonBg: "#dbeafe",
      buttonText: "#1e3a8a",
      buttonBorderColor: "#3b82f6",
      primaryTextColor: "#1e293b",
      mutedTextColor: "#475569",
      accentColor: "#2563eb",
    },
  },
  {
    name: "Matcha Carto Studio",
    patch: {
      windowTitleBg: "#ecfdf5",
      windowTitleColor: "#064e3b",
      windowBg: "#ffffff",
      borderColor: "#34d399",
      photoBg: "#f0fdf4",
      emblemColor: "#059669",
      fieldBg: "#f0fdf4",
      fieldBorderColor: "#6ee7b7",
      fieldLabelColor: "#065f46",
      fieldTextColor: "#1f2937",
      tabWindowBg: "#ffffff",
      tabActiveBg: "#ffffff",
      tabActiveText: "#064e3b",
      tabInactiveText: "#6b7280",
      tabBarBg: "#ecfdf5",
      filterPillBg: "#d1fae5",
      filterPillText: "#064e3b",
      rowBg: "#ffffff",
      rowBorderColor: "#a7f3d0",
      iconBoxBg: "#ecfdf5",
      iconBoxBorderColor: "#6ee7b7",
      buttonBg: "#d1fae5",
      buttonText: "#064e3b",
      buttonBorderColor: "#10b981",
      primaryTextColor: "#1f2937",
      mutedTextColor: "#4b5563",
      accentColor: "#059669",
    },
  },
  {
    name: "Lavender Cyber Cute",
    patch: {
      windowTitleBg: "#f3e8ff",
      windowTitleColor: "#581c87",
      windowBg: "#ffffff",
      borderColor: "#a855f7",
      photoBg: "#faf5ff",
      emblemColor: "#7e22ce",
      fieldBg: "#faf5ff",
      fieldBorderColor: "#c084fc",
      fieldLabelColor: "#6b21a8",
      fieldTextColor: "#2e1065",
      tabWindowBg: "#ffffff",
      tabActiveBg: "#ffffff",
      tabActiveText: "#581c87",
      tabInactiveText: "#7e22ce",
      tabBarBg: "#f3e8ff",
      filterPillBg: "#e9d5ff",
      filterPillText: "#581c87",
      rowBg: "#ffffff",
      rowBorderColor: "#d8b4fe",
      iconBoxBg: "#faf5ff",
      iconBoxBorderColor: "#c084fc",
      buttonBg: "#f3e8ff",
      buttonText: "#581c87",
      buttonBorderColor: "#9333ea",
      primaryTextColor: "#2e1065",
      mutedTextColor: "#6b21a8",
      accentColor: "#7e22ce",
    },
  },
];

function ProfileDataEditor({
  section: s,
  fonts,
  onChange,
}: {
  section: Section;
  fonts: FontEntry[];
  onChange: (p: Partial<Section>) => void;
}) {
  const p: Profile = { ...newProfile(), ...(s.profile ?? {}) };
  const t: ProfileTheme = { ...defaultProfileTheme(), ...(p.theme ?? {}) };
  const setP = (patch: Partial<Profile>) => onChange({ profile: { ...p, ...patch } });
  const setT = (patch: Partial<ProfileTheme>) => setP({ theme: { ...t, ...patch } });
  const [status, setStatus] = useState("");

  // Quick "+ New Cartography" form state
  const [showNewCarto, setShowNewCarto] = useState(false);
  const [cartoTitle, setCartoTitle] = useState("");
  const [cartoCategory, setCartoCategory] = useState("");
  const [cartoYear, setCartoYear] = useState(String(new Date().getFullYear()));
  const [cartoTools, setCartoTools] = useState("QGIS");
  const [cartoDesc, setCartoDesc] = useState("");
  const [cartoFile, setCartoFile] = useState<File | null>(null);
  const [cartoBusy, setCartoBusy] = useState(false);

  // Quick "+ New Article" form state
  const [showNewArticle, setShowNewArticle] = useState(false);
  const [artTitle, setArtTitle] = useState("");
  const [artSub, setArtSub] = useState("");
  const [artCat, setArtCat] = useState("Spatial Analysis");
  const [artDate, setArtDate] = useState(new Date().toISOString().slice(0, 10));
  const [artTags, setArtTags] = useState("");
  const [artBody, setArtBody] = useState("");
  const [artCoverFile, setArtCoverFile] = useState<File | null>(null);
  const [artBusy, setArtBusy] = useState(false);

  async function uploadImageFile(file: File | undefined, apply: (url: string) => void) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(file.type)) return setStatus("Use a PNG, JPG, WEBP, GIF or SVG image.");
    if (file.size > 8 * 1024 * 1024) return setStatus("That image is over 8 MB. Compress it first (squoosh.app).");
    setStatus("Uploading...");
    try {
      apply(await uploadPublic(file, "site"));
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  async function uploadOne(file: File | undefined, key: "photoUrl" | "coverUrl") {
    await uploadImageFile(file, (url) => setP({ [key]: url } as Partial<Profile>));
  }

  async function createNewCartography(e: React.FormEvent) {
    e.preventDefault();
    if (!cartoFile) return setStatus("Please choose a PNG, JPG or WEBP map file first.");
    if (!/^image\/(png|jpeg|webp|gif)$/.test(cartoFile.type)) return setStatus("Use PNG, JPG, WEBP or GIF.");
    if (cartoFile.size > 12 * 1024 * 1024) return setStatus("File is over 12 MB. Compress it first.");
    setCartoBusy(true);
    setStatus("Uploading cartography plate...");
    try {
      const url = await uploadPublic(cartoFile, "site");
      const entry = {
        id: `carto-${Math.random().toString(36).slice(2, 7)}`,
        url,
        title: cartoTitle.trim() || cartoFile.name.replace(/\.[^.]+$/, ""),
        alt: cartoTitle.trim() || cartoFile.name.replace(/\.[^.]+$/, ""),
        caption: cartoDesc.trim(),
        category: cartoCategory.trim(),
        year: cartoYear.trim(),
        tools: cartoTools.trim(),
      };
      setP({ gallery: [entry, ...p.gallery] });
      setCartoTitle("");
      setCartoCategory("");
      setCartoDesc("");
      setCartoFile(null);
      setShowNewCarto(false);
      setStatus("Added to Carto Albums! Click Save at bottom to publish.");
    } catch (err: any) {
      setStatus(`Upload failed: ${err.message ?? err}`);
    } finally {
      setCartoBusy(false);
    }
  }

  async function createNewArticle(e: React.FormEvent) {
    e.preventDefault();
    if (!artTitle.trim()) return setStatus("Please enter an article title.");
    setArtBusy(true);
    setStatus("Saving article...");
    try {
      let coverUrl: string | undefined;
      if (artCoverFile) {
        coverUrl = await uploadPublic(artCoverFile, "site");
      }
      const newArt: ArticleItem = {
        id: `art-${Math.random().toString(36).slice(2, 7)}`,
        title: artTitle.trim(),
        subtitle: artSub.trim() || undefined,
        category: artCat.trim() || undefined,
        date: artDate.trim() || undefined,
        tags: artTags.trim() || undefined,
        coverUrl,
        body: artBody.trim() || "Write your article content here.",
      };
      setP({ articles: [newArt, ...(p.articles ?? [])] });
      setArtTitle("");
      setArtSub("");
      setArtTags("");
      setArtBody("");
      setArtCoverFile(null);
      setShowNewArticle(false);
      setStatus("Added to My Articles! Click Save at bottom to publish.");
    } catch (err: any) {
      setStatus(`Failed: ${err.message ?? err}`);
    } finally {
      setArtBusy(false);
    }
  }

  const moveGallery = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= p.gallery.length) return;
    const a = [...p.gallery];
    [a[i], a[j]] = [a[j], a[i]];
    setP({ gallery: a });
  };

  const fontSelect = (label: string, value: string | undefined, key: "titleFont" | "bodyFont") => (
    <label className="block text-sm">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => onChange({ [key]: e.target.value || undefined })}>
        <option value="">Site default</option>
        {fonts.map((f) => (
          <option key={f.family} value={f.family}>
            {f.family}
          </option>
        ))}
      </select>
    </label>
  );

  const themeFontSelect = (label: string, value: string | undefined, apply: (v?: string) => void) => (
    <label className="block text-xs">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => apply(e.target.value || undefined)}>
        <option value="">Default</option>
        {fonts.map((f) => (
          <option key={f.family} value={f.family}>
            {f.family}
          </option>
        ))}
      </select>
    </label>
  );

  const slider = (label: string, value: number, min: number, max: number, apply: (n: number) => void, step = 1) => (
    <label className="block text-xs">
      {label}: <span className="font-mono font-semibold">{value}</span>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => apply(+e.target.value)}
      />
    </label>
  );

  const check = (label: string, value: boolean | undefined, dflt: boolean, apply: (b: boolean) => void) => (
    <label className="flex items-center gap-2 text-xs">
      <input type="checkbox" checked={value ?? dflt} onChange={(e) => apply(e.target.checked)} />
      {label}
    </label>
  );

  const textField = (label: string, value: string | undefined, placeholder: string, apply: (v: string) => void) => (
    <label className="block text-xs">
      {label}
      <input className={input} placeholder={placeholder} value={value ?? ""} onChange={(e) => apply(e.target.value)} />
    </label>
  );

  const selectField = (
    label: string,
    value: string | undefined,
    options: [string, string][],
    apply: (v: string) => void
  ) => (
    <label className="block text-xs">
      {label}
      <select className={input} value={value ?? options[0][0]} onChange={(e) => apply(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );

  const articles = p.articles ?? [];

  return (
    <div className="space-y-4">
      {/* FULL VISUAL DESIGN & .EXE PROFILE CARD CUSTOMIZER */}
      <Panel title="Profile Card Design (.exe Style, Picture Frame, Opacity, Buttons & Fonts)">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium text-slate-600">Profile layout style:</label>
          <select
            className="rounded border px-2.5 py-1 text-xs font-medium"
            value={t.layoutMode || "exe-card"}
            onChange={(e) => setT({ layoutMode: e.target.value as ProfileTheme["layoutMode"] })}
          >
            <option value="exe-card">Retro .exe Profile Card + Folder Tabs (Recommended)</option>
            <option value="classic">Classic LinkedIn Cover + Cards</option>
          </select>
        </div>

        {/* Color Theme Presets */}
        <div className="space-y-1">
          <p className="text-xs text-slate-500">Quick aesthetic presets:</p>
          <div className="flex flex-wrap gap-1.5">
            {PROFILE_THEME_PRESETS.map((pr) => (
              <button
                key={pr.name}
                type="button"
                onClick={() => setT(pr.patch)}
                className="rounded-full border px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
              >
                {pr.name}
              </button>
            ))}
          </div>
        </div>

        {/* Header Title & Decorative Emblem */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Header Title, Window Bar &amp; Emblem</p>
          <input
            className={input}
            placeholder="Window bar title (e.g. Kilau Diva Piani.exe — empty = auto Name.exe)"
            value={t.windowTitle ?? ""}
            onChange={(e) => setT({ windowTitle: e.target.value })}
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              className={input}
              placeholder="Script letter (e.g. K)"
              value={t.scriptPrefix ?? ""}
              onChange={(e) => setT({ scriptPrefix: e.target.value })}
            />
            <input
              className={input}
              placeholder="Display word 1 (e.g. WebGIS)"
              value={t.displayTitleTop ?? "GIS"}
              onChange={(e) => setT({ displayTitleTop: e.target.value })}
            />
            <input
              className={input}
              placeholder="Display word 2 (e.g. Analyst)"
              value={t.displayTitleBottom ?? "Analyst"}
              onChange={(e) => setT({ displayTitleBottom: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs">
              Corner Emblem
              <select
                className={input}
                value={t.emblemStyle || "star"}
                onChange={(e) => setT({ emblemStyle: e.target.value as ProfileTheme["emblemStyle"] })}
              >
                <option value="star">Retro Star Cutout</option>
                <option value="compass">Cartography Compass Rose</option>
                <option value="sparkles">Y2K Sparkles</option>
                <option value="heart">Star Heart</option>
                <option value="custom">Custom Uploaded Emblem</option>
                <option value="none">None</option>
              </select>
            </label>
            <ColorField label="Emblem & accent color" value={t.emblemColor} onChange={(v) => setT({ emblemColor: v, accentColor: v })} />
          </div>
          {t.emblemStyle === "custom" && (
            <div className="text-xs">
              <p className="font-medium">Upload custom emblem (PNG/SVG)</p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => uploadImageFile(e.target.files?.[0], (url) => setT({ emblemCustomUrl: url }))}
              />
            </div>
          )}
        </div>

        {/* Picture Frame Customization */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Picture Frame &amp; Border</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs">
              Frame shape
              <select
                className={input}
                value={t.photoShape || "rounded-rect"}
                onChange={(e) => setT({ photoShape: e.target.value as ProfileTheme["photoShape"] })}
              >
                <option value="rounded-rect">Rounded Rectangle (like reference)</option>
                <option value="arch">Soft Arch</option>
                <option value="circle">Circle</option>
                <option value="square">Sharp Square</option>
              </select>
            </label>
            <ColorField label="Frame border color" value={t.photoBorderColor} onChange={(v) => setT({ photoBorderColor: v })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {slider("Frame corner radius (px)", t.photoRadius ?? 16, 0, 48, (n) => setT({ photoRadius: n }))}
            {slider("Frame border width (px)", t.photoBorderWidth ?? 1.5, 0, 6, (n) => setT({ photoBorderWidth: n }), 0.5)}
          </div>
          <ColorField label="Frame inner background" value={t.photoBg} onChange={(v) => setT({ photoBg: v })} />
        </div>

        {/* Show / hide parts of the top card + sizes */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Top Card Parts &amp; Sizes</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {check("Show window title bar", t.showTitleBar, true, (b) => setT({ showTitleBar: b }))}
            {check("Show script letter", t.showScript, true, (b) => setT({ showScript: b }))}
            {check("Show display title words", t.showDisplayTitle, true, (b) => setT({ showDisplayTitle: b }))}
            {check("Show form fields (name, role, location)", t.showFields, true, (b) => setT({ showFields: b }))}
            {check("Show contact / link buttons", t.showButtons, true, (b) => setT({ showButtons: b }))}
            {check("Soft shadow on windows", t.windowShadow, true, (b) => setT({ windowShadow: b }))}
            {check("Keep card frames inside pop-up windows (nested look)", t.popupFrame, false, (b) => setT({ popupFrame: b }))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {selectField(
              "Title bar circles",
              t.titleBarStyle,
              [
                ["dots", "Soft outline dots (like reference)"],
                ["mac", "macOS red / yellow / green"],
                ["none", "No circles"],
              ],
              (v) => setT({ titleBarStyle: v as ProfileTheme["titleBarStyle"] })
            )}
            {selectField(
              "Border line style",
              t.borderStyle,
              [
                ["solid", "Solid"],
                ["dashed", "Dashed"],
                ["dotted", "Dotted"],
                ["double", "Double"],
              ],
              (v) => setT({ borderStyle: v as ProfileTheme["borderStyle"] })
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {slider("Script letter size (px, 0 = auto)", t.scriptSize ?? 0, 0, 120, (n) => setT({ scriptSize: n || undefined }))}
            {slider("Display title size (px, 0 = auto)", t.displayTitleSize ?? 0, 0, 64, (n) => setT({ displayTitleSize: n || undefined }))}
            {slider("Field box border (px)", t.fieldBorderWidth ?? 1.5, 0, 4, (n) => setT({ fieldBorderWidth: n }), 0.5)}
            {slider("Field box corner radius (px)", t.fieldRadius ?? 10, 0, 30, (n) => setT({ fieldRadius: n }))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField label="Field label color" value={t.fieldLabelColor} onChange={(v) => setT({ fieldLabelColor: v })} />
            <ColorField label="Field text color" value={t.fieldTextColor} onChange={(v) => setT({ fieldTextColor: v })} />
          </div>
        </div>

        {/* Photo layout (desktop + mobile) */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Photo Layout &amp; Mobile</p>
          {check("Phones: keep photo beside the header (like the reference). Untick = photo on top", t.mobileSideBySide, true, (b) =>
            setT({ mobileSideBySide: b })
          )}
          <div className="grid grid-cols-2 gap-2">
            {selectField(
              "Photo position",
              t.photoPosition,
              [
                ["left", "Left"],
                ["right", "Right"],
              ],
              (v) => setT({ photoPosition: v as ProfileTheme["photoPosition"] })
            )}
            {selectField(
              "Photo fit",
              t.photoFit,
              [
                ["cover", "Fill frame (crop)"],
                ["contain", "Show whole photo"],
              ],
              (v) => setT({ photoFit: v as ProfileTheme["photoFit"] })
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {slider("Photo width - desktop (px)", t.photoWidth ?? 195, 90, 320, (n) => setT({ photoWidth: n }))}
            {slider("Photo width - phone (px)", t.photoWidthMobile ?? 112, 70, 200, (n) => setT({ photoWidthMobile: n }))}
            {slider("Photo height ratio (height / width)", t.photoAspect ?? 1.18, 0.7, 1.6, (n) => setT({ photoAspect: n }), 0.02)}
            {check("Soft inner shadow on photo", t.photoShadow, true, (b) => setT({ photoShadow: b }))}
            {slider("Photo focus - horizontal (%)", t.photoFocusX ?? 50, 0, 100, (n) => setT({ photoFocusX: n }))}
            {slider("Photo focus - vertical (%)", t.photoFocusY ?? 50, 0, 100, (n) => setT({ photoFocusY: n }))}
          </div>
          {textField("Text shown when there is no photo", t.photoPlaceholder, "Upload Photo", (v) => setT({ photoPlaceholder: v }))}
        </div>

        {/* Background, Borders & Opacity */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Card Background, Borders &amp; Opacity</p>
          <div className="grid grid-cols-2 gap-2">
            <ColorField label="Top card background" value={t.windowBg} onChange={(v) => setT({ windowBg: v })} />
            <ColorField label="Top card gradient to" value={t.windowBg2} onChange={(v) => setT({ windowBg2: v })} />
            <ColorField label="Title bar background" value={t.windowTitleBg} onChange={(v) => setT({ windowTitleBg: v })} />
            <ColorField label="Title bar text" value={t.windowTitleColor} onChange={(v) => setT({ windowTitleColor: v })} />
            <ColorField label="Lower tabs background" value={t.tabWindowBg} onChange={(v) => setT({ tabWindowBg: v })} />
            <ColorField label="Outer border color" value={t.borderColor} onChange={(v) => setT({ borderColor: v })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {slider("Top card opacity", t.windowBgOpacity ?? 1, 0.2, 1, (n) => setT({ windowBgOpacity: n }), 0.05)}
            {slider("Lower window opacity", t.tabWindowBgOpacity ?? 1, 0.2, 1, (n) => setT({ tabWindowBgOpacity: n }), 0.05)}
            {slider("Window corner radius (px)", t.windowRadius ?? 22, 0, 36, (n) => setT({ windowRadius: n }))}
            {slider("Border thickness (px)", t.borderWidth ?? 1.5, 0.5, 4, (n) => setT({ borderWidth: n }), 0.5)}
          </div>
          <div className="text-xs">
            <p className="font-medium">Card background texture/image (optional)</p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadImageFile(e.target.files?.[0], (url) => setT({ windowBgImage: url }))}
            />
            {t.windowBgImage && (
              <button type="button" className="ml-2 text-red-600 underline" onClick={() => setT({ windowBgImage: undefined })}>
                Remove image
              </button>
            )}
          </div>
        </div>

        {/* Form Fields, Row Cards & Buttons */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Input Boxes, Buttons &amp; Entry Rows</p>
          <div className="grid grid-cols-3 gap-2">
            <input
              className={input}
              placeholder="Field 1 label (Full Name)"
              value={t.field1Label ?? "Full Name"}
              onChange={(e) => setT({ field1Label: e.target.value })}
            />
            <input
              className={input}
              placeholder="Field 2 label (Role / Focus)"
              value={t.field2Label ?? "Role / Focus"}
              onChange={(e) => setT({ field2Label: e.target.value })}
            />
            <input
              className={input}
              placeholder="Field 3 label (Location)"
              value={t.field3Label ?? "Location"}
              onChange={(e) => setT({ field3Label: e.target.value })}
            />
          </div>
          <input
            className={input}
            placeholder="Field 3 custom value (optional — leave blank to use Location)"
            value={t.field3Value ?? ""}
            onChange={(e) => setT({ field3Value: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <ColorField label="Field box fill" value={t.fieldBg} onChange={(v) => setT({ fieldBg: v })} />
            <ColorField label="Field border color" value={t.fieldBorderColor} onChange={(v) => setT({ fieldBorderColor: v })} />
            <ColorField label="Button fill" value={t.buttonBg} onChange={(v) => setT({ buttonBg: v })} />
            <ColorField label="Button text color" value={t.buttonText} onChange={(v) => setT({ buttonText: v })} />
            <ColorField label="Button border color" value={t.buttonBorderColor} onChange={(v) => setT({ buttonBorderColor: v })} />
            <ColorField label="Filter pill fill (Newest)" value={t.filterPillBg} onChange={(v) => setT({ filterPillBg: v })} />
            <ColorField label="Entry row background" value={t.rowBg} onChange={(v) => setT({ rowBg: v })} />
            <ColorField label="Logo square fill" value={t.iconBoxBg} onChange={(v) => setT({ iconBoxBg: v })} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {slider("Button radius (px)", t.buttonRadius ?? 999, 0, 999, (n) => setT({ buttonRadius: n }))}
            {slider("Button opacity", t.buttonOpacity ?? 1, 0.2, 1, (n) => setT({ buttonOpacity: n }), 0.05)}
            {slider("Row card opacity", t.rowBgOpacity ?? 1, 0.2, 1, (n) => setT({ rowBgOpacity: n }), 0.05)}
          </div>
        </div>

        {/* Tabs, entry rows, logos & floating button */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Tabs, Entry Rows, Logos &amp; Floating Button</p>
          <div className="grid grid-cols-2 gap-2">
            <ColorField label="Tab bar background" value={t.tabBarBg} onChange={(v) => setT({ tabBarBg: v })} />
            <ColorField label="Active tab background" value={t.tabActiveBg} onChange={(v) => setT({ tabActiveBg: v })} />
            <ColorField label="Active tab text" value={t.tabActiveText} onChange={(v) => setT({ tabActiveText: v })} />
            <ColorField label="Inactive tab text" value={t.tabInactiveText} onChange={(v) => setT({ tabInactiveText: v })} />
            <ColorField label="Sort pill text" value={t.filterPillText} onChange={(v) => setT({ filterPillText: v })} />
            <ColorField label="Entry row border color" value={t.rowBorderColor} onChange={(v) => setT({ rowBorderColor: v })} />
            <ColorField label="Logo square border color" value={t.iconBoxBorderColor} onChange={(v) => setT({ iconBoxBorderColor: v })} />
            <ColorField label="Floating button fill" value={t.fabBg} onChange={(v) => setT({ fabBg: v })} />
            <ColorField label="Floating button text" value={t.fabText} onChange={(v) => setT({ fabText: v })} />
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {check("Show expand / compact button", t.showExpandButton, true, (b) => setT({ showExpandButton: b }))}
            {check("Show Newest / Oldest pill", t.showSortPill, true, (b) => setT({ showSortPill: b }))}
            {check("Show floating button (+)", t.showFab, true, (b) => setT({ showFab: b }))}
            {check("Soft shadow on entry rows", t.rowShadow, false, (b) => setT({ rowShadow: b }))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {selectField(
              "Right end of each row",
              t.rowEnd,
              [
                ["checkbox", "Checkbox (shows details)"],
                ["chevron", "Arrow (shows details)"],
                ["none", "Nothing"],
              ],
              (v) => setT({ rowEnd: v as ProfileTheme["rowEnd"] })
            )}
            {selectField(
              "Row border line",
              t.rowBorderStyle,
              [
                ["solid", "Solid"],
                ["dashed", "Dashed"],
                ["dotted", "Dotted"],
              ],
              (v) => setT({ rowBorderStyle: v as ProfileTheme["rowBorderStyle"] })
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {slider("Gap between rows (px)", t.rowGap ?? 12, 0, 32, (n) => setT({ rowGap: n }))}
            {slider("Row border width (px)", t.rowBorderWidth ?? 1.5, 0, 4, (n) => setT({ rowBorderWidth: n }), 0.5)}
            {slider("Row corner radius (px)", t.rowRadius ?? 16, 0, 32, (n) => setT({ rowRadius: n }))}
            {slider("Folder tab corner radius (px)", t.tabRadius ?? 12, 0, 24, (n) => setT({ tabRadius: n }))}
            {slider("Row title size (px)", t.rowTitleSize ?? 16, 11, 26, (n) => setT({ rowTitleSize: n }))}
            {slider("Row text size (px)", t.rowTextSize ?? 14, 10, 20, (n) => setT({ rowTextSize: n }))}
          </div>
          <p className="pt-1 text-xs font-medium text-slate-600">Logo square (Experience / Education / Achievements)</p>
          <div className="grid grid-cols-2 gap-2">
            {slider("Logo size (px)", t.logoSize ?? 48, 28, 96, (n) => setT({ logoSize: n }))}
            {slider("Logo corner radius (px)", t.iconBoxRadius ?? 10, 0, 48, (n) => setT({ iconBoxRadius: n }))}
            {slider("Logo border width (px)", t.iconBoxBorderWidth ?? 1.5, 0, 4, (n) => setT({ iconBoxBorderWidth: n }), 0.5)}
            {selectField(
              "Logo fit",
              t.logoFit,
              [
                ["contain", "Show whole logo"],
                ["cover", "Fill the square"],
              ],
              (v) => setT({ logoFit: v as ProfileTheme["logoFit"] })
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {textField("Sort pill text (newest first)", t.sortPillNewest, "Newest", (v) => setT({ sortPillNewest: v }))}
            {textField("Sort pill text (oldest first)", t.sortPillOldest, "Oldest", (v) => setT({ sortPillOldest: v }))}
            {textField("Floating button label", t.fabLabel, "+", (v) => setT({ fabLabel: v }))}
            {textField("Floating button link (blank = main button link)", t.fabHref, "mailto:you@mail.com or https://...", (v) => setT({ fabHref: v }))}
          </div>
          {textField("Text for empty tabs (blank = default message)", t.emptyText, "Nothing here yet.", (v) => setT({ emptyText: v }))}
          <div className="text-xs">
            <p className="font-medium">Lower window background image (optional)</p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadImageFile(e.target.files?.[0], (url) => setT({ tabWindowBgImage: url }))}
            />
            {t.tabWindowBgImage && (
              <button type="button" className="ml-2 text-red-600 underline" onClick={() => setT({ tabWindowBgImage: undefined })}>
                Remove image
              </button>
            )}
          </div>
        </div>

        {/* Typography & Tab Labels */}
        <div className="space-y-2 rounded-lg border bg-slate-50/60 p-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Profile Typography &amp; Text Colors</p>
          <div className="grid grid-cols-2 gap-2">
            {themeFontSelect("Script initial font", t.scriptFont, (v) => setT({ scriptFont: v }))}
            {themeFontSelect("Display title font", t.displayFont, (v) => setT({ displayFont: v }))}
            {themeFontSelect("Headings & tabs font", t.headingFont, (v) => setT({ headingFont: v }))}
            {themeFontSelect("Row monospace font", t.monoFont, (v) => setT({ monoFont: v }))}
            {themeFontSelect("Body font", t.bodyFont, (v) => setT({ bodyFont: v }))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <ColorField label="Primary text color" value={t.primaryTextColor} onChange={(v) => setT({ primaryTextColor: v })} />
            <ColorField label="Muted / subtext color" value={t.mutedTextColor} onChange={(v) => setT({ mutedTextColor: v })} />
          </div>
          <p className="pt-1 text-xs font-medium text-slate-600">Custom Tab Names:</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["experience", "Experience"],
                ["education", "Education"],
                ["certifications", "Achievements"],
                ["skills", "Skills"],
                ["about", "About"],
                ["gallery", "Albums"],
                ["languages", "Languages"],
                ["webmaps", "WebMaps"],
                ["articles", "Articles"],
              ] as const
            ).map(([k, placeholder]) => (
              <input
                key={k}
                className={input}
                placeholder={placeholder}
                value={t.tabLabels?.[k] ?? placeholder}
                onChange={(e) =>
                  setT({
                    tabLabels: { ...(t.tabLabels ?? {}), [k]: e.target.value },
                  })
                }
              />
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="Profile photo and cover">
        <div className="flex items-center gap-3">
          {p.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photoUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-200 text-xs text-slate-500">
              No photo
            </div>
          )}
          <div className="text-sm">
            <p>Profile portrait photo</p>
            <input type="file" accept="image/*" className="text-sm" onChange={(e) => uploadOne(e.target.files?.[0], "photoUrl")} />
            {p.photoUrl && (
              <button type="button" className="block text-xs text-red-600 underline" onClick={() => setP({ photoUrl: undefined })}>
                Remove photo
              </button>
            )}
          </div>
        </div>
        <div className="text-sm">
          <p>Cover banner (used in Classic LinkedIn mode, optional)</p>
          <input type="file" accept="image/*" className="text-sm" onChange={(e) => uploadOne(e.target.files?.[0], "coverUrl")} />
          {p.coverUrl && (
            <button type="button" className="block text-xs text-red-600 underline" onClick={() => setP({ coverUrl: undefined })}>
              Remove cover image
            </button>
          )}
        </div>
        <ColorField label="Cover color (Classic mode)" value={p.coverColor} onChange={(v) => setP({ coverColor: v })} />
        <ColorField label="Cover gradient to" value={p.coverColor2} onChange={(v) => setP({ coverColor2: v })} />
        {status && <p className="text-xs font-medium text-blue-600">{status}</p>}
      </Panel>

      <Panel title="Basics">
        <input className={input} placeholder="Full name" value={p.name} onChange={(e) => setP({ name: e.target.value })} />
        <input
          className={input}
          placeholder="Headline / Role (e.g. GIS Analyst | Remote Sensing | WebGIS)"
          value={p.headline}
          onChange={(e) => setP({ headline: e.target.value })}
        />
        <input
          className={input}
          placeholder="Location (e.g. Jakarta, Indonesia)"
          value={p.location ?? ""}
          onChange={(e) => setP({ location: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            className={input}
            placeholder="Main button text"
            value={p.contactLabel ?? ""}
            onChange={(e) => setP({ contactLabel: e.target.value })}
          />
          <input
            className={input}
            placeholder="mailto:you@mail.com or https://..."
            value={p.contactHref ?? ""}
            onChange={(e) => setP({ contactHref: e.target.value })}
          />
        </div>
        <textarea
          className={input}
          rows={3}
          placeholder={"Links, one per line:\nLinkedIn | https://linkedin.com/in/you"}
          value={p.links ?? ""}
          onChange={(e) => setP({ links: e.target.value })}
        />
      </Panel>

      <Panel title="About (Markdown allowed)">
        <textarea className={input} rows={5} value={p.about ?? ""} onChange={(e) => setP({ about: e.target.value })} />
      </Panel>

      {/* Experience with Organization Logo Upload */}
      <ListEditor
        title="Experience (with Organization / Company Logo)"
        items={p.experience}
        onChange={(experience) => setP({ experience })}
        blank={() => ({ title: "", org: "", period: "", location: "", description: "", logoUrl: undefined })}
        addLabel="Add experience"
      >
        {(e, set) => (
          <>
            <div className="flex items-center gap-3">
              {e.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg border bg-white object-contain p-1" />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-slate-50 text-[10px] text-slate-400">
                  Logo
                </div>
              )}
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-medium text-slate-700">Organization / Company Logo (PNG/JPG/SVG)</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(ev) => uploadImageFile(ev.target.files?.[0], (url) => set({ logoUrl: url }))}
                />
                {e.logoUrl && (
                  <button type="button" className="ml-2 text-red-600 underline" onClick={() => set({ logoUrl: undefined })}>
                    Remove logo
                  </button>
                )}
              </div>
            </div>
            <input className={input} placeholder="Job title / Role" value={e.title} onChange={(ev) => set({ title: ev.target.value })} />
            <input className={input} placeholder="Company / Organization" value={e.org} onChange={(ev) => set({ org: ev.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder="Jan 2023 - Present" value={e.period ?? ""} onChange={(ev) => set({ period: ev.target.value })} />
              <input className={input} placeholder="Location" value={e.location ?? ""} onChange={(ev) => set({ location: ev.target.value })} />
            </div>
            <textarea
              className={input}
              rows={3}
              placeholder="What you did (new lines are kept)"
              value={e.description ?? ""}
              onChange={(ev) => set({ description: ev.target.value })}
            />
          </>
        )}
      </ListEditor>

      {/* Education with School / University Logo Upload */}
      <ListEditor
        title="Education (with School / University Logo)"
        items={p.education}
        onChange={(education) => setP({ education })}
        blank={() => ({ school: "", degree: "", period: "", description: "", logoUrl: undefined })}
        addLabel="Add education"
      >
        {(e, set) => (
          <>
            <div className="flex items-center gap-3">
              {e.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg border bg-white object-contain p-1" />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-slate-50 text-[10px] text-slate-400">
                  Logo
                </div>
              )}
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-medium text-slate-700">University / School Logo (PNG/JPG/SVG)</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(ev) => uploadImageFile(ev.target.files?.[0], (url) => set({ logoUrl: url }))}
                />
                {e.logoUrl && (
                  <button type="button" className="ml-2 text-red-600 underline" onClick={() => set({ logoUrl: undefined })}>
                    Remove logo
                  </button>
                )}
              </div>
            </div>
            <input className={input} placeholder="School / university" value={e.school} onChange={(ev) => set({ school: ev.target.value })} />
            <input className={input} placeholder="Degree, field of study" value={e.degree ?? ""} onChange={(ev) => set({ degree: ev.target.value })} />
            <input className={input} placeholder="2018 - 2022" value={e.period ?? ""} onChange={(ev) => set({ period: ev.target.value })} />
            <textarea
              className={input}
              rows={2}
              placeholder="Notes (optional)"
              value={e.description ?? ""}
              onChange={(ev) => set({ description: ev.target.value })}
            />
          </>
        )}
      </ListEditor>

      {/* Achievements & Certifications with Badge / Issuer Logo Upload */}
      <ListEditor
        title="Achievements and Certifications (with Issuer / Badge Logo)"
        items={p.certifications}
        onChange={(certifications) => setP({ certifications })}
        blank={() => ({ name: "", issuer: "", year: "", description: "", logoUrl: undefined })}
        addLabel="Add achievement / certification"
      >
        {(c, set) => (
          <>
            <div className="flex items-center gap-3">
              {c.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg border bg-white object-contain p-1" />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-slate-50 text-[10px] text-slate-400">
                  Logo
                </div>
              )}
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-medium text-slate-700">Issuer / Badge Logo (PNG/JPG/SVG)</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(ev) => uploadImageFile(ev.target.files?.[0], (url) => set({ logoUrl: url }))}
                />
                {c.logoUrl && (
                  <button type="button" className="ml-2 text-red-600 underline" onClick={() => set({ logoUrl: undefined })}>
                    Remove logo
                  </button>
                )}
              </div>
            </div>
            <input className={input} placeholder="Certificate or achievement name" value={c.name} onChange={(ev) => set({ name: ev.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder="Issuer / event" value={c.issuer ?? ""} onChange={(ev) => set({ issuer: ev.target.value })} />
              <input className={input} placeholder="Year" value={c.year ?? ""} onChange={(ev) => set({ year: ev.target.value })} />
            </div>
            <textarea
              className={input}
              rows={2}
              placeholder="Details / credential ID (optional)"
              value={c.description ?? ""}
              onChange={(ev) => set({ description: ev.target.value })}
            />
          </>
        )}
      </ListEditor>

      <Panel title="Skills and languages">
        <input className={input} placeholder="Skills, comma separated" value={p.skills ?? ""} onChange={(e) => setP({ skills: e.target.value })} />
        <input
          className={input}
          placeholder="Languages, comma separated (Indonesian (native), English)"
          value={p.languages ?? ""}
          onChange={(e) => setP({ languages: e.target.value })}
        />
      </Panel>

      {/* Carto Albums */}
      <Panel title="Carto Albums (Zoomable PNG/JPG Maps + Description Below)">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Visitors can click any map in Carto Albums to open the zoomable lightbox with its description below.
          </p>
          <button
            type="button"
            onClick={() => setShowNewCarto((v) => !v)}
            className="shrink-0 rounded-lg bg-pink-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pink-700"
          >
            {showNewCarto ? "Cancel" : "+ New Cartography"}
          </button>
        </div>

        {showNewCarto && (
          <form onSubmit={createNewCartography} className="space-y-2.5 rounded-lg border-2 border-pink-200 bg-pink-50/40 p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-pink-800">Add New Cartography Map</p>
            <input
              required
              className={input}
              placeholder="Map Title"
              value={cartoTitle}
              onChange={(e) => setCartoTitle(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <input className={input} placeholder="Category" value={cartoCategory} onChange={(e) => setCartoCategory(e.target.value)} />
              <input className={input} placeholder="Tools" value={cartoTools} onChange={(e) => setCartoTools(e.target.value)} />
              <input className={input} placeholder="Year" value={cartoYear} onChange={(e) => setCartoYear(e.target.value)} />
            </div>
            <textarea
              className={input}
              rows={3}
              placeholder="Description shown below the map..."
              value={cartoDesc}
              onChange={(e) => setCartoDesc(e.target.value)}
            />
            <div className="text-xs">
              <label className="block font-medium text-slate-700">Map Image (PNG, JPG, WEBP)</label>
              <input
                type="file"
                required
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setCartoFile(e.target.files?.[0] ?? null)}
                className="mt-1 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={cartoBusy}
              className="rounded-lg bg-pink-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
            >
              {cartoBusy ? "Uploading..." : "Add to Carto Albums"}
            </button>
          </form>
        )}

        {p.gallery.map((g, i) => (
          <div key={g.url + i} className="flex gap-2.5 rounded-lg border p-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.url} alt="" className="h-20 w-20 shrink-0 rounded bg-slate-100 object-contain" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <input
                className={input}
                placeholder="Map title"
                value={g.title ?? g.alt ?? ""}
                onChange={(e) =>
                  setP({
                    gallery: p.gallery.map((x, j) => (j === i ? { ...x, title: e.target.value, alt: e.target.value } : x)),
                  })
                }
              />
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  className={input}
                  placeholder="Category"
                  value={g.category ?? ""}
                  onChange={(e) =>
                    setP({ gallery: p.gallery.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)) })
                  }
                />
                <input
                  className={input}
                  placeholder="Tools"
                  value={g.tools ?? ""}
                  onChange={(e) =>
                    setP({ gallery: p.gallery.map((x, j) => (j === i ? { ...x, tools: e.target.value } : x)) })
                  }
                />
                <input
                  className={input}
                  placeholder="Year"
                  value={g.year ?? ""}
                  onChange={(e) =>
                    setP({ gallery: p.gallery.map((x, j) => (j === i ? { ...x, year: e.target.value } : x)) })
                  }
                />
              </div>
              <textarea
                className={input}
                rows={2}
                placeholder="Description shown below the PNG..."
                value={g.caption ?? ""}
                onChange={(e) =>
                  setP({ gallery: p.gallery.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)) })
                }
              />
              <div className="flex gap-3 text-xs">
                <button type="button" className="underline" onClick={() => moveGallery(i, -1)}>Up</button>
                <button type="button" className="underline" onClick={() => moveGallery(i, 1)}>Down</button>
                <button
                  type="button"
                  className="text-red-600 underline"
                  onClick={() => setP({ gallery: p.gallery.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </Panel>

      {/* My Articles */}
      <Panel title="My Articles (Field Notes & Spatial Essays)">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Publish full Markdown articles inside your "my articles" desktop folder.
          </p>
          <button
            type="button"
            onClick={() => setShowNewArticle((v) => !v)}
            className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {showNewArticle ? "Cancel" : "+ New Article"}
          </button>
        </div>

        {showNewArticle && (
          <form onSubmit={createNewArticle} className="space-y-2.5 rounded-lg border-2 border-emerald-200 bg-emerald-50/40 p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Write New Article</p>
            <input required className={input} placeholder="Article Title" value={artTitle} onChange={(e) => setArtTitle(e.target.value)} />
            <input className={input} placeholder="Subtitle" value={artSub} onChange={(e) => setArtSub(e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <input className={input} placeholder="Category" value={artCat} onChange={(e) => setArtCat(e.target.value)} />
              <input className={input} placeholder="Date" value={artDate} onChange={(e) => setArtDate(e.target.value)} />
              <input className={input} placeholder="Tags" value={artTags} onChange={(e) => setArtTags(e.target.value)} />
            </div>
            <div className="text-xs">
              <label className="block font-medium text-slate-700">Cover Image (optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setArtCoverFile(e.target.files?.[0] ?? null)} className="mt-1 text-xs" />
            </div>
            <textarea required className={input} rows={6} placeholder="Write your article in Markdown..." value={artBody} onChange={(e) => setArtBody(e.target.value)} />
            <button
              type="submit"
              disabled={artBusy}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {artBusy ? "Saving..." : "Add to My Articles"}
            </button>
          </form>
        )}

        {articles.map((art, i) => (
          <div key={art.id} className="space-y-1.5 rounded-lg border p-2.5">
            <input
              className={input}
              placeholder="Article title"
              value={art.title}
              onChange={(e) =>
                setP({ articles: articles.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })
              }
            />
            <input
              className={input}
              placeholder="Subtitle"
              value={art.subtitle ?? ""}
              onChange={(e) =>
                setP({ articles: articles.map((x, j) => (j === i ? { ...x, subtitle: e.target.value } : x)) })
              }
            />
            <div className="grid grid-cols-3 gap-1.5">
              <input
                className={input}
                placeholder="Category"
                value={art.category ?? ""}
                onChange={(e) =>
                  setP({ articles: articles.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)) })
                }
              />
              <input
                className={input}
                placeholder="Date"
                value={art.date ?? ""}
                onChange={(e) =>
                  setP({ articles: articles.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })
                }
              />
              <input
                className={input}
                placeholder="Tags"
                value={art.tags ?? ""}
                onChange={(e) =>
                  setP({ articles: articles.map((x, j) => (j === i ? { ...x, tags: e.target.value } : x)) })
                }
              />
            </div>
            <textarea
              className={input}
              rows={4}
              placeholder="Markdown body..."
              value={art.body}
              onChange={(e) =>
                setP({ articles: articles.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) })
              }
            />
            <button
              type="button"
              className="text-xs text-red-600 underline"
              onClick={() => setP({ articles: articles.filter((_, j) => j !== i) })}
            >
              Remove article
            </button>
          </div>
        ))}
      </Panel>

      <Panel title="Section settings">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={s.visible} onChange={(e) => onChange({ visible: e.target.checked })} />
          Visible on classic layout
        </label>
        <input
          className={input}
          placeholder="Name in the top menu (empty = not in menu)"
          value={s.navLabel ?? ""}
          onChange={(e) => onChange({ navLabel: e.target.value })}
        />
        <ColorField label="Background behind the cards" value={s.bgColor} onChange={(v) => onChange({ bgColor: v })} />
        <ColorField label="Gradient to (optional)" value={s.bgColor2} onChange={(v) => onChange({ bgColor2: v })} />
        <label className="block text-sm">
          Spacing
          <select className={input} value={s.padding} onChange={(e) => onChange({ padding: e.target.value as Section["padding"] })}>
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="spacious">Spacious</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          {fontSelect("Title font", s.titleFont, "titleFont")}
          {fontSelect("Text font", s.bodyFont, "bodyFont")}
        </div>
      </Panel>
    </div>
  );
}

const CARDS: [string, string][] = [
  ["top", "Photo, name and headline (.exe Card)"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["certifications", "Achievements & Certifications"],
  ["skills", "Skills"],
  ["about", "About"],
  ["languages", "Languages"],
  ["webmaps", "Interactive WebMaps (GEE / ArcGIS)"],
  ["articles", "My Articles"],
  ["gallery", "Carto Albums"],
];

type EditorProps = Parameters<typeof ProfileDataEditor>[0] & { allSections?: Section[] };

export default function ProfileEditor(props: EditorProps) {
  const { allSections = [], ...rest } = props;
  const { section: s, fonts, onChange } = rest;
  const sources = allSections.filter((x) => x.type === "profile" && x.id !== s.id && !x.sourceId);
  const show = s.profileShow && s.profileShow.length ? s.profileShow : CARDS.map((c) => c[0]);
  const toggle = (k: string) =>
    onChange({ profileShow: show.includes(k) ? show.filter((x) => x !== k) : [...show, k] });

  const fontSelect = (label: string, value: string | undefined, key: "titleFont" | "bodyFont") => (
    <label className="block text-sm">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => onChange({ [key]: e.target.value || undefined })}>
        <option value="">Site default</option>
        {fonts.map((f) => (
          <option key={f.family} value={f.family}>
            {f.family}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <Panel title="Data and cards">
        <label className="block text-sm">
          Where does the data come from?
          <select className={input} value={s.sourceId ?? ""} onChange={(e) => onChange({ sourceId: e.target.value || undefined })}>
            <option value="">This section (I type it here)</option>
            {sources.map((x) => (
              <option key={x.id} value={x.id}>
                Reuse the data of: {x.profile?.name || x.id}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm">Cards / Tabs to show inside this window</p>
        <div className="grid grid-cols-2 gap-1 text-sm">
          {CARDS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2">
              <input type="checkbox" checked={show.includes(k)} onChange={() => toggle(k)} />
              {label}
            </label>
          ))}
        </div>
      </Panel>

      {s.sourceId ? (
        <Panel title="Section settings">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.visible} onChange={(e) => onChange({ visible: e.target.checked })} />
            Visible on the classic page
          </label>
          <ColorField label="Background behind the cards" value={s.bgColor} onChange={(v) => onChange({ bgColor: v })} />
          <ColorField label="Gradient to (optional)" value={s.bgColor2} onChange={(v) => onChange({ bgColor2: v })} />
          <label className="block text-sm">
            Spacing
            <select className={input} value={s.padding} onChange={(e) => onChange({ padding: e.target.value as Section["padding"] })}>
              <option value="compact">Compact</option>
              <option value="normal">Normal</option>
              <option value="spacious">Spacious</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {fontSelect("Title font", s.titleFont, "titleFont")}
            {fontSelect("Text font", s.bodyFont, "bodyFont")}
          </div>
          <p className="text-xs text-slate-500">
            Section id: <code>{s.id}</code>
          </p>
        </Panel>
      ) : (
        <ProfileDataEditor {...rest} />
      )}
    </div>
  );
}
