import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LIBRARY, findComponent, hrefFor } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { DocSection } from "@/components/library/ui";

/** Components / Name. */
export function Breadcrumb({ slug }: { slug: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
      <Link href="/components" className="rounded-md transition-colors hover:text-ink">
        Components
      </Link>
      <ChevronRight size={12} className="text-faint" aria-hidden />
      <span className="text-ink" aria-current="page">
        {findComponent(slug)?.title}
      </span>
    </nav>
  );
}

/** The next two components, wrapping round at the end of the list. */
export function Related({ slug }: { slug: string }) {
  const at = LIBRARY.findIndex((i) => i.slug === slug);
  const next = [1, 2].map((n) => LIBRARY[(at + n) % LIBRARY.length]);
  return (
    <DocSection id="related" title="More components">
      <div data-related>
        <CardGrid columns={2}>
          {next.map((i) => (
            <LibraryCard key={i.slug} {...i} href={hrefFor(i.slug)} />
          ))}
        </CardGrid>
      </div>
    </DocSection>
  );
}
