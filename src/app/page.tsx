import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { allComponents, allScreens, hrefFor } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";

export const metadata: Metadata = { title: { absolute: "Fluidesigns UI" } };

/** Home components: one from each part of the library. */
const PICKS = ["spend-forecast", "run-steps", "label-timeline", "residency-map", "traffic-split", "role-matrix"];

export default function Home() {
  const components = allComponents();
  const screens = allScreens();
  return (
    <main className="mx-auto w-full max-w-[1096px] px-5 pb-24 md:px-10">
      <header className="flex flex-col items-center pt-24 pb-20 text-center md:pt-36 md:pb-28">
        <h1 className="text-[40px] leading-[1.08] font-medium tracking-[-0.04em] text-balance md:text-[56px]">Screens for AI products</h1>
        <p className="mt-4 max-w-[520px] text-[16px] leading-6 text-pretty text-muted">
          React components for labelling data, running models, watching spend and working with agents.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link href="/components" className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-medium text-white transition-colors hover:bg-ink-2">
            Browse components
          </Link>
          <Link href="/screens" className="inline-flex h-10 items-center rounded-full bg-surface-3/70 px-5 text-[14px] font-medium transition-colors hover:bg-surface-3">
            See screens
          </Link>
        </div>
      </header>

      <HomeSection title="Components" href="/components" all={`All ${components.length}`}>
        <CardGrid>
          {PICKS.map((slug) => {
            const item = components.find((c) => c.item.slug === slug)!.item;
            return <LibraryCard key={slug} slug={slug} title={item.title} summary={item.summary} href={hrefFor(slug)!} />;
          })}
        </CardGrid>
      </HomeSection>
      <HomeSection title="Screens" href="/screens" all={`All ${screens.length}`}>
        <CardGrid screens>
          {screens.map(({ item }) => (
            <LibraryCard key={item.slug} screen slug={item.slug} title={item.title} summary={item.summary} href={hrefFor(item.slug)!} />
          ))}
        </CardGrid>
      </HomeSection>
    </main>
  );
}

function HomeSection({ title, href, all, children }: { title: string; href: string; all: string; children: React.ReactNode }) {
  return (
    <section data-home={title.toLowerCase()} className="mt-16 first-of-type:mt-0">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-[20px] leading-6 font-semibold tracking-[-0.02em]">{title}</h2>
        <Link href={href} className="inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink">
          {all} <ArrowRight size={13} />
        </Link>
      </div>
      {children}
    </section>
  );
}
