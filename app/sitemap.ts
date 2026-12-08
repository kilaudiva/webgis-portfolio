import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const { data } = await supabase.from("projects").select("slug, updated_at").eq("published", true);
  return [
    { url: base, lastModified: new Date() },
    ...(data ?? []).map((p: any) => ({
      url: `${base}/projects/${p.slug}`,
      lastModified: new Date(p.updated_at),
    })),
  ];
}
