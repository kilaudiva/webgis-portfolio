import Link from "next/link";
import type { Project } from "@/lib/types";

export default function ExternalApp({ project: p }: { project: Project }) {
  const url = p.external_url ?? "";
  const embed = p.embed_mode !== "link";

  return (
    <>
      <header className="flex h-16 items-center gap-3 border-b bg-white px-4">
        <Link href="/" className="shrink-0 text-sm text-blue-600">&larr; All projects</Link>
        <h1 className="min-w-0 flex-1 truncate font-semibold">{p.title}</h1>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 rounded bg-slate-900 px-3 py-1.5 text-sm text-white"
        >
          Open in new page &#8599;
        </a>
      </header>

      {embed ? (
        <>
          <iframe
            src={url}
            title={p.title}
            className="block h-[calc(100vh-4rem-2rem)] w-full border-0 bg-white"
            allow="fullscreen; geolocation"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads allow-modals"
            loading="lazy"
          />
          <p className="flex h-8 items-center justify-center bg-slate-100 px-3 text-xs text-slate-500">
            Blank or not loading? The app may not allow embedding. Use &ldquo;Open in new page&rdquo;.
          </p>
        </>
      ) : (
        <div className="mx-auto mt-16 max-w-md rounded-xl bg-white p-6 text-center shadow">
          <h2 className="text-lg font-semibold">{p.title}</h2>
          {p.summary && <p className="mt-2 text-sm text-slate-600">{p.summary}</p>}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
          >
            Open the app &#8599;
          </a>
        </div>
      )}
    </>
  );
}
