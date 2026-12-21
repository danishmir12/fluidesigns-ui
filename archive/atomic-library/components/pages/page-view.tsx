"use client";

import { useMemo, useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { PAGES, pageCode } from "@/registry/pages";
import { CodePanel } from "@/components/playground/code-panel";
import { Breadcrumb, PrevNext, Relations } from "@/components/nav/relations";
import { cn } from "@/lib/cn";

const VIEWPORTS = [
  { id: "desktop", label: "Desktop", width: null, icon: Monitor },
  { id: "tablet", label: "Tablet", width: 820, icon: Tablet },
  { id: "mobile", label: "Mobile", width: 390, icon: Smartphone },
] as const;

/** A page template: live, resizable preview plus the code that builds it. */
export function PageView({ slug }: { slug: string }) {
  const page = PAGES[slug];
  const [viewport, setViewport] = useState<(typeof VIEWPORTS)[number]["id"]>("desktop");
  const tabs = useMemo(() => pageCode(page), [page]);
  const width = VIEWPORTS.find((v) => v.id === viewport)!.width;
  const Page = page.Component;

  return (
    <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-10 px-5 py-8 md:px-8 lg:px-10">
      <header className="flex flex-col gap-3">
        <Breadcrumb slug={slug} />
        <div className="max-w-3xl">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{page.name}</h1>
          <p className="mt-2 text-[14px] leading-6 text-muted">{page.description}</p>
        </div>
        <div className="mt-1">
          <Relations slug={slug} />
        </div>
      </header>

      <section className="flex flex-col gap-3" aria-label="Live page">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Live page</h2>
          <div role="group" aria-label="Viewport" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
            {VIEWPORTS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={viewport === v.id}
                data-viewport={v.id}
                onClick={() => setViewport(v.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] transition-colors",
                  viewport === v.id ? "bg-surface-3 font-medium text-ink" : "text-muted hover:text-ink",
                )}
              >
                <v.icon size={13} aria-hidden />
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div data-page-stage className="overflow-hidden rounded-xl border border-line bg-surface-2 p-3 md:p-4">
          <div
            data-page-frame
            className="mx-auto overflow-hidden rounded-lg shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_20px_60px_rgb(0_0_0/0.35)] transition-[max-width] duration-300 ease-out"
            style={{ maxWidth: width ?? "100%" }}
          >
            <Page />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-label="Code">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Code</h2>
          <p className="hidden text-[12.5px] text-subtle sm:block">The page file imports each component from the library.</p>
        </div>
        <CodePanel tabs={tabs} componentSlug={slug} />
      </section>

      <PrevNext slug={slug} />
    </div>
  );
}
