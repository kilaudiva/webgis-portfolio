import { fetchProfile } from "@/lib/profile";
import ProfileView from "./ProfileView";

/** Standalone use: <ProfileSection />  (renders nothing until a profile with a name is saved) */
export default async function ProfileSection({ id }: { id?: string }) {
  const profile = await fetchProfile();
  if (!profile || !profile.full_name?.trim()) return null;
  return <ProfileView profile={profile} id={id} />;
}
