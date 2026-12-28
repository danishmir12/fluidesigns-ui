"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { COMPONENTS } from "@/registry/components";
import { EXAMPLES } from "@/components/kit/examples";
import type { ComponentDefinition, Config } from "@/registry/types";
import { cn } from "@/lib/cn";

const noop = () => {};

/** The live component (or a screen's example), small and out of reach of the pointer and keyboard. Mounts when it is near the viewport. */
function Thumb({ slug, screen }: { slug: string; screen: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const def = COMPONENTS[slug] as ComponentDefinition<Config> | undefined;
  const Example = EXAMPLES[slug]?.Screen;
  return (
    <div
      ref={ref}
      inert
      aria-hidden
      className={cn("fd-stage pointer-events-none relative flex justify-center overflow-hidden", screen ? "h-[264px] items-start pt-6" : "h-[232px] [align-items:safe_center] py-7")}
    >
      {near &&
        (screen && Example ? (
          <div style={{ width: 1180, zoom: 0.39 }} className="flex-none">
            <Example />
          </div>
        ) : def ? (
          <div style={{ width: 560, zoom: 0.52 }} className="fd-center flex-none">
            <def.Preview config={def.defaults} setConfig={noop} />
          </div>
        ) : null)}
      <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#fafafa] to-transparent" />
    </div>
  );
}

/** A card that shows the real component above its name. */
export function LibraryCard({ slug, title, summary, href, screen = false }: { slug: string; title: string; summary: string; href: string; screen?: boolean }) {
  return (
    <article data-card={slug} className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-line-strong">
      <Thumb slug={slug} screen={screen} />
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

export function CardGrid({ children, screens }: { children: React.ReactNode; screens?: boolean }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", !screens && "xl:grid-cols-3")}>{children}</div>;
}
