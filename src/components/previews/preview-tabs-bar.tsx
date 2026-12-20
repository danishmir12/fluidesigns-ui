"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { CodeDialog } from "@/components/previews/code-dialog";
import { WipTag } from "@/components/shell/wip-tag";

type Tab = { slug: string; title: string; tag?: string };

/**
 * The component tabs on the Previews page. They stay pinned to the top while
 * the demos scroll underneath, with a "Get code" button that opens the active
 * component's code (every export format, with copy and download) in a modal.
 */
export function PreviewTabsBar({
  items,
  slug,
}: {
  items: Tab[];
  slug: string;
}) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    // The bar sits under the 48px mobile top bar below lg, at the very top above it.
    const offset = window.matchMedia("(min-width: 1024px)").matches ? 0 : 48;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), {
      rootMargin: `-${offset + 1}px 0px 0px 0px`,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden className="-mb-10 h-px" />
      <div
        data-preview-bar
        data-stuck={stuck || undefined}
        className={cn(
          "sticky top-12 z-20 -mx-5 flex items-center justify-between gap-3 border-b px-5 py-2.5 transition-[background-color,border-color,box-shadow] md:-mx-8 md:px-8 lg:top-0 lg:-mx-10 lg:px-10",
          stuck
            ? "border-line bg-canvas/90 shadow-[0_1px_2px_rgb(16_24_40/0.04)] backdrop-blur"
            : "border-transparent bg-transparent",
        )}
      >
        <nav
          aria-label="Components"
          className="-mx-1 min-w-0 overflow-x-auto px-1"
        >
          <div className="inline-flex gap-1 rounded-lg border border-line bg-surface p-1">
            {items.map((i) => {
              const active = i.slug === slug;
              return (
                <Link
                  key={i.slug}
                  href={`/previews/${i.slug}`}
                  aria-current={active ? "page" : undefined}
                  data-preview-tab={i.slug}
                  className={cn(
                    "inline-flex h-8 items-center gap-2 rounded-md px-3 text-[13px] whitespace-nowrap transition-colors",
                    active
                      ? "bg-ink font-medium text-white"
                      : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  {i.title}
                  {i.tag && !active && <WipTag>{i.tag}</WipTag>}
                  {i.tag && active && (
                    <span className="text-[11px] font-medium text-white/60">
                      {i.tag}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
        <CodeDialog slug={slug} />
      </div>
    </>
  );
}
