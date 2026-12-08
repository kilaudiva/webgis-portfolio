"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import { uploadPublic } from "@/lib/upload";
import { asArray, type Certification, type Education, type Experience, type Language } from "@/lib/profile";

const input = "w-full rounded border px-3 py-2 text-sm";
const label = "mb-1 block text-xs font-medium text-slate-600";
const box = "space-y-3 rounded-lg bg-white p-4 shadow-sm";

type Form = {
  full_name: string; headline: string; location: string; about: string;
  photo_url: string; cover_url: string;
  email: string; phone: string; website_url: string; linkedin_url: string; github_url: string; cv_url: string;
  open_to_work: boolean; skills: string;
};
const EMPTY: Form = {
  full_name: "", headline: "", location: "", about: "", photo_url: "", cover_url: "",
  email: "", phone: "", website_url: "", linkedin_url: "", github_url: "", cv_url: "",
  open_to_work: false, skills: "",
};

function Field({ l, children }: { l: string; children: React.ReactNode }) {
  return <label className="block"><span className={label}>{l}</span>{children}</label>;
}

/** Editable list of cards: add, edit, remove, move up/down */
function ListEditor<T extends object>({
  title, items, onChange, blank, render, addLabel,
}: {
  title: string; items: T[]; onChange: (v: T[]) => void; blank: T; addLabel: string;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className={box}>
      <h2 className="font-semibold">{title}</h2>
      {items.map((it, i) => (
        <div key={i} className="space-y-3 rounded border border-slate-200 p-3">
          {render(it, (patch) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))))}
          <div className="flex gap-2 text-xs">
            <button type="button" className="rounded border px-2 py-1" onClick={() => move(i, -1)}>Up</button>
            <button type="button" className="rounded border px-2 py-1" onClick={() => move(i, 1)}>Down</button>
            <button type="button" className="rounded px-2 py-1 text-red-600" onClick={() => onChange(items.filter((_, k) => k !== i))}>Remove</button>
          </div>
        </div>
      ))}
      <button type="button" className="rounded border px-3 py-1.5 text-sm" onClick={() => onChange([...items, { ...blank }])}>
        + {addLabel}
      </button>
    </div>
  );
}

