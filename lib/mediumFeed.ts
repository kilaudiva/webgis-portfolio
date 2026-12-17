// Reads an article from Medium's public RSS feed (latest 10 posts; member-only posts are previews)

export function decodeEntities(s: string) {
  const named: Record<string, string> = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…",
    mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] !== "#") return named[e.toLowerCase()] ?? m;
    const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });
}

/** Feed address and post id for a Medium link, or null if it is not one */
export function mediumSource(link: string) {
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "medium.com" && !host.endsWith(".medium.com")) return null;
  const parts = u.pathname.split("/").filter(Boolean);
  const id = parts[parts.length - 1]?.match(/(?:^|-)([0-9a-f]{10,12})$/i)?.[1];
  const owner = host === "medium.com" ? (parts.length > 1 && parts[0] !== "p" ? parts[0] : "") : `@${host.split(".")[0]}`;
  return id && owner ? { id, feed: `https://medium.com/feed/${owner}` } : null;
}

const attr = (tag: string, name: string) => decodeEntities(tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1] ?? "");
const webUrl = (u: string) => (/^https?:\/\//i.test(u) ? u.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\s/g, "%20") : "");
const escapeMd = (s: string) => s.replace(/[\\`*_[\]<>]/g, "\\$&");
const plain = (html: string) => decodeEntities(html.replace(/<[^>]+>/g, "")).trim();
const wrap = (text: string, mark: string) => {
  const t = text.trim();
  return t ? `${/^\s/.test(text) ? " " : ""}${mark}${t}${mark}${/\s$/.test(text) ? " " : ""}` : text;
};

export function htmlToMarkdown(html: string) {
  const code: string[] = [];
  const out: string[] = [""]; // a stack: links and emphasis collect their own text
  const links: string[] = [];
  const lists: { ordered: boolean; n: number }[] = [];
  let quote = false;
  const add = (s: string) => (out[out.length - 1] += s);
  const block = () => add(quote ? "\n\n> " : "\n\n");

  const source = html.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, inner) => {
    code.push(decodeEntities(inner.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")));
    return `<codeblock ${code.length - 1}>`;
  });

  for (const token of source.split(/(<[^>]*>)/)) {
    const tag = token.match(/^<\s*(\/?)\s*([a-z0-9]+)/i);
    if (!tag) {
      if (!token.startsWith("<")) add(escapeMd(decodeEntities(token.replace(/\s+/g, " "))));
      continue;
    }
    const close = tag[1] === "/";
    const name = tag[2].toLowerCase();
    if (name === "codeblock") add(`\n\n\`\`\`\`\n${code[Number(token.match(/\d+/)![0])]}\n\`\`\`\`\n\n`);
    else if (/^h[1-6]$/.test(name)) {
      block();
      if (!close) add(Number(name[1]) <= 3 ? "## " : "### ");
    } else if (name === "p" || name === "figure") block();
    else if (name === "blockquote") {
      quote = !close;
      block();
    } else if (name === "br") add(quote ? "  \n> " : "  \n");
    else if (name === "hr") add("\n\n---\n\n");
    else if (name === "ul" || name === "ol") {
      if (close) lists.pop();
      else lists.push({ ordered: name === "ol", n: 0 });
      add("\n\n");
    } else if (name === "li" && !close) {
      const list = lists[lists.length - 1];
      add(`\n${list?.ordered ? `${++list.n}.` : "-"} `);
    } else if (name === "img") {
      const src = webUrl(attr(token, "src"));
      if (src && !src.includes("/_/stat")) add(`\n\n![${escapeMd(attr(token, "alt"))}](${src})\n\n`);
    } else if (["a", "strong", "b", "em", "i", "figcaption"].includes(name)) {
      if (!close) {
        if (name === "a") links.push(webUrl(attr(token, "href")));
        out.push("");
      } else if (out.length > 1) {
        const text = out.pop()!;
        if (name === "a") {
          const href = links.pop();
          add(href && text.trim() ? `[${text}](${href})` : text);
        } else if (name === "figcaption") add(`\n\n${wrap(text, "*").trim()}\n\n`);
        else add(wrap(text, name === "strong" || name === "b" ? "**" : "*"));
      }
    }
  }
  return out.join("").replace(/\n{3,}/g, "\n\n").trim();
}

export function readMediumItem(xml: string, id: string) {
  const item = (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).find((i) =>
    new RegExp(`<(guid|link)[^>]*>[^<]*[-/]${id}(?![0-9a-f])`, "i").test(i)
  );
  if (!item) return null;
  const tag = (name: string) => {
    const v = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] ?? "";
    const cdata = v.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/)?.[1];
    return cdata ?? decodeEntities(v);
  };

  const content = tag("content:encoded");
  const preview = !content || />\s*Continue reading on/i.test(content);
  const html = content || tag("description");
  const coverUrl = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => webUrl(attr(m[0], "src"))).find((s) => s && !s.includes("/_/stat")) ?? "";
  const firstParagraph = plain(html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");

  let body = preview ? "" : htmlToMarkdown(content);
  // the cover is already shown above the text, so drop it if the article starts with it
  const opening = body.indexOf(`](${coverUrl})`);
  if (coverUrl && body.startsWith("![") && opening > 0) body = body.slice(opening + coverUrl.length + 3).trim();

  return {
    title: plain(tag("title")),
    subtitle: firstParagraph.length > 180 ? `${firstParagraph.slice(0, 177)}…` : firstParagraph,
    coverUrl,
    body,
    preview,
  };
}
