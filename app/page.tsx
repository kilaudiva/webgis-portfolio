import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Desktop from "@/components/Desktop";
import SectionView from "@/components/SectionView";
import { getSettings, resolveSection } from "@/lib/siteSettings";
import type { Project } from "@/lib/types";

export const revalidate = 60;

export default async function Home() {
  const [settings, { data }] = await Promise.all([
    getSettings(),
    supabase.from("projects").select("*").eq("published", true).order("created_at", { ascending: false }),
  ]);
  const rawProjects = (data ?? []) as Project[];
  const order = settings.projectOrder ?? [];
  const orderMap = new Map(order.map((id, idx) => [id, idx]));
  const projects = [...rawProjects].sort((a, b) => {
    const ia = orderMap.has(a.id) ? orderMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const ib = orderMap.has(b.id) ? orderMap.get(b.id)! : Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return 0;
  });

  // ---- Spatial Desktop style
  if (settings.layout === "desktop") {
    return (
      <>
        {/* readable by search engines and screen readers */}
        <div className="sr-only">
          <h1>{settings.siteName}</h1>
          <p>{settings.role}</p>
          <ul>
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/projects/${p.slug}`}>{p.title}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="h-[100dvh] w-full">
          <Desktop settings={settings} projects={projects} />
        </div>
      </>
    );
  }

  // ---- Classic style
  const sections = settings.sections
    .filter((s) => s.visible)
    .map((s) => resolveSection(s, settings.sections));
  const nav = sections.filter((s) => s.navLabel?.trim());

  return (
    <>
      <nav className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <a href="/" className="font-heading font-semibold">{settings.siteName}</a>
          <div className="flex gap-5 text-sm text-slate-600">
            {nav.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="hover:text-slate-900">{s.navLabel}</a>
            ))}
          </div>
        </div>
      </nav>

      <main>
        {sections.map((s) => (
          <SectionView key={s.id} section={s} projects={projects} />
        ))}
      </main>

      <footer className="bg-slate-950 py-4 text-center text-xs text-slate-500">
        {settings.footerText.replace("{year}", String(new Date().getFullYear()))}
      </footer>
    </>
  );
}
