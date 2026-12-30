import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PARTS, SCREENS, hrefFor } from "@/registry/navigation";
import { LiveComponent } from "@/components/library/live-component";
import { CardGrid, LibraryCard } from "@/components/library/thumb";

export const metadata: Metadata = { title: { absolute: "Fluidesigns UI" } };

export default function Home() {
  const [lead, ...rest] = PARTS;
  return (
    <main className="mx-auto w-full max-w-[1096px] px-5 pb-24 md:px-10">
      <header className="pt-16 pb-10 md:pt-24 md:pb-14">
        <h1 className="max-w-[640px] text-[34px] leading-[1.1] font-medium tracking-[-0.035em] text-balance md:text-[48px]">Components for labelling data and checking the labels</h1>
        <p className="mt-4 max-w-[520px] text-[16px] leading-6 text-pretty text-muted">React components for teams that train AI. Try them here, change how they look and copy the code.</p>
      </header>

      <section data-home="lead" aria-labelledby="lead-title">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="lead-title" className="text-[20px] leading-6 font-semibold tracking-[-0.02em]">
            {lead.title}
          </h2>
          <Link href={hrefFor(lead.slug)} className="inline-flex flex-none items-center gap-1 text-[13px] text-muted transition-colors hover:text-ink">
            Options and code <ArrowRight size={13} />
          </Link>
        </div>
        <LiveComponent slug={lead.slug} />
      </section>

      <section data-home="components" aria-labelledby="more-title" className="mt-16">
        <h2 id="more-title" className="mb-4 text-[20px] leading-6 font-semibold tracking-[-0.02em]">
          More components
        </h2>
        <CardGrid columns={2}>
          {rest.map((item) => (
            <LibraryCard key={item.slug} {...item} href={hrefFor(item.slug)} />
          ))}
        </CardGrid>
      </section>

      <section data-home="screens" aria-labelledby="screens-title" className="mt-16">
        <h2 id="screens-title" className="mb-4 text-[20px] leading-6 font-semibold tracking-[-0.02em]">
          Screens
        </h2>
        <CardGrid columns={2}>
          {SCREENS.map((item) => (
            <LibraryCard key={item.slug} {...item} href={hrefFor(item.slug)} />
          ))}
        </CardGrid>
      </section>
    </main>
  );
}
