import { supabase } from "@/lib/supabase";

export type Experience = {
  title: string;
  company: string;
  location?: string;
  start?: string; // "YYYY-MM"
  end?: string; // "YYYY-MM", empty = present
  description?: string;
};
export type Education = {
  school: string;
  degree?: string;
  field?: string;
  start?: string; // "YYYY" or "YYYY-MM"
  end?: string;
  description?: string;
};
export type Certification = { name: string; issuer?: string; year?: string; url?: string };
export type Language = { name: string; level?: string };

export type Profile = {
  id?: string;
  full_name: string | null;
  headline: string | null;
  location: string | null;
  about: string | null;
  photo_url: string | null;
  cover_url: string | null;
  email: string | null;
  phone: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  cv_url: string | null;
  open_to_work: boolean | null;
  experience: Experience[] | null;
  education: Education[] | null;
  skills: string[] | null;
  certifications: Certification[] | null;
  languages: Language[] | null;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2023-06" -> "Jun 2023", "2021" -> "2021" (no Date object, so no timezone surprises) */
export function fmtDate(v?: string | null): string {
  if (!v) return "";
  const m = /^(\d{4})(?:-(\d{1,2}))?/.exec(v.trim());
  if (!m) return v;
  const mi = m[2] ? Number(m[2]) - 1 : -1;
  return mi >= 0 && mi < 12 ? `${MONTHS[mi]} ${m[1]}` : m[1];
}

/** "Jun 2021 - Present · 3 yrs 2 mos" */
export function fmtRange(start?: string | null, end?: string | null, now = new Date()): string {
  const s = fmtDate(start);
  if (!s && !end) return "";
  const e = end ? fmtDate(end) : "Present";
  const dur = duration(start, end, now);
  return `${s || "?"} - ${e}${dur ? ` · ${dur}` : ""}`;
}

function duration(start?: string | null, end?: string | null, now = new Date()): string {
  const sm = /^(\d{4})(?:-(\d{1,2}))?/.exec(start ?? "");
  if (!sm || !sm[2]) return ""; // only compute when a month is known
  const em = /^(\d{4})(?:-(\d{1,2}))?/.exec(end ?? "");
  const ey = em ? Number(em[1]) : now.getUTCFullYear();
  const emo = em ? (em[2] ? Number(em[2]) : 12) : now.getUTCMonth() + 1;
  const total = (ey - Number(sm[1])) * 12 + (emo - Number(sm[2])) + 1;
  if (total < 1) return "";
  const y = Math.floor(total / 12);
  const mo = total % 12;
  return [y ? `${y} yr${y > 1 ? "s" : ""}` : "", mo ? `${mo} mo${mo > 1 ? "s" : ""}` : ""].filter(Boolean).join(" ");
}

export const asArray = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export async function fetchProfile(): Promise<Profile | null> {
  const { data, error } = await supabase.from("profile").select("*").limit(1).maybeSingle();
  if (error || !data) return null;
  return data as Profile;
}
