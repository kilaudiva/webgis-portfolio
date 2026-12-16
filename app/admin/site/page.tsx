"use client";

import ButtonColorFields from "@/components/admin/ButtonColorFields";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import { defaultSettings, fontVars, mergeSettings, newSection, newProfile, resolveSection, SiteSettings, Section } from "@/lib/siteSettings";
import FontLoader from "@/components/FontLoader";
import SectionView from "@/components/SectionView";
import FontLibrary from "@/components/admin/FontLibrary";
import SectionFields from "@/components/admin/SectionFields";
import DesktopFields from "@/components/admin/DesktopFields";

const input = "w-full rounded border px-3 py-2 text-sm";

export default function SiteEditor() {
  const session = useAdminSession();
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(0);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("site_settings")
      .select("data")
      .eq("id", "main")
      .maybeSingle()
      .then(({ data }) => {
        setSettings(mergeSettings(data?.data));
        setLoaded(true);
      });
  }, [session]);

  if (!session || !loaded) return <p className="p-6 text-slate-500">Loading...</p>;

  const patch = (p: Partial<SiteSettings>) => setSettings((s) => ({ ...s, ...p }));
  const cur: Section = settings.sections[Math.min(sel, settings.sections.length - 1)];
  const idx = settings.sections.indexOf(cur);
  const patchSection = (p: Partial<Section>) =>
    setSettings((s) => ({ ...s, sections: s.sections.map((x, i) => (i === idx ? { ...x, ...p } : x)) }));

  function move(dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= settings.sections.length) return;
    setSettings((s) => {
      const a = [...s.sections];
      [a[idx], a[j]] = [a[j], a[idx]];
      return { ...s, sections: a };
    });
    setSel(j);
  }

  function addText() {
    setSettings((s) => ({ ...s, sections: [...s.sections, newSection("text")] }));
    setSel(settings.sections.length);
  }

  function addPdfSection() {
    setSettings((s) => ({ ...s, sections: [...s.sections, newSection("pdf")] }));
    setSel(settings.sections.length);
  }

  function addResumeAndIcon() {
    setSettings((s) => {
      const existingResume = s.sections.find((x) => x.id === "win-resume");
      const resumeSec =
        existingResume ??
        newSection("pdf", {
          id: "win-resume",
          visible: s.layout !== "desktop",
          eyebrow: "curriculum vitae",
          title: "Resume / CV",
          body: "View my Curriculum Vitae inline or download the PDF below.",
          pdfs: [],
          bgColor: "#ffffff",
          textColor: "#0f172a",
        });

      const nextSections = existingResume ? s.sections : [...s.sections, resumeSec];
      const desktop = s.desktop;
      if (!desktop) return { ...s, sections: nextSections };

      const hasResumeIcon = desktop.icons.some(
        (ic) => ic.style === "resume" || ic.sectionIds.includes(resumeSec.id)
      );
      const nextIcons = hasResumeIcon
        ? desktop.icons
        : [
            ...desktop.icons,
            {
              id: "resume",
              label: "resume / CV.pdf",
              style: "resume" as const,
              color: "#dc2626",
              sectionIds: [resumeSec.id],
              windowSize: "lg" as const,
              x: 12,
              y: 72,
            },
          ];

      return {
        ...s,
        sections: nextSections,
        desktop: { ...desktop, icons: nextIcons },
      };
    });
    setMsg("Resume / CV section & desktop icon added. Upload your CV PDF below, then click Save landing page.");
  }

  function addProfile() {
    const exists = settings.sections.some((x) => x.id === "profile");
    const sec = newSection("profile", {
      id: exists ? `profile-${Math.random().toString(36).slice(2, 7)}` : "profile",
      navLabel: "Profile",
      bgColor: "#f3f2ef",
      textColor: "#0f172a",
      profile: newProfile(),
    });
    setSettings((s) => ({ ...s, sections: [...s.sections.slice(0, 1), sec, ...s.sections.slice(1)] }));
    setSel(1);
  }

  function removeCurrent() {
    if (cur.type !== "text" && cur.type !== "profile" && cur.type !== "pdf") return;
    setSettings((s) => ({ ...s, sections: s.sections.filter((_, i) => i !== idx) }));
    setSel(Math.max(0, idx - 1));
  }

  async function save() {
    setSaving(true);
    setMsg("");
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: "main", data: settings, updated_at: new Date().toISOString() });
    setSaving(false);
    setMsg(error ? `Error: ${error.message}` : "Saved. The live site updates within about a minute.");
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <FontLoader fonts={settings.fonts} />
      <div className="flex items-center justify-between text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin" className="text-blue-600">&larr; Back</Link>
          <Link href="/admin/webmaps/new" className="rounded bg-cyan-600 px-2.5 py-1 text-xs font-medium text-white">+ New webmap</Link>
          <Link href="/admin/articles/new" className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white">+ New article</Link>
          <Link href="/admin/cartography/new" className="rounded bg-pink-600 px-2.5 py-1 text-xs font-medium text-white">+ New cartography</Link>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" className="text-blue-600">View live site</a>
      </div>
      <h1 className="text-xl font-bold">Landing page</h1>

      <div className="space-y-2 rounded-lg border bg-white p-3">
        <h2 className="font-semibold">General</h2>
        <input className={input} placeholder="Your name / site name" value={settings.siteName}
          onChange={(e) => patch({ siteName: e.target.value })} />
        <input className={input} placeholder="Role (used in the browser tab title)" value={settings.role}
          onChange={(e) => patch({ role: e.target.value })} />
        <input className={input} placeholder="Footer text ({year} = current year)" value={settings.footerText}
          onChange={(e) => patch({ footerText: e.target.value })} />
      </div>

      <div className="space-y-3 rounded-xl border bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Button colors (whole site)</h2>
          <button type="button" onClick={() => patch({ buttonColors: undefined })} className="rounded border px-2.5 py-1 text-xs">
            Reset to theme colors
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ["btn-bg", "Button fill", "#fdf2f4"],
            ["btn-border", "Button outline", "#8c7a75"],
            ["btn-text", "Button text", "#4a3b36"],
            ["pill-bg", "Selected fill", "#e3e8ff"],
            ["pill-border", "Selected outline", "#8c7a75"],
            ["pill-text", "Selected text", "#3d2f2b"],
          ].map(([key, label, fallback]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="color"
                value={settings.buttonColors?.[key] ?? fallback}
                onChange={(e) => patch({ buttonColors: { ...settings.buttonColors, [key]: e.target.value } })}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <FontLibrary
        fonts={settings.fonts}
        headingFont={settings.headingFont}
        bodyFont={settings.bodyFont}
        onChange={patch}
      />

      <DesktopFields settings={settings} onChange={patch} />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Sections</h2>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={addText} className="rounded-full border border-dashed bg-white px-3 py-1 text-xs font-medium hover:bg-slate-50">
              + Text section
            </button>
            <button onClick={addPdfSection} className="rounded-full border border-dashed bg-white px-3 py-1 text-xs font-medium hover:bg-slate-50">
              + PDF section
            </button>
            <button
              onClick={addResumeAndIcon}
              className="rounded-full border border-dashed border-red-300 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              + Resume / CV (Section + Icon)
            </button>
            <button onClick={addProfile} className="rounded-full border border-dashed bg-white px-3 py-1 text-xs font-medium hover:bg-slate-50">
              + Biodata (profile)
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {settings.sections.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setSel(i)}
              className={`rounded-full px-3 py-1 text-sm ${
                i === idx ? "bg-blue-600 text-white" : "border bg-white hover:bg-slate-50"
              } ${s.visible ? "" : "opacity-50"}`}
            >
              {i + 1}. {(s.navLabel || s.title || (s.type === "pdf" ? "PDF" : s.type)).slice(0, 18)}
            </button>
          ))}
        </div>

        <div>
          <p className="mb-1 text-xs text-slate-500">Preview (project cards appear on the live site)</p>
          <div
            className="overflow-hidden rounded-lg border"
            style={{ ...fontVars(settings), fontFamily: "var(--font-body, ui-sans-serif, system-ui, sans-serif)" }}
          >
            <SectionView section={resolveSection(cur, settings.sections)} projects={[]} />
          </div>
        </div>

        <SectionFields section={cur} fonts={settings.fonts} onChange={patchSection} allSections={settings.sections} />

        <ButtonColorFields
          title="Buttons in this section"
          value={cur.buttonColors}
          onChange={(v) => setSettings((s) => ({ ...s, sections: s.sections.map((x) => (x.id === cur.id ? { ...x, buttonColors: v } : x)) }))}
        />

        <div className="flex gap-2 text-sm">
          <button onClick={() => move(-1)} className="rounded border px-3 py-1.5">Up</button>
          <button onClick={() => move(1)} className="rounded border px-3 py-1.5">Down</button>
          {(cur.type === "text" || cur.type === "profile" || cur.type === "pdf") && (
            <button onClick={removeCurrent} className="rounded px-3 py-1.5 text-red-600">Delete section</button>
          )}
        </div>
      </div>

      {msg && <p className="text-sm text-slate-600">{msg}</p>}
      <button onClick={save} disabled={saving}
        className="w-full rounded bg-blue-600 py-2.5 font-medium text-white disabled:opacity-50">
        {saving ? "Saving..." : "Save landing page"}
      </button>
    </main>
  );
}
