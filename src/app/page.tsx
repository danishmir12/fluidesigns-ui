import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { LAYER_COLOR, childrenOf, layerSections, topLevel } from "@/registry/navigation";

export const metadata: Metadata = { title: { absolute: "Fluidesigns UI" } };

/** Home: every built kit, grouped by layer, with links to its components. */
export default function Home() {
  const sections = layerSections();
  const first = sections.flatMap((s) => topLevel(s).map((i) => ({ title: i.title, href: `${s.base}/${i.slug}` })))[0];
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-5 py-12 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="text-[12.5px] font-medium text-subtle">Fluidesigns UI · AI screen library</div>
        <h1 className="mt-3 text-[34px] leading-[1.1] font-semibold tracking-[-0.03em]">
          The screens AI companies <span className="text-accent">can&apos;t find anywhere else.</span>
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-muted">
          Each kit is a set of components that make up one screen. Open a component to customise it, then take the code.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {first && (
            <Link
              href={first.href}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-[13px] font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Open {first.title} <ArrowRight size={14} />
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

      <div data-system-map className="flex flex-col gap-10">
        {sections.map((section) => (
          <section key={section.base} aria-label={section.title} className="flex flex-col gap-4">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.015em]">
                <Link href={section.base} className="inline-flex items-center gap-2.5 hover:text-accent">
                  <span className="h-2 w-2 flex-none rounded-full" style={{ background: LAYER_COLOR[section.base] }} aria-hidden />
                  {section.title}
                </Link>
              </h2>
              <p className="mt-1 text-[13.5px] text-muted">{section.description}</p>
            </div>
            {topLevel(section).map((item) => (
              <article key={item.slug} data-home-kit={item.slug} className="grid gap-6 rounded-2xl border border-line bg-surface p-5 shadow-xs md:p-6 lg:grid-cols-[280px_1fr] lg:gap-10">
                <div className="flex flex-col items-start">
                  <h3 className="text-[17px] font-semibold tracking-[-0.015em]">{item.title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-6 text-muted">{item.summary}</p>
                  <Link href={`${section.base}/${item.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:text-accent-hover">
                    Open the kit <ArrowRight size={13} />
                  </Link>
                </div>
                <ul className="-mx-3 grid content-start gap-1 sm:grid-cols-2 lg:-my-2.5">
                  {childrenOf(section, item.slug).map((kid) => (
                    <li key={kid.slug}>
                      <Link href={`${section.base}/${kid.slug}`} className="flex h-full flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface-2">
                        <span className="text-[13.5px] font-medium">{kid.title}</span>
                        <span className="text-[12.5px] leading-5 text-muted">{kid.summary}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
