import type { FontEntry } from "@/lib/siteSettings";

const clean = (s: string) => s.replace(/["'\\<>{};]/g, "").trim();

export function googleFontsHref(fonts: FontEntry[]): string {
  const fams = fonts.map((f) => {
    const weights =
      (f.weights ?? "400;700")
        .split(/[;,\s]+/)
        .map(Number)
        .filter((n) => n >= 100 && n <= 900)
        .sort((a, b) => a - b)
        .join(";") || "400";
    return `family=${encodeURIComponent(clean(f.family)).replace(/%20/g, "+")}:wght@${weights}`;
  });
  return `https://fonts.googleapis.com/css2?${fams.join("&")}&display=swap`;
}

export default function FontLoader({ fonts }: { fonts: FontEntry[] }) {
  const google = fonts.filter((f) => f.source === "google" && clean(f.family));
  const uploaded = fonts.filter((f) => f.source === "upload" && f.url && /^https?:\/\//.test(f.url));

  const css = uploaded
    .map(
      (f) =>
        `@font-face{font-family:"${clean(f.family)}";src:url("${(f.url ?? "").replace(/["'()\\\s]/g, "")}") format("${
          clean(f.format ?? "woff2")
        }");font-display:swap;}`
    )
    .join("\n");

  return (
    <>
      {google.length > 0 && <link rel="stylesheet" href={googleFontsHref(google)} />}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
    </>
  );
}
