"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { parseLinks, safeHref, type ArticleItem, type Profile, type SectionImage, type WebMapLinkItem } from "@/lib/siteSettings";

const isUrl = (u?: string) => !!u && /^https?:\/\//.test(u);
const encodeUrl = (u: string) =>
  u.replace(/[\s"'()\\]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
const split = (s?: string) => (s ?? "").split(",").map((t) => t.trim()).filter(Boolean);

function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-slate-900">{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function Entry({ initial, title, sub, meta, desc }: { initial: string; title: string; sub?: string; meta?: string; desc?: string }) {
  return (
    <div className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-semibold text-slate-500">
        {initial.charAt(0).toUpperCase() || "•"}
      </div>
      <div className="min-w-0">
        <p className="font-semibold leading-snug text-slate-900">{title}</p>
        {sub && <p className="text-sm text-slate-700">{sub}</p>}
        {meta && <p className="text-xs text-slate-500">{meta}</p>}
        {desc && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{desc}</p>}
      </div>
    </div>
  );
}

function CartoLightbox({
  items,
  index,
  onClose,
  onNav,
}: {
  items: SectionImage[];
  index: number;
  onClose: () => void;
  onNav: (nextIdx: number) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });

  const item = items[index];

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNav((index + 1) % items.length);
      if (e.key === "ArrowLeft") onNav((index - 1 + items.length) % items.length);
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
      if (e.key === "-") setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, items.length, onClose, onNav]);

  if (!item) return null;

  const zoomIn = () => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(2)));
  const zoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, +(z - 0.5).toFixed(2));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="fixed inset-0 z-[10050] flex flex-col bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top macOS Preview-style toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-neutral-900/90 px-4 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            aria-label="Close lightbox"
            className="h-3.5 w-3.5 rounded-full bg-[#ff5f57] hover:brightness-110"
          />
          <span className="truncate text-sm font-medium">
            {item.title || item.alt || `Map ${index + 1}`}
          </span>
          <span className="text-xs text-white/50">
            {index + 1} / {items.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= 1}
            className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20 disabled:opacity-40"
            title="Zoom out (-)"
          >
            &minus;
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="min-w-[54px] rounded-md bg-white/10 px-2 py-1 text-center text-xs font-mono hover:bg-white/20"
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={zoomIn}
            disabled={zoom >= 4}
            className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium hover:bg-white/20 disabled:opacity-40"
            title="Zoom in (+)"
          >
            +
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 rounded-md bg-white/10 px-2.5 py-1 text-xs hover:bg-white/20"
          >
            Open raw
          </a>
        </div>
      </div>

      {/* Interactive zoom & pan canvas */}
      <div
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 ${
          zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onWheel={(e) => {
          e.preventDefault();
          if (e.deltaY < 0) zoomIn();
          else zoomOut();
        }}
        onDoubleClick={() => {
          if (zoom > 1) resetZoom();
          else setZoom(2.2);
        }}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          setDragging(true);
          setStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - start.x, y: e.clientY - start.y });
        }}
        onPointerUp={() => setDragging(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.url}
          alt={item.alt ?? item.title ?? ""}
          draggable={false}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: dragging ? "none" : "transform 160ms ease-out",
          }}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl select-none"
        />

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNav((index - 1 + items.length) % items.length);
              }}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3.5 py-2 text-lg text-white backdrop-blur hover:bg-black/80"
            >
              &lsaquo;
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNav((index + 1) % items.length);
              }}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 px-3.5 py-2 text-lg text-white backdrop-blur hover:bg-black/80"
            >
              &rsaquo;
            </button>
          </>
        )}
      </div>

      {/* Bottom description panel */}
      <div className="shrink-0 border-t border-white/10 bg-neutral-900/95 px-5 py-3.5 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            {item.title && <h4 className="text-sm font-semibold">{item.title}</h4>}
            {item.category && (
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">{item.category}</span>
            )}
            {item.year && <span className="text-xs text-white/60">{item.year}</span>}
            {item.tools && <span className="text-xs text-white/60">&middot; {item.tools}</span>}
          </div>
          {(item.caption || item.alt) && (
            <p className="mt-1 text-sm leading-relaxed text-white/85">{item.caption || item.alt}</p>
          )}
          <p className="mt-1 text-[11px] text-white/45">
            Scroll wheel or double-click to zoom &middot; Drag to pan when zoomed &middot; Arrow keys to switch maps
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ProfileView({ profile: p, show }: { profile: Profile; show?: string[] }) {
  const on = (k: string) => !show || show.length === 0 || show.includes(k);
  const skills = split(p.skills);
  const languages = split(p.languages);
  const links = parseLinks(p.links);
  const contactHref = safeHref(p.contactHref);
  const initials = p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [albumCat, setAlbumCat] = useState<string>("All");
  const [openArticle, setOpenArticle] = useState<ArticleItem | null>(null);
  const [activeWebMap, setActiveWebMap] = useState<WebMapLinkItem | null>(null);

  const cover: CSSProperties = isUrl(p.coverUrl)
    ? { backgroundImage: `url("${encodeUrl(p.coverUrl!)}")`, backgroundSize: "cover", backgroundPosition: "center" }
    : { backgroundImage: `linear-gradient(135deg, ${p.coverColor || "#0a66c2"}, ${p.coverColor2 || "#004182"})` };

  const experience = p.experience.filter((e) => e.title.trim() || e.org.trim());
  const education = p.education.filter((e) => e.school.trim());
  const certs = p.certifications.filter((c) => c.name.trim());
  const gallery = p.gallery.filter((g) => isUrl(g.url));
  const articles = (p.articles ?? []).filter((a) => a.title.trim() || a.body.trim());
  const webmaps = (p.webmaps ?? []).filter((w) => isUrl(w.url));

  const albumCategories = Array.from(new Set(gallery.map((g) => g.category?.trim()).filter(Boolean))) as string[];
  const filteredGallery =
    albumCat === "All" ? gallery : gallery.filter((g) => (g.category?.trim() || "") === albumCat);

  return (
    <div className="space-y-3 text-left text-slate-900">
      {on("top") && (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
          <div className="h-28 sm:h-40" style={cover} />
          <div className="px-5 pb-5">
            <div className="-mt-12 sm:-mt-16">
              {isUrl(p.photoUrl) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.photoUrl}
                  alt={p.name}
                  className="h-24 w-24 rounded-full border-4 border-white bg-slate-200 object-cover sm:h-32 sm:w-32"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-slate-300 text-3xl font-bold text-white sm:h-32 sm:w-32">
                  {initials}
                </div>
              )}
            </div>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">{p.name}</h2>
            {p.headline && <p className="text-slate-700">{p.headline}</p>}
            {p.location && <p className="mt-1 text-sm text-slate-500">{p.location}</p>}

            {((p.contactLabel && contactHref) || links.length > 0) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {p.contactLabel && contactHref && (
                  <a href={contactHref} className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700">
                    {p.contactLabel}
                  </a>
                )}
                {links.map((l) => (
                  <a
                    key={l.label + l.href}
                    href={l.href}
                    className="rounded-full border border-blue-600 px-4 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
                    {...(/^https?:/i.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {on("about") && p.about?.trim() && (
        <Card title="About">
          <div className="md text-sm leading-relaxed text-slate-700">
            <ReactMarkdown>{p.about}</ReactMarkdown>
          </div>
        </Card>
      )}

      {on("experience") && experience.length > 0 && (
        <Card title="Experience">
          <div className="divide-y divide-slate-100">
            {experience.map((e, i) => (
              <Entry
                key={i}
                initial={e.org || e.title}
                title={e.title}
                sub={[e.org, e.location].filter(Boolean).join(" · ")}
                meta={e.period}
                desc={e.description}
              />
            ))}
          </div>
        </Card>
      )}

      {on("education") && education.length > 0 && (
        <Card title="Education">
          <div className="divide-y divide-slate-100">
            {education.map((e, i) => (
              <Entry key={i} initial={e.school} title={e.school} sub={e.degree} meta={e.period} desc={e.description} />
            ))}
          </div>
        </Card>
      )}

      {on("skills") && skills.length > 0 && (
        <Card title="Skills">
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <span key={s} className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-sm text-slate-700">
                {s}
              </span>
            ))}
          </div>
        </Card>
      )}

      {on("certifications") && certs.length > 0 && (
        <Card title="Achievements & Certifications">
          <div className="divide-y divide-slate-100">
            {certs.map((c, i) => (
              <Entry key={i} initial={c.issuer || c.name} title={c.name} sub={c.issuer} meta={c.year} />
            ))}
          </div>
        </Card>
      )}

      {on("languages") && languages.length > 0 && (
        <Card title="Languages">
          <ul className="space-y-1 text-sm text-slate-700">
            {languages.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </Card>
      )}

      {on("webmaps") && (
        <div className="space-y-3">
          {activeWebMap ? (
            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveWebMap(null)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    &larr; All WebMaps
                  </button>
                  <span className="truncate text-sm font-semibold text-slate-900">{activeWebMap.title}</span>
                  {activeWebMap.platform && (
                    <span className="hidden rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-medium text-cyan-700 sm:inline">
                      {activeWebMap.platform}
                    </span>
                  )}
                </div>
                <a
                  href={activeWebMap.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-700"
                >
                  Open in new page &nearr;
                </a>
              </div>
              <div className="h-[62vh] min-h-[420px] w-full bg-slate-100">
                <iframe
                  src={activeWebMap.url}
                  title={activeWebMap.title}
                  className="h-full w-full border-0"
                  allow="geolocation; fullscreen"
                />
              </div>
              {activeWebMap.summary && (
                <div className="border-t bg-white px-4 py-3 text-xs text-slate-600">{activeWebMap.summary}</div>
              )}
            </div>
          ) : webmaps.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {webmaps.map((wm) => (
                <div
                  key={wm.id}
                  className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/80 transition hover:shadow-md"
                >
                  {isUrl(wm.thumbnailUrl) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={wm.thumbnailUrl} alt={wm.title} className="h-36 w-full object-cover" />
                  ) : (
                    <div className="flex h-28 items-center justify-center bg-gradient-to-br from-cyan-600 to-blue-700 text-white">
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                        {wm.platform || "Interactive WebMap"}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-full bg-cyan-50 px-2 py-0.5 font-medium text-cyan-700">
                          {wm.platform || "WebMap"}
                        </span>
                        {wm.category && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{wm.category}</span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-semibold text-slate-900">{wm.title}</h3>
                      {wm.summary && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{wm.summary}</p>}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      {wm.displayMode === "embed" && (
                        <button
                          type="button"
                          onClick={() => setActiveWebMap(wm)}
                          className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-700"
                        >
                          Run here
                        </button>
                      )}
                      <a
                        href={wm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Open in new page &nearr;
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card title="Interactive WebMaps (GEE / ArcGIS Online)">
              <p className="text-sm text-slate-500">
                No webmap links yet. Add one via <strong>Admin &rarr; + New webmap</strong>.
              </p>
            </Card>
          )}
        </div>
      )}

      {on("articles") && (
        <div className="space-y-3">
          {openArticle ? (
            <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
              <button
                type="button"
                onClick={() => setOpenArticle(null)}
                className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                &larr; All articles
              </button>
              {isUrl(openArticle.coverUrl) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={openArticle.coverUrl}
                  alt={openArticle.title}
                  className="mb-5 max-h-72 w-full rounded-xl object-cover"
                />
              )}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {openArticle.category && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                    {openArticle.category}
                  </span>
                )}
                {openArticle.date && <span>{openArticle.date}</span>}
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{openArticle.title}</h2>
              {openArticle.subtitle && <p className="mt-1 text-base text-slate-600">{openArticle.subtitle}</p>}
              {split(openArticle.tags).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {split(openArticle.tags).map((t) => (
                    <span key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="md mt-5 text-sm leading-relaxed text-slate-800">
                <ReactMarkdown>{openArticle.body}</ReactMarkdown>
              </div>
            </div>
          ) : articles.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {articles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setOpenArticle(art)}
                  className="group flex flex-col overflow-hidden rounded-xl bg-white text-left shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  {isUrl(art.coverUrl) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={art.coverUrl} alt={art.title} className="h-36 w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {art.category && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                          {art.category}
                        </span>
                      )}
                      {art.date && <span>{art.date}</span>}
                    </div>
                    <h3 className="mt-1.5 font-semibold text-slate-900 group-hover:text-blue-600">{art.title}</h3>
                    {art.subtitle && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{art.subtitle}</p>}
                    <span className="mt-3 text-xs font-medium text-blue-600">Read note &rarr;</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <Card title="Articles & Field Notes">
              <p className="text-sm text-slate-500">No articles yet. Add them in Admin &rarr; Landing page &rarr; Biodata &rarr; Articles.</p>
            </Card>
          )}
        </div>
      )}

      {on("gallery") && (
        <Card
          title="Carto Albums"
          right={<span className="text-xs text-slate-400">Click any map to zoom &amp; inspect</span>}
        >
          {albumCategories.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {["All", ...albumCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAlbumCat(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    albumCat === cat
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filteredGallery.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredGallery.map((g, idx) => (
                <figure
                  key={g.url + idx}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50/70 transition hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left focus:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={g.url}
                      alt={g.alt ?? g.title ?? ""}
                      loading="lazy"
                      className="h-full w-full object-contain p-1.5 transition duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                      Zoom map
                    </span>
                  </button>
                  <figcaption className="flex flex-1 flex-col justify-between border-t border-slate-200/70 bg-white p-3">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {g.title || g.alt || `Map plate ${idx + 1}`}
                        </p>
                        {g.category && (
                          <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[11px] font-medium text-pink-700">
                            {g.category}
                          </span>
                        )}
                      </div>
                      {g.caption && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{g.caption}</p>
                      )}
                    </div>
                    {(g.year || g.tools) && (
                      <p className="mt-2 text-[11px] text-slate-400">
                        {[g.year, g.tools].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No cartography plates yet. Upload PNG/JPG maps in Admin.</p>
          )}
        </Card>
      )}

      {lightboxIdx !== null && (
        <CartoLightbox
          items={filteredGallery}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onNav={(next) => setLightboxIdx(next)}
        />
      )}
    </div>
  );
}
