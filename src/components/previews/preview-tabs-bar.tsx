"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ArrowUpRight, Code2, X } from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import { cn } from "@/lib/cn";
import { CodePanel } from "@/components/playground/code-panel";
import { WipTag } from "@/components/shell/wip-tag";

type Tab = { slug: string; title: string; tag?: string };

/**
 * The component tabs on the Previews page. They stay pinned to the top while
 * the demos scroll underneath, with a "Get code" button that opens the active
 * component's code (every export format, with copy and download) in a modal.
 */
export function PreviewTabsBar({ items, slug }: { items: Tab[]; slug: string }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    // The bar sits under the 48px mobile top bar below lg, at the very top above it.
    const offset = window.matchMedia("(min-width: 1024px)").matches ? 0 : 48;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: `-${offset + 1}px 0px 0px 0px` });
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
        <nav aria-label="Components" className="-mx-1 min-w-0 overflow-x-auto px-1">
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
                    active ? "bg-ink font-medium text-white" : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  {i.title}
                  {i.tag && !active && <WipTag>{i.tag}</WipTag>}
                  {i.tag && active && <span className="text-[11px] font-medium text-white/60">{i.tag}</span>}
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

function CodeDialog({ slug }: { slug: string }) {
  const def = COMPONENTS[slug];
  const [open, setOpen] = useState(false);
  // Only build the code once the modal is opened.
  const tabs = useMemo(() => (open && def ? def.getCode(def.defaults) : null), [open, def]);
  if (!def) return null;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          data-get-code
          aria-label="Get code"
          className="inline-flex h-9 flex-none items-center gap-2 rounded-lg bg-ink px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-ink/85 focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:outline-none"
        >
          <Code2 size={15} />
          <span className="hidden sm:inline">Get code</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-[rgb(16_24_40/0.32)] backdrop-blur-[2px]" />
        <Dialog.Content
          data-code-dialog
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-[80] flex max-h-[min(86dvh,820px)] w-[min(960px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_24px_48px_-12px_rgb(16_24_40/0.25)] focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="text-[17px] font-semibold tracking-[-0.01em]">{def.name} code</Dialog.Title>
              <p className="mt-1 text-[13px] text-muted">
                View the code in each format, then copy a file or download the whole component. This is the default
                setup;{" "}
                <Link
                  href={`/components/${slug}`}
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-0.5 font-medium text-ink underline decoration-line underline-offset-2 hover:decoration-ink"
                >
                  customise it in the playground
                  <ArrowUpRight size={13} />
                </Link>
              </p>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="grid h-8 w-8 flex-none place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
            >
              <X size={16} />
            </Dialog.Close>
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-auto px-5 pb-5">
            {tabs && <CodePanel tabs={tabs} componentSlug={slug} />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
