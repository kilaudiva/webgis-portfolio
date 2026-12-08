import "./globals.css";
import type { Metadata } from "next";
import FontLoader from "@/components/FontLoader";
import { fontVars, getSettings } from "@/lib/siteSettings";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const hero = s.sections.find((x) => x.type === "hero");
  return {
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
    title: `${s.siteName} | ${s.role}`,
    description: hero?.title || undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en">
      <head>
        <FontLoader fonts={s.fonts} />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased" style={fontVars(s)}>
        {children}
      </body>
    </html>
  );
}
