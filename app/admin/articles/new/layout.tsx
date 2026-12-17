"use client";

import type { ReactNode } from "react";
import AddArticleByLink from "@/components/admin/AddArticleByLink";
import MarkdownHelp from "@/components/admin/MarkdownHelp";
import { supabase } from "@/lib/supabase";
import { useAdminSession } from "@/lib/useAdminSession";
import { mergeSettings, newProfile, type ArticleItem } from "@/lib/siteSettings";

async function addArticle(item: ArticleItem): Promise<string | void> {
  // read the latest saved settings, and never write if that read fails
  const { data, error } = await supabase.from("site_settings").select("data").eq("id", "main").maybeSingle();
  if (error) return error.message;
  const settings = mergeSettings(data?.data);
  const profiles = settings.sections.filter((s) => s.type === "profile");
  const target =
    profiles.find((s) => s.profile?.articles?.length) ?? profiles.find((s) => !s.sourceId) ?? profiles[0];
  if (!target) return "Save your profile first, then add the article.";

  const profile = target.profile ?? newProfile();
  const sections = settings.sections.map((s) =>
    s.id === target.id ? { ...s, profile: { ...profile, articles: [item, ...(profile.articles ?? [])] } } : s
  );
  const saved = await supabase
    .from("site_settings")
    .upsert({ id: "main", data: { ...settings, sections }, updated_at: new Date().toISOString() });
  if (saved.error) return saved.error.message;
  // leave the page so the form below cannot save over the new article with older data
  window.location.assign("/admin");
}

export default function NewArticleLayout({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  return (
    <>
      {session && (
        <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">
          <AddArticleByLink onAdd={addArticle} />
          <MarkdownHelp />
        </div>
      )}
      {children}
    </>
  );
}
