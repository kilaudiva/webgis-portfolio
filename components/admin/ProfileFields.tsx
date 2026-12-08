"use client";

import { useState, type ReactNode } from "react";
import { uploadPublic } from "@/lib/upload";
import { newProfile, type ArticleItem, type FontEntry, type Profile, type Section } from "@/lib/siteSettings";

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
  const setP = (patch: Partial<Profile>) => onChange({ profile: { ...p, ...patch } });
  const [status, setStatus] = useState("");

  // Quick "+ New Cartography" form state (just like New Project!)
  const [showNewCarto, setShowNewCarto] = useState(false);
  const [cartoTitle, setCartoTitle] = useState("");
  const [cartoCategory, setCartoCategory] = useState("");
  const [cartoYear, setCartoYear] = useState(String(new Date().getFullYear()));
  const [cartoTools, setCartoTools] = useState("QGIS");
  const [cartoDesc, setCartoDesc] = useState("");
  const [cartoFile, setCartoFile] = useState<File | null>(null);
  const [cartoBusy, setCartoBusy] = useState(false);

  // Quick "+ New Article" form state (just like New Project!)
  const [showNewArticle, setShowNewArticle] = useState(false);
  const [artTitle, setArtTitle] = useState("");
  const [artSub, setArtSub] = useState("");
  const [artCat, setArtCat] = useState("Spatial Analysis");
  const [artDate, setArtDate] = useState(new Date().toISOString().slice(0, 10));
  const [artTags, setArtTags] = useState("");
  const [artBody, setArtBody] = useState("");
  const [artCoverFile, setArtCoverFile] = useState<File | null>(null);
  const [artBusy, setArtBusy] = useState(false);

  async function uploadOne(file: File | undefined, key: "photoUrl" | "coverUrl") {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return setStatus("Use a PNG, JPG, WEBP or GIF image.");
    if (file.size > 8 * 1024 * 1024) return setStatus("That image is over 8 MB. Compress it first (squoosh.app).");
    setStatus("Uploading...");
    try {
      setP({ [key]: await uploadPublic(file, "site") } as Partial<Profile>);
      setStatus("");
    } catch (e: any) {
      setStatus(`Upload failed: ${e.message ?? e}`);
    }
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
      setStatus("Added to Carto Albums! Click Save landing page at bottom to publish.");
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
      setStatus("Added to My Articles! Click Save landing page at bottom to publish.");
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

  const articles = p.articles ?? [];

  return (
    <div className="space-y-4">
      <Panel title="Profile photo and cover">
        <div className="flex items-center gap-3">
          {p.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-200 text-xs text-slate-500">
              No photo
            </div>
          )}
          <div className="text-sm">
            <p>Profile photo (a square photo works best)</p>
            <input type="file" accept="image/*" className="text-sm" onChange={(e) => uploadOne(e.target.files?.[0], "photoUrl")} />
            {p.photoUrl && (
              <button type="button" className="block text-xs text-red-600 underline" onClick={() => setP({ photoUrl: undefined })}>
                Remove photo
              </button>
            )}
          </div>
        </div>
        <div className="text-sm">
          <p>Cover banner (a wide image, optional)</p>
          <input type="file" accept="image/*" className="text-sm" onChange={(e) => uploadOne(e.target.files?.[0], "coverUrl")} />
          {p.coverUrl && (
            <button type="button" className="block text-xs text-red-600 underline" onClick={() => setP({ coverUrl: undefined })}>
              Remove cover image
            </button>
          )}
        </div>
        <ColorField label="Cover color (when no image)" value={p.coverColor} onChange={(v) => setP({ coverColor: v })} />
        <ColorField label="Cover gradient to" value={p.coverColor2} onChange={(v) => setP({ coverColor2: v })} />
        {status && <p className="text-xs font-medium text-blue-600">{status}</p>}
      </Panel>

      <Panel title="Basics">
        <input className={input} placeholder="Full name" value={p.name} onChange={(e) => setP({ name: e.target.value })} />
        <input
          className={input}
          placeholder="Headline (e.g. GIS Analyst | Remote Sensing | WebGIS)"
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

      {/* Carto Albums — "+ Add Cartography" workflow just like New Project */}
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
              placeholder="Map Title (e.g. Bathymetry & KKPRL Zoning — Banten Bay)"
              value={cartoTitle}
              onChange={(e) => setCartoTitle(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                className={input}
                placeholder="Category (e.g. Marine Spatial)"
                value={cartoCategory}
                onChange={(e) => setCartoCategory(e.target.value)}
              />
              <input
                className={input}
                placeholder="Tools (e.g. QGIS, GEE)"
                value={cartoTools}
                onChange={(e) => setCartoTools(e.target.value)}
              />
              <input
                className={input}
                placeholder="Year (e.g. 2026)"
                value={cartoYear}
                onChange={(e) => setCartoYear(e.target.value)}
              />
            </div>
            <textarea
              className={input}
              rows={3}
              placeholder="Description shown below the map and inside the zoom lightbox..."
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

      {/* My Articles — "+ New Article" workflow just like New Project */}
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
            <input
              required
              className={input}
              placeholder="Article Title"
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
            />
            <input
              className={input}
              placeholder="Subtitle / short summary (optional)"
              value={artSub}
              onChange={(e) => setArtSub(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                className={input}
                placeholder="Category"
                value={artCat}
                onChange={(e) => setArtCat(e.target.value)}
              />
              <input
                className={input}
                placeholder="Date (YYYY-MM-DD)"
                value={artDate}
                onChange={(e) => setArtDate(e.target.value)}
              />
              <input
                className={input}
                placeholder="Tags (comma separated)"
                value={artTags}
                onChange={(e) => setArtTags(e.target.value)}
              />
            </div>
            <div className="text-xs">
              <label className="block font-medium text-slate-700">Cover Image (optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setArtCoverFile(e.target.files?.[0] ?? null)}
                className="mt-1 text-xs"
              />
            </div>
            <textarea
              required
              className={input}
              rows={6}
              placeholder="Write your article in Markdown (headings, bold, lists, image links)..."
              value={artBody}
              onChange={(e) => setArtBody(e.target.value)}
            />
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

      <ListEditor
        title="Experience"
        items={p.experience}
        onChange={(experience) => setP({ experience })}
        blank={() => ({ title: "", org: "", period: "", location: "", description: "" })}
        addLabel="Add experience"
      >
        {(e, set) => (
          <>
            <input className={input} placeholder="Job title" value={e.title} onChange={(ev) => set({ title: ev.target.value })} />
            <input className={input} placeholder="Company / organization" value={e.org} onChange={(ev) => set({ org: ev.target.value })} />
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

      <ListEditor
        title="Education"
        items={p.education}
        onChange={(education) => setP({ education })}
        blank={() => ({ school: "", degree: "", period: "", description: "" })}
        addLabel="Add education"
      >
        {(e, set) => (
          <>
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

      <Panel title="Skills and languages">
        <input className={input} placeholder="Skills, comma separated" value={p.skills ?? ""} onChange={(e) => setP({ skills: e.target.value })} />
        <input
          className={input}
          placeholder="Languages, comma separated (Indonesian (native), English)"
          value={p.languages ?? ""}
          onChange={(e) => setP({ languages: e.target.value })}
        />
      </Panel>

      <ListEditor
        title="Achievements and certifications"
        items={p.certifications}
        onChange={(certifications) => setP({ certifications })}
        blank={() => ({ name: "", issuer: "", year: "" })}
        addLabel="Add achievement / certification"
      >
        {(c, set) => (
          <>
            <input className={input} placeholder="Certificate or achievement name" value={c.name} onChange={(ev) => set({ name: ev.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className={input} placeholder="Issuer / event" value={c.issuer ?? ""} onChange={(ev) => set({ issuer: ev.target.value })} />
              <input className={input} placeholder="Year" value={c.year ?? ""} onChange={(ev) => set({ year: ev.target.value })} />
            </div>
          </>
        )}
      </ListEditor>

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
  ["top", "Photo, name and headline"],
  ["about", "About"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["skills", "Skills"],
  ["certifications", "Achievements & Certifications"],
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
        <p className="text-sm">Cards to show inside this window</p>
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
