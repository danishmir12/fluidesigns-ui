import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { levelSections } from "@/registry/navigation";
import { LEVEL_META } from "@/components/nav/level-index";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Overview" };

/**
 * Overview: the library as a system. Atoms combine into molecules, molecules
 * into pages; every item links to its playground.
 */
export default function Overview() {
  const sections = levelSections();
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-12 px-5 py-12 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="text-[12.5px] font-medium text-subtle">Fluidesigns UI</div>
        <h1 className="mt-3 text-[34px] leading-[1.1] font-semibold tracking-[-0.03em]">
          Small parts, <span className="text-accent">whole screens.</span>
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-muted">
          The library is built the way interfaces are: atoms like text, buttons and charts combine into molecules like the
          data table and the metric card, and molecules come together as full pages. Open anything to customise it and
          take the code.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/pages/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            See the dashboard <ArrowRight size={14} />
          </Link>
          <Link
            href="/previews"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium transition-colors hover:bg-surface-2"
          >
            <Play size={13} /> Watch previews
          </Link>
        </div>
      </header>

      <section aria-label="Levels" data-system-map className="grid gap-3 lg:grid-cols-3">
        {sections.map((section, si) => {
          const meta = LEVEL_META[section.base];
          const ready = section.items.filter((i) => i.status === "ready");
          return (
            <div key={section.base} className="relative flex flex-col rounded-2xl border border-line bg-surface p-5">
              {si < sections.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-1/2 -right-[19px] z-10 hidden h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-line bg-canvas text-subtle lg:grid"
                >
                  <ArrowRight size={13} />
                </span>
              )}
              <div className="flex items-center justify-between">
                <span className={cn("font-mono text-[11.5px] tracking-[0.08em]", meta.accent)}>{meta.step}</span>
                <span className="text-[12px] text-subtle">
                  {ready.length} ready · {section.items.length - ready.length} planned
                </span>
              </div>
              <h2 className="mt-3 text-[18px] font-semibold tracking-[-0.015em]">
                <Link href={section.base} className="hover:text-accent">
                  {section.title}
                </Link>
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-muted">{section.description}</p>
              <ul className="mt-5 flex flex-col gap-px">
                {section.items.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`${section.base}/${item.slug}`}
                      className={cn(
                        "group flex h-9 items-center justify-between rounded-lg px-2.5 text-[13.5px] transition-colors hover:bg-surface-2",
                        item.status === "planned" ? "text-subtle" : "text-ink-2 hover:text-ink",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={cn("h-1.5 w-1.5 rounded-full", item.status === "planned" ? "bg-line-strong" : meta.soft)} aria-hidden />
                        {item.title}
                      </span>
                      {item.status === "planned" ? (
                        <span className="text-[11px] text-faint">Soon</span>
                      ) : (
                        <ArrowRight size={13} className="text-faint opacity-0 transition-all group-hover:translate-x-0.5 group-hover:text-muted group-hover:opacity-100" />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
