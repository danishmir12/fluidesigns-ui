import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { LAYER_COLOR, layerSections, topLevel } from "@/registry/navigation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Overview" };

/**
 * Overview: the AI screen library, one column per layer of the AI stack. Each
 * screen type links to its playground once built, or to its brief until then.
 */
export default function Overview() {
  const sections = layerSections();
  const total = sections.reduce((n, s) => n + topLevel(s).length, 0);
  const built = sections.flatMap((s) => topLevel(s).filter((i) => i.status === "ready").map((i) => ({ ...i, href: `${s.base}/${i.slug}` })));
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-5 py-12 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="text-[12.5px] font-medium text-subtle">Fluidesigns UI · AI screen library</div>
        <h1 className="mt-3 text-[34px] leading-[1.1] font-semibold tracking-[-0.03em]">
          The screens AI companies <span className="text-accent">can&apos;t find anywhere else.</span>
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-muted">
          Data provenance, deployment inside a client&apos;s own walls, evaluation and human approval. {total} screen types
          across four layers of the AI stack, built one at a time. Open a screen to customise it and take the code.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {built[0] && (
            <Link
              href={built[0].href}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Open {built[0].title} <ArrowRight size={14} />
            </Link>
          )}
          <Link
            href="/previews"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium transition-colors hover:bg-surface-2"
          >
            <Play size={13} /> Watch previews
          </Link>
        </div>
      </header>

      <section aria-label="Layers" data-system-map className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {sections.map((section, si) => {
          const color = LAYER_COLOR[section.base];
          const ready = topLevel(section).filter((i) => i.status === "ready");
          return (
            <div key={section.base} className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5">
              <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: color }} />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11.5px] tracking-[0.08em]" style={{ color }}>
                  0{si + 1}
                </span>
                <span className="text-[12px] text-subtle">
                  {ready.length} built · {topLevel(section).length - ready.length} to come
                </span>
              </div>
              <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.015em]">
                <Link href={section.base} className="hover:text-accent">
                  {section.title}
                </Link>
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-muted">{section.description}</p>
              <ul className="mt-5 flex flex-col gap-px">
                {topLevel(section).map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`${section.base}/${item.slug}`}
                      className={cn(
                        "group flex min-h-9 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] transition-colors hover:bg-surface-2",
                        item.status === "planned" ? "text-subtle" : "bg-surface-2 font-medium text-ink",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="h-1.5 w-1.5 flex-none rounded-full" style={{ background: item.status === "planned" ? "var(--color-line-strong)" : color }} aria-hidden />
                        {item.title}
                      </span>
                      {item.status === "planned" ? (
                        <span className="text-[11px] text-faint">Soon</span>
                      ) : (
                        <ArrowRight size={13} className="text-muted transition-transform group-hover:translate-x-0.5" />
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
