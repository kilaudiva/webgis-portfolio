"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import MapViewer from "@/components/MapViewer";
import Legend from "@/components/Legend";
import type { MapLayer, StoryChapter } from "@/lib/types";

export default function StoryMap({
  layers,
  chapters,
}: {
  layers: MapLayer[];
  chapters: StoryChapter[];
}) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.idx));
        });
      },
      { rootMargin: "-50% 0px -40% 0px", threshold: 0 }
    );
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [chapters.length]);

  const chapter = chapters[active];

  // keep camera object stable between renders of the same chapter
  const camera = useMemo(
    () => chapters[active]?.camera_state ?? undefined,
    [chapters, active]
  );
  const visibleIds = useMemo(() => {
    const ids = chapters[active]?.active_layer_ids ?? [];
    return ids.length ? ids : undefined;
  }, [chapters, active]);

  return (
    <div className="grid md:grid-cols-2">
      <div className="sticky top-0 z-10 h-[45vh] md:order-2 md:h-screen">
        <MapViewer
          layers={layers}
          camera={camera ?? chapters[0]?.camera_state ?? undefined}
          visibleLayerIds={visibleIds}
        />
        <Legend layers={layers} visibleIds={visibleIds} />
      </div>

      <div className="md:order-1">
        {chapters.map((c, i) => (
          <section
            key={c.id}
            data-idx={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="flex min-h-[70vh] items-center px-5 py-10 md:min-h-screen md:px-10"
          >
            <div
              className={`w-full rounded-xl bg-white p-5 shadow transition-opacity ${
                i === active ? "opacity-100" : "opacity-60"
              }`}
            >
              {c.heading && <h2 className="text-xl font-bold">{c.heading}</h2>}
              <div className="md mt-2 text-slate-700">
                <ReactMarkdown>{c.body_markdown ?? ""}</ReactMarkdown>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
