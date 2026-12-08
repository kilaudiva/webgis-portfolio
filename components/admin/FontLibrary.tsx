"use client";

import { useState } from "react";
import { uploadPublic } from "@/lib/upload";
import type { FontEntry } from "@/lib/siteSettings";

const POPULAR = [
  "Inter", "Poppins", "Montserrat", "DM Sans", "Space Grotesk", "Manrope", "Outfit", "Work Sans",
  "Nunito", "Raleway", "IBM Plex Sans", "Playfair Display", "Lora", "Merriweather", "Fraunces",
  "Source Serif 4", "Cormorant Garamond", "Roboto Slab", "Oswald", "Bebas Neue",
];
const MIME: Record<string, string> = { woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" };
const FORMAT: Record<string, string> = { woff2: "woff2", woff: "woff", ttf: "truetype", otf: "opentype" };

const input = "w-full rounded border px-2 py-1.5 text-sm";

type Patch = { fonts?: FontEntry[]; headingFont?: string; bodyFont?: string };

export default function FontLibrary({
  fonts,
  headingFont,
  bodyFont,
  onChange,
}: {
  fonts: FontEntry[];
  headingFont?: string;
  bodyFont?: string;
  onChange: (p: Patch) => void;
}) {
  const [gName, setGName] = useState("");
  const [gWeights, setGWeights] = useState("400;700");
  const [uName, setUName] = useState("");
  const [status, setStatus] = useState("");

  const exists = (name: string) => fonts.some((f) => f.family.toLowerCase() === name.toLowerCase());

  function addGoogle() {
    const name = gName.trim();
    if (!name) return;
    if (exists(name)) return setStatus("That font is already in the library.");
    onChange({ fonts: [...fonts, { family: name, source: "google", weights: gWeights.trim() || "400;700" }] });
    setGName("");
    setStatus("");
  }

  async function upload(file?: File) {
    if (!file) return;
    const name = uName.trim();
    if (!name) return setStatus("Type a font name first (this is the name you will select later).");
    if (exists(name)) return setStatus("That name is already used.");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!FORMAT[ext]) return setStatus("Use a .woff2, .woff, .ttf or .otf file.");
    setStatus("Uploading...");
    try {
      const url = await uploadPublic(file, "fonts", MIME[ext]);
      onChange({ fonts: [...fonts, { family: name, source: "upload", url, format: FORMAT[ext] }] });
      setUName("");
      setStatus("Font uploaded.");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  function remove(family: string) {
    onChange({
      fonts: fonts.filter((f) => f.family !== family),
      ...(headingFont === family ? { headingFont: undefined } : {}),
      ...(bodyFont === family ? { bodyFont: undefined } : {}),
    });
  }

  const select = (label: string, value: string | undefined, key: "headingFont" | "bodyFont") => (
    <label className="block text-sm">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => onChange({ [key]: e.target.value || undefined })}>
        <option value="">System default</option>
        {fonts.map((f) => <option key={f.family} value={f.family}>{f.family}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-3 rounded-lg border bg-white p-3">
      <h2 className="font-semibold">Fonts</h2>

      <div className="grid grid-cols-2 gap-2">
        {select("Headings", headingFont, "headingFont")}
        {select("Body text", bodyFont, "bodyFont")}
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Font library</p>
        {fonts.length === 0 && <p className="text-sm text-slate-500">No fonts added yet.</p>}
        {fonts.map((f) => (
          <div key={f.family} className="flex items-center justify-between py-1 text-sm">
            <span>
              {f.family} <span className="text-xs text-slate-400">({f.source === "google" ? "Google" : "uploaded"})</span>
            </span>
            <button onClick={() => remove(f.family)} className="text-red-600">Remove</button>
          </div>
        ))}
      </div>

      <div className="space-y-1 border-t pt-3">
        <p className="text-sm font-medium">Add a Google Font</p>
        <div className="flex gap-2">
          <input list="popular-fonts" className={input} placeholder="Font name, e.g. Poppins" value={gName}
            onChange={(e) => setGName(e.target.value)} />
          <datalist id="popular-fonts">{POPULAR.map((p) => <option key={p} value={p} />)}</datalist>
          <input className="w-28 rounded border px-2 py-1.5 text-sm" value={gWeights}
            onChange={(e) => setGWeights(e.target.value)} aria-label="Weights" />
          <button onClick={addGoogle} className="shrink-0 rounded bg-slate-900 px-3 text-sm text-white">Add</button>
        </div>
        <p className="text-xs text-slate-500">
          Type the exact name from fonts.google.com. Weights like 400;700. If a font has only one style
          (e.g. Bebas Neue), set weights to 400.
        </p>
      </div>

      <div className="space-y-1 border-t pt-3">
        <p className="text-sm font-medium">Upload your own font</p>
        <input className={input} placeholder="Name for this font" value={uName} onChange={(e) => setUName(e.target.value)} />
        <input type="file" accept=".woff2,.woff,.ttf,.otf" className="text-sm" onChange={(e) => upload(e.target.files?.[0])} />
        <p className="text-xs text-slate-500">Only upload fonts you have the license to use on a website.</p>
      </div>

      {status && <p className="text-sm text-slate-600">{status}</p>}
    </div>
  );
}
