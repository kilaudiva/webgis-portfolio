import type { Metadata } from "next";
import Link from "next/link";
import { fetchProfile } from "@/lib/profile";
import { getSettings, resolveSection } from "@/lib/siteSettings";
import ProfileView from "@/components/profile/ProfileView";
import ProfileCard from "@/components/ProfileView";

export const revalidate = 60;

/** Phase 21: /profile shows the profile built in the Admin Workbench; falls back to the older `profile` table. */
async function load() {
  const settings = await getSettings();
  const primary =
    settings.sections.find((s) => s.type === "profile" && !s.sourceId) ?? settings.sections.find((s) => s.type === "profile");
  const section = primary ? resolveSection(primary, settings.sections) : undefined;
  const workbench = section?.profile && section.profile.name?.trim() ? section : undefined;
  const legacy = workbench ? null : await fetchProfile();
  return { settings, workbench, legacy };
}

export async function generateMetadata(): Promise<Metadata> {
  const { workbench, legacy } = await load();
  const name = workbench?.profile?.name || legacy?.full_name;
  const headline = workbench?.profile?.headline || legacy?.headline;
  return { title: name ? `${name} - Profile` : "Profile", description: headline ?? undefined };
}

export default async function ProfilePage() {
  const { workbench, legacy } = await load();
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <Link href="/" className="text-sm text-slate-600 hover:underline">&larr; Back to portfolio</Link>
      </div>
      {workbench?.profile ? (
        <div className="mx-auto max-w-3xl px-4 py-6">
          <ProfileCard profile={workbench.profile} />
        </div>
      ) : legacy && legacy.full_name?.trim() ? (
        <ProfileView profile={legacy} />
      ) : (
        <p className="p-10 text-center text-slate-500">Profile not published yet. Fill it in at /admin.</p>
      )}
    </main>
  );
}
