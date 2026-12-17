import type { CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import Gallery from "./Gallery";
import ProfileView from "./ProfileView";
import type { Project } from "@/lib/types";
import { fontStack, newProfile, parseLinks, safeHref, type Section, type SectionImage, type SectionPdf, buttonVars } from "@/lib/siteSettings";

const TITLE = {
  sm: "text-xl sm:text-2xl",
  md: "text-2xl sm:text-3xl",
  lg: "text-3xl sm:text-4xl",
  xl: "text-3xl sm:text-5xl",
};
const TEXT = { sm: "text-sm", md: "text-base", lg: "text-lg" };
const PAD = { compact: "py-6", normal: "py-10", spacious: "py-16 sm:py-24" };
const ALIGN = { left: "text-left", center: "text-center", right: "text-right" };
const JUSTIFY = { left: "justify-start", center: "justify-center", right: "justify-end" };
const BLOCK = { left: "", center: "mx-auto", right: "ml-auto" };
const IMG_MAX = { sm: "max-w-[14rem]", md: "max-w-md", lg: "max-w-2xl", full: "" };

const encodeUrl = (u: string) =>
  u.replace(/[\s"'()\\]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));

function bgStyle(s: Section): CSSProperties {
  let image: string | undefined;
  if (s.bgImage && /^https?:\/\//.test(s.bgImage)) {
    const o = Math.min(0.85, Math.max(0, s.overlay ?? 0.4));
    image = `linear-gradient(rgba(0,0,0,${o}),rgba(0,0,0,${o})),url("${encodeUrl(s.bgImage)}")`;
  } else if (s.bgColor && s.bgColor2) {
    image = `linear-gradient(135deg, ${s.bgColor}, ${s.bgColor2})`;
  }
  return {
    backgroundColor: s.bgColor,
    backgroundImage: image,
    backgroundSize: "cover",
    backgroundPosition: "center",
    color: s.textColor,
  };
}

function Photos({ s, imgs, side }: { s: Section; imgs: SectionImage[]; side: boolean }) {
  const size = s.imageSize ?? "md";
  const cols =
    size === "full" || imgs.length === 1
      ? "grid-cols-1"
      : side
      ? "grid-cols-1 sm:grid-cols-2"
      : imgs.length === 2
      ? "sm:grid-cols-2"
      : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid gap-4 ${cols}`}>
      {imgs.map((im) => (
        <figure key={im.url} className={`w-full ${IMG_MAX[size]} ${BLOCK[s.align]}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={im.url} alt={im.alt ?? ""} loading="lazy" className="h-auto w-full rounded-xl" />
          {im.caption && <figcaption className="mt-1.5 text-sm opacity-70">{im.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

export default function SectionView(props: Parameters<typeof SectionBody>[0]) {
  return (
    <div className={`contents ${props.albumStyle && (props.section.type === "projects" || props.section.type === "pdf") ? "album-theme" : ""}`} style={buttonVars(props.section.buttonColors)}>
      <SectionBody {...props} />
    </div>
  );
}

function SectionBody({
  section: s,
  projects,
  embedded,
  hideTitle,
  hideIntro,
}: {
  section: Section;
  projects: Project[];
  /** true when shown inside a desktop pop-up window */
  embedded?: boolean;
  hideTitle?: boolean;
  albumStyle?: boolean;
  hideIntro?: boolean; // only used by the projects section, where body is an intro line
}) {
  const vars: Record<string, string> = {};
  const tf = fontStack(s.titleFont);
  const bf = fontStack(s.bodyFont);
  if (tf) vars["--font-heading"] = tf;
  if (bf) vars["--font-body"] = bf;
  const style = {
    ...bgStyle(s),
    ...vars,
    ...(bf ? { fontFamily: "var(--font-body)" } : {}),
  } as CSSProperties;

  if (s.type === "profile" && embedded) {
    return (
      <section id={s.id} style={style}>
        <ProfileView profile={s.profile ?? newProfile()} show={s.profileShow} embedded />
      </section>
    );
  }

  if (s.type === "profile") {
    return (
      <section id={s.id} style={style} className="scroll-mt-14">
        <div className={`mx-auto max-w-3xl px-4 ${PAD[s.padding]}`}>
          <ProfileView profile={s.profile ?? newProfile()} show={s.profileShow} />
        </div>
      </section>
    );
  }

  const tags = (s.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const links = parseLinks(s.links);
  const btnHref = safeHref(s.buttonHref);
  const Title = s.type === "hero" ? "h1" : "h2";

  const imgs = (s.images ?? []).filter((i) => /^https?:\/\//.test(i.url));
  const pdfs: SectionPdf[] = (s.pdfs ?? []).filter((p) => /^https?:\/\//.test(p.url));
  const pos = s.imagePosition ?? "below";
  const side = imgs.length > 0 && (pos === "left" || pos === "right");

  const textBlock = (
    <div className={side ? "" : `max-w-3xl ${BLOCK[s.align]}`}>
      {!hideTitle && s.eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-widest opacity-70">{s.eyebrow}</p>}
      {!hideTitle && s.title && <Title className={`${TITLE[s.titleSize]} font-bold leading-tight`}>{s.title}</Title>}

      {s.body.trim() && !(hideIntro && s.type === "projects") && (
        <div className={`md mt-3 opacity-90 ${TEXT[s.textSize]}`}>
          <ReactMarkdown>{s.body}</ReactMarkdown>
        </div>
      )}

      {tags.length > 0 && (
        <div className={`mt-4 flex flex-wrap gap-1.5 ${JUSTIFY[s.align]}`}>
          {tags.map((t) => (
            <span key={t} className="rounded-full px-3 py-1 text-sm" style={{ background: "rgba(127,127,127,.2)" }}>
              {t}
            </span>
          ))}
        </div>
      )}

      {s.buttonLabel && btnHref && (
        <a
          href={btnHref}
          className="mt-6 inline-block rounded-lg px-5 py-2.5 text-sm font-medium"
          style={{ background: s.textColor ?? "#0f172a", color: s.bgColor ?? "#ffffff" }}
        >
          {s.buttonLabel}
        </a>
      )}

      {links.length > 0 && (
        <div className={`mt-5 flex flex-wrap gap-5 text-sm opacity-80 ${JUSTIFY[s.align]}`}>
          {links.map((l) => (
            <a
              key={l.label + l.href}
              href={l.href}
              className="hover:opacity-100"
              {...(/^https?:/i.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {l.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section id={s.id} style={style} className="scroll-mt-14">
      <div className={`mx-auto max-w-6xl px-4 ${PAD[s.padding]} ${ALIGN[s.align]}`}>
        {pos === "above" && imgs.length > 0 && (
          <div className="mb-8">
            <Photos s={s} imgs={imgs} side={false} />
          </div>
        )}

        {side ? (
          <div className="grid items-center gap-8 md:grid-cols-2">
            {pos === "left" ? (
              <>
                <Photos s={s} imgs={imgs} side />
                {textBlock}
              </>
            ) : (
              <>
                {textBlock}
                <Photos s={s} imgs={imgs} side />
              </>
            )}
          </div>
        ) : (
          textBlock
        )}

        {pos === "below" && imgs.length > 0 && (
          <div className="mt-8">
            <Photos s={s} imgs={imgs} side={false} />
          </div>
        )}

        {pdfs.length > 0 && (
          <div className="mt-6 space-y-6 text-left">
            {pdfs.map((doc) => {
              const h = Math.min(1100, Math.max(320, doc.height ?? 640));
              const embed = doc.showEmbed !== false;
              return (
                <div
                  key={doc.id || doc.url}
                  className="overflow-hidden rounded-xl border border-slate-200/90 bg-white text-slate-900 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          PDF
                        </span>
                        <h3 className="truncate font-semibold text-slate-900">{doc.title || "Document.pdf"}</h3>
                      </div>
                      {doc.description && (
                        <p className="mt-0.5 text-xs text-slate-600">{doc.description}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Open in new tab ↗
                      </a>
                      <a
                        href={doc.url}
                        download
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Download PDF
                      </a>
                    </div>
                  </div>
                  {embed && (
                    <div className="w-full bg-slate-100" style={{ height: h }}>
                      <iframe
                        src={`${doc.url}#view=FitH`}
                        title={doc.title || "PDF Viewer"}
                        className="h-full w-full border-0"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {s.type === "pdf" && pdfs.length === 0 && (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300/80 bg-white/60 p-6 text-center text-sm opacity-75">
            No PDF uploaded yet. Open <strong>Admin &rarr; Landing page &rarr; Sections</strong> to upload a PDF file.
          </div>
        )}

        {s.type === "projects" && (
          <div className="mt-6 text-left">
            <Gallery projects={projects} />
          </div>
        )}
      </div>
    </section>
  );
}
