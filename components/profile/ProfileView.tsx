import {
  asArray,
  fmtDate,
  fmtRange,
  type Certification,
  type Education,
  type Experience,
  type Language,
  type Profile,
} from "@/lib/profile";

const card = "rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6";
const h2 = "mb-4 text-lg font-semibold text-slate-900";

function hue(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}
const initials = (s: string) =>
  s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** Only allow http(s) links so a typo like "javascript:" can never become a link. */
const safeUrl = (u?: string | null) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : null);

function Logo({ name }: { name: string }) {
  return (
    <div
      aria-hidden
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-bold text-white"
      style={{ background: `linear-gradient(135deg, hsl(${hue(name)} 55% 38%), hsl(${(hue(name) + 40) % 360} 60% 50%))` }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {text.split(/\n+/).filter(Boolean).map((line, i) =>
        /^\s*[-•*]\s+/.test(line) ? (
          <p key={i} className="flex gap-2 text-sm leading-relaxed text-slate-700">
            <span aria-hidden>&bull;</span>
            <span>{line.replace(/^\s*[-•*]\s+/, "")}</span>
          </p>
        ) : (
          <p key={i} className="text-sm leading-relaxed text-slate-700">{line}</p>
        )
      )}
    </div>
  );
}

export default function ProfileView({ profile: p, id = "profile" }: { profile: Profile; id?: string }) {
  const name = p.full_name?.trim() || "Your Name";
  const experience = asArray<Experience>(p.experience);
  const education = asArray<Education>(p.education);
  const skills = asArray<string>(p.skills).filter(Boolean);
  const certs = asArray<Certification>(p.certifications);
  const langs = asArray<Language>(p.languages);

  const links = [
    { label: "LinkedIn", href: safeUrl(p.linkedin_url) },
    { label: "GitHub", href: safeUrl(p.github_url) },
    { label: "Website", href: safeUrl(p.website_url) },
  ].filter((l): l is { label: string; href: string } => !!l.href);
  const cv = safeUrl(p.cv_url);
  const cover = safeUrl(p.cover_url);
  const photo = safeUrl(p.photo_url);

  return (
    <section id={id} className="mx-auto w-full max-w-3xl scroll-mt-14 space-y-4 px-4 py-14">
      {/* Header card */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <div
          className="h-32 w-full bg-cover bg-center sm:h-48"
          style={{
            backgroundImage: cover
              ? `url("${cover}")`
              : `linear-gradient(120deg, hsl(${hue(name)} 60% 28%), hsl(${(hue(name) + 60) % 360} 65% 45%))`,
          }}
        />
        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-14 sm:-mt-20">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt={`Photo of ${name}`}
                className="h-28 w-28 rounded-full object-cover ring-4 ring-white sm:h-40 sm:w-40"
              />
            ) : (
              <div
                aria-label={`Initials of ${name}`}
                className="flex h-28 w-28 items-center justify-center rounded-full bg-slate-700 text-4xl font-semibold text-white ring-4 ring-white sm:h-40 sm:w-40 sm:text-5xl"
              >
                {initials(name)}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold leading-tight text-slate-900">{name}</h1>
              {p.headline && <p className="mt-1 text-base text-slate-700">{p.headline}</p>}
              <p className="mt-2 text-sm text-slate-500">
                {p.location}
                {p.location && (p.email || p.phone) && " · "}
                {(p.email || p.phone) && (
                  <a href="#profile-contact" className="font-medium text-blue-700 hover:underline">Contact info</a>
                )}
              </p>
            </div>
            {p.open_to_work && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                Open to work
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {p.email && (
              <a href={`mailto:${p.email}`} className="rounded-full bg-blue-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-800">
                Message
              </a>
            )}
            {cv && (
              <a href={cv} target="_blank" rel="noopener noreferrer" className="rounded-full border border-blue-700 px-4 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50">
                Download CV
              </a>
            )}
            {links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-500">
                {l.label} &#8599;
              </a>
            ))}
          </div>
        </div>
      </div>

      {p.about?.trim() && (
        <div className={card}>
          <h2 className={h2}>About</h2>
          <Paragraphs text={p.about} />
        </div>
      )}

      {experience.length > 0 && (
        <div className={card}>
          <h2 className={h2}>Experience</h2>
          <ol className="space-y-6">
            {experience.map((e, i) => (
              <li key={i} className="flex gap-4">
                <Logo name={e.company || e.title || "?"} />
                <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900">{e.title}</h3>
                <p className="text-sm text-slate-700">{e.company}</p>
                <p className="text-sm text-slate-500">{fmtRange(e.start, e.end)}</p>
                {e.location && <p className="text-sm text-slate-500">{e.location}</p>}
                {e.description && <div className="mt-2"><Paragraphs text={e.description} /></div>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {education.length > 0 && (
        <div className={card}>
          <h2 className={h2}>Education</h2>
          <ol className="space-y-6">
            {education.map((e, i) => (
              <li key={i} className="flex gap-4">
                <Logo name={e.school || "?"} />
                <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900">{e.school}</h3>
                {(e.degree || e.field) && (
                  <p className="text-sm text-slate-700">{[e.degree, e.field].filter(Boolean).join(", ")}</p>
                )}
                {(e.start || e.end) && (
                  <p className="text-sm text-slate-500">{[fmtDate(e.start), fmtDate(e.end)].filter(Boolean).join(" - ")}</p>
                )}
                {e.description && <div className="mt-2"><Paragraphs text={e.description} /></div>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {skills.length > 0 && (
        <div className={card}>
          <h2 className={h2}>Skills</h2>
          <ul className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <li key={s} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800">{s}</li>
            ))}
          </ul>
        </div>
      )}

      {certs.length > 0 && (
        <div className={card}>
          <h2 className={h2}>Licenses &amp; certifications</h2>
          <ul className="space-y-4">
            {certs.map((c, i) => {
              const href = safeUrl(c.url);
              return (
                <li key={i} className="flex gap-4">
                  <Logo name={c.issuer || c.name} />
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">{c.name}</h3>
                    {c.issuer && <p className="text-sm text-slate-700">{c.issuer}</p>}
                    {c.year && <p className="text-sm text-slate-500">Issued {fmtDate(c.year)}</p>}
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-medium text-blue-700 hover:underline">
                        Show credential &#8599;
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {langs.length > 0 && (
        <div className={card}>
          <h2 className={h2}>Languages</h2>
          <ul className="space-y-2">
            {langs.map((l, i) => (
              <li key={i}>
                <span className="font-medium text-slate-900">{l.name}</span>
                {l.level && <span className="block text-sm text-slate-500">{l.level}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(p.email || p.phone) && (
        <div id="profile-contact" className={`${card} scroll-mt-20`}>
          <h2 className={h2}>Contact info</h2>
          <dl className="space-y-2 text-sm">
            {p.email && (
              <div className="flex gap-3"><dt className="w-16 text-slate-500">Email</dt>
                <dd><a className="text-blue-700 hover:underline" href={`mailto:${p.email}`}>{p.email}</a></dd></div>
            )}
            {p.phone && (
              <div className="flex gap-3"><dt className="w-16 text-slate-500">Phone</dt>
                <dd><a className="text-blue-700 hover:underline" href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>{p.phone}</a></dd></div>
            )}
          </dl>
        </div>
      )}
    </section>
  );
}
