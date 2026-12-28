"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { COMPONENTS } from "@/registry/components";
import { cn } from "@/lib/cn";

const noop = () => {};
/** Width the component is laid out at before it is scaled to the card. */
const LAYOUT_WIDTH = 620;

/** The live component, small and out of reach of the pointer and keyboard. Mounts when it is near the viewport. */
function Thumb({ slug }: { slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  /** Width of the card when it came near the viewport; 0 until then. */
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setWidth(e.boundingClientRect.width);
        io.disconnect();
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const def = COMPONENTS[slug];
  return (
    <div ref={ref} inert aria-hidden className="fd-stage pointer-events-none relative flex h-[280px] justify-center overflow-hidden [align-items:safe_center] py-7">
      {width > 0 && (
        <div style={{ width: LAYOUT_WIDTH, zoom: (width * 0.86) / LAYOUT_WIDTH }} className="fd-center flex-none">
          <def.Preview config={def.defaults} setConfig={noop} />
        </div>
      )}
      <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#fafafa] to-transparent" />
    </div>
  );
}

/** A card that shows the real component above its name. */
export function LibraryCard({ slug, title, summary, href, wide = false }: { slug: string; title: string; summary: string; href: string; wide?: boolean }) {
  return (
    <article data-card={slug} className={cn("group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-line-strong", wide && "sm:col-span-2")}>
      <Thumb slug={slug} />
      <div className="border-t border-line px-4 py-3">
        <h3 className="text-[13px] font-medium">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-xl">
            {title}
          </Link>
        </h3>
        <p className="mt-0.5 truncate text-[13px] text-muted" title={summary}>
          {summary}
        </p>
      </div>
    </article>
  );
}

export function CardGrid({ children, columns }: { children: React.ReactNode; columns: 2 | 3 }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", columns === 3 && "xl:grid-cols-3")}>{children}</div>;
}
