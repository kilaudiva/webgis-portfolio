import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hostBlocked(host: string) {
  const h = host.toLowerCase();
  return (
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    /^(0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) ||
    /^\[(::1?|f[cd][0-9a-f]{2}:|fe80:)/.test(h)
  );
}

export async function POST(req: Request) {
  // only the signed-in admin may use this (it makes the server fetch a URL)
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: auth, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !auth.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  let target: URL;
  try {
    const body = await req.json();
    target = new URL(String(body.url));
  } catch {
    return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }

  try {
    let cur = target;
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      if (!/^https?:$/.test(cur.protocol) || hostBlocked(cur.hostname)) {
        return NextResponse.json({ error: "That address is not allowed" }, { status: 400 });
      }
      res = await fetch(cur, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(8000),
        headers: { "user-agent": "Mozilla/5.0 (compatible; EmbedCheck/1.0)" },
      });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        res.body?.cancel();
        cur = new URL(loc, cur);
        continue;
      }
      break;
    }
    if (!res) return NextResponse.json({ status: "unknown", detail: "No response." });
    res.body?.cancel();

    const xfo = (res.headers.get("x-frame-options") ?? "").toLowerCase();
    const csp = res.headers.get("content-security-policy") ?? "";
    const directives = [...csp.matchAll(/frame-ancestors([^;,]*)/gi)].map((m) =>
      m[1].trim().split(/\s+/).filter(Boolean)
    );
    const restrictive = directives.find((t) => !t.includes("*") && !t.includes("https:"));

    if (xfo.includes("deny") || xfo.includes("sameorigin")) {
      return NextResponse.json({
        status: "blocked",
        detail: `This site forbids embedding (X-Frame-Options: ${xfo}). Use "open in a new page".`,
        httpStatus: res.status,
      });
    }
    if (restrictive) {
      const onlyNone = restrictive.every((t) => t === "'none'" || t === "'self'");
      return NextResponse.json({
        status: onlyNone ? "blocked" : "restricted",
        detail: onlyNone
          ? 'This site forbids embedding (frame-ancestors). Use "open in a new page".'
          : `Embedding is limited to: ${restrictive.join(" ")}. It only works if your own domain is on that list.`,
        httpStatus: res.status,
      });
    }
    if (res.status >= 400) {
      return NextResponse.json({
        status: "unknown",
        detail: `The site answered with status ${res.status} to our check. Try the preview below.`,
        httpStatus: res.status,
      });
    }
    return NextResponse.json({
      status: "ok",
      detail: "No embedding block found in the site's headers. Confirm with the preview below.",
      httpStatus: res.status,
    });
  } catch (e: any) {
    return NextResponse.json({
      status: "unknown",
      detail: `Could not reach the site (${e?.name === "TimeoutError" ? "timed out" : e?.message ?? "error"}). Try the preview below.`,
    });
  }
}
