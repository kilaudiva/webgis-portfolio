import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Explorer from "@/components/Explorer";
import ExternalApp from "@/components/ExternalApp";
import StoryMap from "@/components/story/StoryMap";
import type { MapLayer, Project, StoryChapter } from "@/lib/types";

export const revalidate = 60;

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { mode?: string };
}) {
  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", params.slug)
    .eq("published", true)
    .single();
  if (!project) notFound();
  const p = project as Project;
  if (p.external_url) return <ExternalApp project={p} />;

  const [{ data: layers }, { data: chapters }] = await Promise.all([
    supabase.from("map_layers").select("*").eq("project_id", p.id).order("z_index"),
    supabase.from("story_chapters").select("*").eq("project_id", p.id).order("order_index"),
  ]);

  const ch = (chapters ?? []) as StoryChapter[];
  const ly = (layers ?? []) as MapLayer[];
  const storyMode = ch.length > 0 && searchParams.mode !== "explorer";

  return (
    <>
      <header className="flex h-16 items-center gap-4 border-b bg-white px-4">
        <Link href="/" className="text-sm text-blue-600">&larr; All projects</Link>
        <h1 className="min-w-0 flex-1 truncate font-semibold">{p.title}</h1>
        {ch.length > 0 && (
          <Link
            href={storyMode ? `/projects/${p.slug}?mode=explorer` : `/projects/${p.slug}`}
            className="shrink-0 rounded border px-2 py-1 text-sm"
          >
            {storyMode ? "Explorer" : "Story"}
          </Link>
        )}
      </header>
      {storyMode ? <StoryMap layers={ly} chapters={ch} /> : <Explorer layers={ly} />}
    </>
  );
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { data } = await supabase
    .from("projects")
    .select("title, summary, thumbnail_url")
    .eq("slug", params.slug)
    .eq("published", true)
    .single();
  if (!data) return {};
  return {
    title: `${data.title} | GIS Portfolio`,
    description: data.summary ?? undefined,
    openGraph: {
      title: data.title,
      description: data.summary ?? undefined,
      images: data.thumbnail_url ? [data.thumbnail_url] : undefined,
    },
  };
}
