import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NAVIGATION, childrenOf, findAnyItem, hrefFor, siblingsOf, type NavSection } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { DocSection } from "@/components/library/ui";

const crumbLink = "rounded-md transition-colors hover:text-ink";

/** Components / Category / Name, or Screens / Name. */
export function Breadcrumb({ slug, base }: { slug?: string; base?: NavSection["base"] }) {
  const found = slug ? findAnyItem(slug) : undefined;
  const section = found?.section ?? NAVIGATION.find((s) => s.base === base);
  if (!section) return null;
  const screen = found && !found.item.parent;
  const trail = [
    screen ? { href: "/screens", label: "Screens" } : { href: "/components", label: "Components" },
    ...(found ? [{ href: section.base as string, label: section.title }] : []),
  ];
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
      {trail.map((t) => (
        <span key={t.href} className="inline-flex items-center gap-1.5">
          <Link href={t.href} className={crumbLink}>
            {t.label}
          </Link>
          <ChevronRight size={12} className="text-faint" aria-hidden />
        </span>
      ))}
      <span className="text-ink" aria-current="page">
        {found?.item.title ?? section.title}
      </span>
    </nav>
  );
}

/** Related: the screen a component belongs to and the other components in it. */
export function Related({ slug }: { slug: string }) {
  const found = findAnyItem(slug);
  const parent = found?.item.parent ? findAnyItem(found.item.parent) : undefined;
  if (!found || !parent) return null;
  const { prev, next } = siblingsOf(slug);
  const near = childrenOf(found.section, parent.item.slug).filter((i) => i.slug !== slug);
  // The neighbours first, then the rest of the same screen: three in total, next to the screen itself.
  const picks = [prev?.item, next?.item, ...near].filter((i, n, all) => i && all.indexOf(i) === n).slice(0, 3) as typeof near;
  return (
    <DocSection id="related" title="Related">
      <div data-related>
        <CardGrid screens>
          <LibraryCard screen slug={parent.item.slug} title={`${parent.item.title} screen`} summary={parent.item.summary} href={hrefFor(parent.item.slug)!} />
          {picks.map((i) => (
            <LibraryCard key={i.slug} slug={i.slug} title={i.title} summary={i.summary} href={hrefFor(i.slug)!} />
          ))}
        </CardGrid>
      </div>
    </DocSection>
  );
}
