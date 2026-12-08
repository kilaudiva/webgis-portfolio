"use client";

import { useState } from "react";
import { uploadPublic } from "@/lib/upload";
import ProfileEditor from "./ProfileFields";
import type { FontEntry, Section, SectionImage, SectionPdf } from "@/lib/siteSettings";

const input = "w-full rounded border px-2 py-1.5 text-sm";

function ColorField({ label, value, onChange }: { label: string; value?: string; onChange: (v?: string) => void }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <input type="color" value={value ?? "#ffffff"} onChange={(e) => onChange(e.target.value)} />
      <span className="flex-1">
        {label}
        {!value && <span className="text-slate-400"> (none)</span>}
      </span>
      {value && (
        <button className="text-xs text-slate-500 underline" onClick={() => onChange(undefined)}>
          clear
        </button>
      )}
    </div>
  );
}

function GenericSectionFields({
  section: s,
  fonts,
  onChange,
}: {
  section: Section;
  fonts: FontEntry[];
  onChange: (p: Partial<Section>) => void;
}) {
  const [status, setStatus] = useState("");
  const [imgStatus, setImgStatus] = useState("");
  const [pdfStatus, setPdfStatus] = useState("");
  const imgs: SectionImage[] = s.images ?? [];
  const pdfs: SectionPdf[] = s.pdfs ?? [];
  const setPdfs = (next: SectionPdf[]) => onChange({ pdfs: next });
  const setPdf = (i: number, p: Partial<SectionPdf>) =>
    setPdfs(pdfs.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const setImgs = (images: SectionImage[]) => onChange({ images });
  const setImg = (i: number, p: Partial<SectionImage>) =>
    setImgs(imgs.map((x, j) => (j === i ? { ...x, ...p } : x)));

  async function uploadPhotos(files: FileList | null) {
    if (!files || !files.length) return;
    const added: SectionImage[] = [];
    for (const file of Array.from(files)) {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
        setImgStatus(`${file.name}: use PNG, JPG, WEBP or GIF.`);
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setImgStatus(`${file.name} is over 8 MB. Compress it first (e.g. squoosh.app) so the page stays fast.`);
        continue;
      }
      setImgStatus(`Uploading ${file.name}...`);
      try {
        added.push({ url: await uploadPublic(file, "site"), alt: file.name.replace(/\.[^.]+$/, "") });
      } catch (e: any) {
        setImgStatus(`Upload failed: ${e.message ?? e}`);
      }
    }
    if (added.length) {
      onChange({ images: [...imgs, ...added] });
      setImgStatus("");
    }
  }

  function moveImg(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    const a = [...imgs];
    [a[i], a[j]] = [a[j], a[i]];
    setImgs(a);
  }

  async function uploadPdfs(files: FileList | null) {
    if (!files || !files.length) return;
    const added: SectionPdf[] = [];
    for (const file of Array.from(files)) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        setPdfStatus(`${file.name}: please choose a PDF (.pdf) file.`);
        continue;
      }
      if (file.size > 25 * 1024 * 1024) {
        setPdfStatus(`${file.name} is over 25 MB. Compress the PDF first.`);
        continue;
      }
      setPdfStatus(`Uploading ${file.name}...`);
      try {
        const url = await uploadPublic(file, "docs");
        added.push({
          id: `pdf-${Math.random().toString(36).slice(2, 7)}`,
          url,
          title: file.name.replace(/\.pdf$/i, ""),
          description: "",
          height: 640,
          showEmbed: true,
        });
      } catch (e: any) {
        setPdfStatus(`Upload failed: ${e.message ?? e}`);
      }
    }
    if (added.length) {
      onChange({ pdfs: [...pdfs, ...added] });
      setPdfStatus("");
    }
  }

  function movePdf(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= pdfs.length) return;
    const a = [...pdfs];
    [a[i], a[j]] = [a[j], a[i]];
    setPdfs(a);
  }

  async function uploadImage(file?: File) {
    if (!file) return;
    setStatus("Uploading...");
    try {
      onChange({ bgImage: await uploadPublic(file, "site") });
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
  }

  const fontSelect = (label: string, value: string | undefined, key: "titleFont" | "bodyFont") => (
    <label className="block text-sm">
      {label}
      <select className={input} value={value ?? ""} onChange={(e) => onChange({ [key]: e.target.value || undefined })}>
        <option value="">Site default</option>
        {fonts.map((f) => <option key={f.family} value={f.family}>{f.family}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg border bg-white p-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold capitalize">{s.type} section</span>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={s.visible} onChange={(e) => onChange({ visible: e.target.checked })} />
            Visible
          </label>
        </div>
        <input className={input} placeholder="Small text above the title (optional)" value={s.eyebrow ?? ""}
          onChange={(e) => onChange({ eyebrow: e.target.value })} />
        <input className={input} placeholder="Title" value={s.title} onChange={(e) => onChange({ title: e.target.value })} />
        <textarea className={input} rows={7} placeholder="Text (Markdown: **bold**, *italic*, [link](https://...), - lists)"
          value={s.body} onChange={(e) => onChange({ body: e.target.value })} />
        <input className={input} placeholder="Tags, comma separated (optional)" value={s.tags ?? ""}
          onChange={(e) => onChange({ tags: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input className={input} placeholder="Button text" value={s.buttonLabel ?? ""}
            onChange={(e) => onChange({ buttonLabel: e.target.value })} />
          <input className={input} placeholder="Button link (#about, https://...)" value={s.buttonHref ?? ""}
            onChange={(e) => onChange({ buttonHref: e.target.value })} />
        </div>
        <textarea className={input} rows={3} placeholder={"Links, one per line:\nGitHub | https://github.com/you"}
          value={s.links ?? ""} onChange={(e) => onChange({ links: e.target.value })} />
        <input className={input} placeholder="Name in the top menu (empty = not in menu)" value={s.navLabel ?? ""}
          onChange={(e) => onChange({ navLabel: e.target.value })} />
        <p className="text-xs text-slate-500">Link to this section from anywhere with <code>#{s.id}</code></p>
      </div>

      <div className="space-y-3 rounded-lg border bg-white p-3">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-sm">PDF Documents (Resume / CV, Reports, Maps)</p>
          <span className="text-xs text-slate-400">Max 25 MB per PDF</span>
        </div>
        <input
          type="file"
          multiple
          accept=".pdf,application/pdf"
          className="text-sm"
          onChange={(e) => {
            uploadPdfs(e.target.files);
            e.target.value = "";
          }}
        />
        {pdfStatus && <p className="text-xs font-medium text-blue-600">{pdfStatus}</p>}

        {pdfs.map((doc, i) => (
          <div key={doc.id || doc.url} className="space-y-2 rounded border bg-slate-50/50 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">PDF #{i + 1}</span>
              <a
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate text-xs text-blue-600 underline"
              >
                Preview file &nearr;
              </a>
            </div>
            <input
              className={input}
              placeholder="Document title (e.g. Curriculum Vitae — Kilau Diva Piani)"
              value={doc.title}
              onChange={(e) => setPdf(i, { title: e.target.value })}
            />
            <input
              className={input}
              placeholder="Short description / subtitle (optional)"
              value={doc.description ?? ""}
              onChange={(e) => setPdf(i, { description: e.target.value })}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={doc.showEmbed !== false}
                  onChange={(e) => setPdf(i, { showEmbed: e.target.checked })}
                />
                Show inline PDF reader
              </label>
              {doc.showEmbed !== false && (
                <label className="flex items-center gap-1.5">
                  Reader height (px):
                  <input
                    type="number"
                    min={320}
                    max={1100}
                    step={40}
                    className="w-20 rounded border px-1.5 py-0.5"
                    value={doc.height ?? 640}
                    onChange={(e) => setPdf(i, { height: +e.target.value || 640 })}
                  />
                </label>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <button type="button" onClick={() => movePdf(i, -1)} className="underline">Up</button>
              <button type="button" onClick={() => movePdf(i, 1)} className="underline">Down</button>
              <button
                type="button"
                className="underline"
                onClick={() => onChange({ body: `${s.body}\n\n[${doc.title || "Download PDF"}](${doc.url})\n` })}
              >
                Insert link in text
              </button>
              <button
                type="button"
                onClick={() => setPdfs(pdfs.filter((_, j) => j !== i))}
                className="text-red-600 underline"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-lg border bg-white p-3">
        <p className="font-semibold text-sm">Photos</p>
        <input type="file" multiple accept=".png,.jpg,.jpeg,.webp,.gif,image/*" className="text-sm"
          onChange={(e) => { uploadPhotos(e.target.files); e.target.value = ""; }} />
        {imgStatus && <p className="text-xs text-slate-600">{imgStatus}</p>}

        {imgs.map((im, i) => (
          <div key={im.url} className="flex gap-2 rounded border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt="" className="h-16 w-16 shrink-0 rounded bg-slate-100 object-contain" />
            <div className="min-w-0 flex-1 space-y-1">
              <input className={input} placeholder="Alt text (describe the photo)" value={im.alt ?? ""}
                onChange={(e) => setImg(i, { alt: e.target.value })} />
              <input className={input} placeholder="Caption (optional)" value={im.caption ?? ""}
                onChange={(e) => setImg(i, { caption: e.target.value })} />
              <div className="flex flex-wrap gap-3 text-xs">
                <button onClick={() => moveImg(i, -1)} className="underline">Up</button>
                <button onClick={() => moveImg(i, 1)} className="underline">Down</button>
                <button className="underline"
                  onClick={() => onChange({ body: `${s.body}\n\n![${im.alt ?? ""}](${im.url})\n` })}>
                  Insert in text
                </button>
                <button onClick={() => setImgs(imgs.filter((_, j) => j !== i))} className="text-red-600 underline">
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}

        {imgs.length > 0 && (
          <div className="grid grid-cols-2 gap-2 text-sm">
            <label>Position
              <select className={input} value={s.imagePosition ?? "below"}
                onChange={(e) => onChange({ imagePosition: e.target.value as Section["imagePosition"] })}>
                <option value="below">Below the text</option>
                <option value="above">Above the text</option>
                <option value="left">Left of the text</option>
                <option value="right">Right of the text</option>
              </select>
            </label>
            <label>Size
              <select className={input} value={s.imageSize ?? "md"}
                onChange={(e) => onChange({ imageSize: e.target.value as Section["imageSize"] })}>
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
                <option value="full">Full width</option>
              </select>
            </label>
          </div>
        )}
        <p className="text-xs text-slate-500">
          PNG keeps transparent backgrounds. "Insert in text" places the photo inside your Markdown text instead,
          so you can put it between paragraphs.
        </p>
      </div>

      <div className="space-y-3 rounded-lg border bg-white p-3">
        <p className="font-semibold text-sm">Design</p>
        <ColorField label="Background" value={s.bgColor} onChange={(v) => onChange({ bgColor: v })} />
        <ColorField label="Gradient to (optional)" value={s.bgColor2} onChange={(v) => onChange({ bgColor2: v })} />
        <ColorField label="Text color" value={s.textColor} onChange={(v) => onChange({ textColor: v })} />

        <div className="space-y-1 text-sm">
          <p>Background image</p>
          <input type="file" accept="image/*" className="text-sm" onChange={(e) => uploadImage(e.target.files?.[0])} />
          {s.bgImage && (
            <>
              <label className="block">
                Dark overlay: {(s.overlay ?? 0.4).toFixed(2)}
                <input type="range" min={0} max={0.85} step={0.05} className="w-full" value={s.overlay ?? 0.4}
                  onChange={(e) => onChange({ overlay: +e.target.value })} />
              </label>
              <button className="text-xs text-red-600 underline" onClick={() => onChange({ bgImage: undefined })}>
                Remove image
              </button>
            </>
          )}
          {status && <p className="text-xs text-slate-600">{status}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <label>Alignment
            <select className={input} value={s.align} onChange={(e) => onChange({ align: e.target.value as Section["align"] })}>
              <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
            </select>
          </label>
          <label>Spacing
            <select className={input} value={s.padding} onChange={(e) => onChange({ padding: e.target.value as Section["padding"] })}>
              <option value="compact">Compact</option><option value="normal">Normal</option><option value="spacious">Spacious</option>
            </select>
          </label>
          <label>Title size
            <select className={input} value={s.titleSize} onChange={(e) => onChange({ titleSize: e.target.value as Section["titleSize"] })}>
              <option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option><option value="xl">Extra large</option>
            </select>
          </label>
          <label>Text size
            <select className={input} value={s.textSize} onChange={(e) => onChange({ textSize: e.target.value as Section["textSize"] })}>
              <option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option>
            </select>
          </label>
          {fontSelect("Title font", s.titleFont, "titleFont")}
          {fontSelect("Text font", s.bodyFont, "bodyFont")}
        </div>
      </div>
    </div>
  );
}

type FieldsProps = Parameters<typeof GenericSectionFields>[0] & { allSections?: Section[] };

export default function SectionFields(props: FieldsProps) {
  const { allSections, ...rest } = props;
  return rest.section.type === "profile" ? (
    <ProfileEditor {...rest} allSections={allSections} />
  ) : (
    <GenericSectionFields {...rest} />
  );
}