export default function ProfileForm() {
  const session = useAdminSession();
  const [id, setId] = useState<string | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [exp, setExp] = useState<Experience[]>([]);
  const [edu, setEdu] = useState<Education[]>([]);
  const [certs, setCerts] = useState<Certification[]>([]);
  const [langs, setLangs] = useState<Language[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loaded, setLoaded] = useState(false);

  const set = (patch: Partial<Form>) => setF((p) => ({ ...p, ...patch }));

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data, error } = await supabase.from("profile").select("*").limit(1).maybeSingle();
      if (error) setMsg({ ok: false, text: `Could not load profile: ${error.message}` });
      if (data) {
        setId(data.id ?? null);
        const next = { ...EMPTY };
        (Object.keys(EMPTY) as (keyof Form)[]).forEach((k) => {
          if (k === "skills" || k === "open_to_work") return;
          next[k] = (data[k] ?? "") as never;
        });
        next.open_to_work = !!data.open_to_work;
        next.skills = asArray<string>(data.skills).join(", ");
        setF(next);
        setExp(asArray<Experience>(data.experience));
        setEdu(asArray<Education>(data.education));
        setCerts(asArray<Certification>(data.certifications));
        setLangs(asArray<Language>(data.languages));
      }
      setLoaded(true);
    })();
  }, [session]);

  if (!session || !loaded) return <p className="p-6 text-slate-500">Loading...</p>;

  async function upload(file: File | undefined, key: "photo_url" | "cover_url") {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg({ ok: false, text: "Please choose an image file." });
    if (file.size > 8 * 1024 * 1024) return setMsg({ ok: false, text: "Image must be under 8 MB." });
    setBusy(key);
    setMsg(null);
    try {
      set({ [key]: await uploadPublic(file, "profile") } as Partial<Form>);
    } catch (e: any) {
      setMsg({ ok: false, text: `Upload failed: ${e?.message ?? e}` });
    }
    setBusy(null);
  }

  async function save() {
    if (!f.full_name.trim()) return setMsg({ ok: false, text: "Full name is required." });
    setBusy("save");
    setMsg(null);
    const nz = (s: string) => (s.trim() ? s.trim() : null);
    const row = {
      full_name: f.full_name.trim(),
      headline: nz(f.headline), location: nz(f.location), about: nz(f.about),
      photo_url: nz(f.photo_url), cover_url: nz(f.cover_url),
      email: nz(f.email), phone: nz(f.phone), website_url: nz(f.website_url),
      linkedin_url: nz(f.linkedin_url), github_url: nz(f.github_url), cv_url: nz(f.cv_url),
      open_to_work: f.open_to_work,
      skills: f.skills.split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
      experience: exp.filter((e) => e.title?.trim() || e.company?.trim()),
      education: edu.filter((e) => e.school?.trim()),
      certifications: certs.filter((c) => c.name?.trim()),
      languages: langs.filter((l) => l.name?.trim()),
      updated_at: new Date().toISOString(),
    };
    const q = id
      ? supabase.from("profile").update(row).eq("id", id).select("id").single()
      : supabase.from("profile").insert(row).select("id").single();
    const { data, error } = await q;
    if (error) setMsg({ ok: false, text: error.message });
    else {
      setId(data.id);
      setMsg({ ok: true, text: "Saved. The public site updates within about a minute." });
    }
    setBusy(null);
  }

  const img = (key: "photo_url" | "cover_url", title: string, round: boolean) => (
    <div className="space-y-2">
      <span className={label}>{title}</span>
      <div className="flex items-center gap-3">
        {f[key] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={f[key]} alt="" className={`object-cover ${round ? "h-20 w-20 rounded-full" : "h-20 w-36 rounded"}`} />
        ) : (
          <div className={`bg-slate-200 ${round ? "h-20 w-20 rounded-full" : "h-20 w-36 rounded"}`} />
        )}
        <div className="space-y-1 text-sm">
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files?.[0], key)} />
          {busy === key && <p className="text-xs text-slate-500">Uploading...</p>}
          {f[key] && <button type="button" className="text-xs text-red-600" onClick={() => set({ [key]: "" } as Partial<Form>)}>Remove</button>}
        </div>
      </div>
    </div>
  );

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Profile</h1>
        <div className="flex gap-2">
          <Link href="/#profile" target="_blank" className="rounded border px-3 py-1.5 text-sm">View on site</Link>
          <Link href="/admin" className="rounded border px-3 py-1.5 text-sm">Back</Link>
        </div>
      </div>

      <div className={box}>
        <h2 className="font-semibold">Intro</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {img("photo_url", "Profile photo (square works best)", true)}
          {img("cover_url", "Cover image (wide, optional)", false)}
        </div>
        <Field l="Full name *"><input className={input} value={f.full_name} onChange={(e) => set({ full_name: e.target.value })} /></Field>
        <Field l="Headline"><input className={input} placeholder="GIS Analyst | Remote Sensing | WebGIS Developer" value={f.headline} onChange={(e) => set({ headline: e.target.value })} /></Field>
        <Field l="Location"><input className={input} placeholder="Jakarta, Indonesia" value={f.location} onChange={(e) => set({ location: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.open_to_work} onChange={(e) => set({ open_to_work: e.target.checked })} /> Show &quot;Open to work&quot; badge
        </label>
      </div>

      <div className={box}>
        <h2 className="font-semibold">About</h2>
        <textarea className={input} rows={6} placeholder="Tell your story. Blank line = new paragraph. Start a line with - for a bullet." value={f.about} onChange={(e) => set({ about: e.target.value })} />
      </div>

      <ListEditor<Experience>
        title="Experience" addLabel="Add experience" items={exp} onChange={setExp}
        blank={{ title: "", company: "", location: "", start: "", end: "", description: "" }}
        render={(e, s) => (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field l="Title"><input className={input} value={e.title} onChange={(x) => s({ title: x.target.value })} /></Field>
              <Field l="Company"><input className={input} value={e.company} onChange={(x) => s({ company: x.target.value })} /></Field>
              <Field l="Start"><input type="month" className={input} value={e.start ?? ""} onChange={(x) => s({ start: x.target.value })} /></Field>
              <Field l="End (leave empty = Present)"><input type="month" className={input} value={e.end ?? ""} onChange={(x) => s({ end: x.target.value })} /></Field>
            </div>
            <Field l="Location"><input className={input} value={e.location ?? ""} onChange={(x) => s({ location: x.target.value })} /></Field>
            <Field l="Description"><textarea rows={3} className={input} value={e.description ?? ""} onChange={(x) => s({ description: x.target.value })} /></Field>
          </>
        )}
      />

      <ListEditor<Education>
        title="Education" addLabel="Add education" items={edu} onChange={setEdu}
        blank={{ school: "", degree: "", field: "", start: "", end: "", description: "" }}
        render={(e, s) => (
          <>
            <Field l="School"><input className={input} value={e.school} onChange={(x) => s({ school: x.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field l="Degree"><input className={input} placeholder="Bachelor of Science" value={e.degree ?? ""} onChange={(x) => s({ degree: x.target.value })} /></Field>
              <Field l="Field of study"><input className={input} value={e.field ?? ""} onChange={(x) => s({ field: x.target.value })} /></Field>
              <Field l="Start year"><input className={input} placeholder="2019" value={e.start ?? ""} onChange={(x) => s({ start: x.target.value })} /></Field>
              <Field l="End year"><input className={input} placeholder="2023" value={e.end ?? ""} onChange={(x) => s({ end: x.target.value })} /></Field>
            </div>
            <Field l="Notes"><textarea rows={2} className={input} value={e.description ?? ""} onChange={(x) => s({ description: x.target.value })} /></Field>
          </>
        )}
      />

      <div className={box}>
        <h2 className="font-semibold">Skills</h2>
        <textarea className={input} rows={3} placeholder="QGIS, ArcGIS Pro, Google Earth Engine, Python, Remote Sensing" value={f.skills} onChange={(e) => set({ skills: e.target.value })} />
        <p className="text-xs text-slate-500">Separate with commas.</p>
      </div>

      <ListEditor<Certification>
        title="Licenses and certifications" addLabel="Add certification" items={certs} onChange={setCerts}
        blank={{ name: "", issuer: "", year: "", url: "" }}
        render={(c, s) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field l="Name"><input className={input} value={c.name} onChange={(x) => s({ name: x.target.value })} /></Field>
            <Field l="Issuer"><input className={input} value={c.issuer ?? ""} onChange={(x) => s({ issuer: x.target.value })} /></Field>
            <Field l="Issued (YYYY or YYYY-MM)"><input className={input} value={c.year ?? ""} onChange={(x) => s({ year: x.target.value })} /></Field>
            <Field l="Credential link (https://)"><input className={input} value={c.url ?? ""} onChange={(x) => s({ url: x.target.value })} /></Field>
          </div>
        )}
      />

      <ListEditor<Language>
        title="Languages" addLabel="Add language" items={langs} onChange={setLangs}
        blank={{ name: "", level: "" }}
        render={(l, s) => (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field l="Language"><input className={input} value={l.name} onChange={(x) => s({ name: x.target.value })} /></Field>
            <Field l="Level"><input className={input} placeholder="Native / Professional working" value={l.level ?? ""} onChange={(x) => s({ level: x.target.value })} /></Field>
          </div>
        )}
      />

      <div className={box}>
        <h2 className="font-semibold">Contact and links</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field l="Email"><input type="email" className={input} value={f.email} onChange={(e) => set({ email: e.target.value })} /></Field>
          <Field l="Phone"><input className={input} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field l="LinkedIn URL"><input className={input} placeholder="https://linkedin.com/in/..." value={f.linkedin_url} onChange={(e) => set({ linkedin_url: e.target.value })} /></Field>
          <Field l="GitHub URL"><input className={input} placeholder="https://github.com/..." value={f.github_url} onChange={(e) => set({ github_url: e.target.value })} /></Field>
          <Field l="Website URL"><input className={input} value={f.website_url} onChange={(e) => set({ website_url: e.target.value })} /></Field>
          <Field l="CV link (PDF URL)"><input className={input} value={f.cv_url} onChange={(e) => set({ cv_url: e.target.value })} /></Field>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-white/95 px-4 py-3 backdrop-blur">
        <button onClick={save} disabled={busy !== null} className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
          {busy === "save" ? "Saving..." : "Save profile"}
        </button>
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </main>
  );
}
