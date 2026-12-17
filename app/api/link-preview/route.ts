import { NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { supabase } from "@/lib/supabase";
import { mediumSource, readMediumItem } from "@/lib/mediumFeed";

export const runtime = "nodejs";

// never let this route reach private / internal addresses
const blocked = new BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) blocked.addSubnet(ip, bits, "ipv4");

async function assertPublic(u: URL) {
  if (!/^https?:$/.test(u.protocol)) throw new Error("bad protocol");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  for (const { address } of addresses) {
    // IPv6: only global unicast (2000::/3) is allowed
    const bad = isIP(address) === 4 ? blocked.check(address, "ipv4") : !/^[23]/i.test(address);
    if (bad) throw new Error("private address");
  }
}

async function fetchPage(start: string) {
  let url = new URL(start);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublic(url);
    const res = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)", accept: "text/html,*/*" },
    });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url);
      continue;
    }
    return { res, url };
  }
  throw new Error("too many redirects");
}

/** Reads at most `limit` characters (1 MB is enough for a page <head>) */
async function readStart(res: Response, limit = 1_000_000) {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  while (text.length < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  reader.cancel().catch(() => {});
  return text;
}

const decode = (s: string) =>
  s
    .replace(/&#(x?)([0-9a-f]+);/gi, (m, hex, n) => {
      const code = parseInt(n, hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

function meta(html: string, name: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1];
    if (key?.toLowerCase() !== name) continue;
    const content = tag.match(/\bcontent\s*=\s*("([^"]*)"|'([^']*)')/i);
    if (content) return decode(content[2] ?? content[3] ?? "");
  }
  return "";
}

function canEmbed(headers: Headers) {
  if (headers.get("x-frame-options")) return false;
  const rule = headers.get("content-security-policy")?.match(/frame-ancestors([^;,]*)/i)?.[1];
  return rule === undefined || rule.trim().split(/\s+/).includes("*");
}

export async function POST(req: Request) {
  // signed-in admin only
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const user = token ? (await supabase.auth.getUser(token)).data.user : null;
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  try {
    const { url } = await req.json();
    const medium = mediumSource(String(url));
    let note = "";
    if (medium) {
      // Medium pages often refuse this request, so ask its public feed first
      try {
        const { res } = await fetchPage(medium.feed);
        const post = res.ok ? readMediumItem(await readStart(res, 5_000_000), medium.id) : null;
        if (post) {
          const { preview, ...info } = post;
          return NextResponse.json({
            ...info,
            embeddable: false,
            note: preview ? "Medium only shares a preview of this story (usually member-only). Paste the full text below." : "",
          });
        }
        note = res.ok
          ? "This story is not in Medium's feed (only the latest 10 are). Paste the full text below."
          : "Medium's feed could not be read. Paste the full text below.";
      } catch {
        note = "Medium's feed could not be read. Paste the full text below.";
      }
    }
    const { res, url: finalUrl } = await fetchPage(String(url));
    if (!res.ok) throw new Error(`status ${res.status}`);
    const isHtml = (res.headers.get("content-type") ?? "").includes("html");
    const html = isHtml ? await readStart(res) : "";
    const image = meta(html, "og:image");
    return NextResponse.json({
      title: meta(html, "og:title") || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? ""),
      subtitle: meta(html, "og:description") || meta(html, "description"),
      coverUrl: image ? new URL(image, finalUrl).href : "",
      embeddable: !medium && finalUrl.protocol === "https:" && canEmbed(res.headers),
      note,
    });
  } catch {
    return NextResponse.json({ error: "That site did not let us read the page." }, { status: 422 });
  }
}
