import type { Metadata } from "next";
import Link from "next/link";
import { fetchProfile } from "@/lib/profile";
import ProfileView from "@/components/profile/ProfileView";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const p = await fetchProfile();
  return { title: p?.full_name ? `${p.full_name} - Profile` : "Profile", description: p?.headline ?? undefined };
}

export default async function ProfilePage() {
  const profile = await fetchProfile();
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <Link href="/" className="text-sm text-slate-600 hover:underline">&larr; Back to portfolio</Link>
      </div>
      {profile && profile.full_name?.trim() ? (
        <ProfileView profile={profile} />
      ) : (
        <p className="p-10 text-center text-slate-500">Profile not published yet. Fill it in at /admin/profile.</p>
      )}
    </main>
  );
}
