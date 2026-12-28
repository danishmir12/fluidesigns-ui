import Link from "next/link";
import { allComponents, allScreens, categoryId, hrefFor, layerSections, type NavSection } from "@/registry/navigation";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { PageColumn, PageHeader } from "@/components/library/ui";
import { Breadcrumb } from "@/components/nav/relations";
import { cn } from "@/lib/cn";

/** Links to every category; the current one is marked. */
function CategoryTabs({ current }: { current?: string }) {
  const tabs = [{ href: "/components", label: "All" }, ...layerSections().map((s) => ({ href: s.base as string, label: s.title }))];
  return (
    <nav aria-label="Categories" className="mt-6 -ml-1 flex flex-wrap gap-1">
      {tabs.map((t) => {
        const active = (current ?? "/components") === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn("inline-flex h-[30px] items-center rounded-full px-3 text-[13px] transition-colors", active ? "bg-surface-3 font-medium text-ink" : "text-muted hover:bg-surface-2 hover:text-ink")}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ComponentsIndex() {
  const items = allComponents();
  return (
    <PageColumn wide>
      <PageHeader title="Components" lead={`${items.length} React components for AI products. Open one to try it, change it and copy the code.`} />
      <CategoryTabs />
      <div data-library="components" className="mt-6">
        <CardGrid>
          {items.map(({ item }) => (
            <LibraryCard key={item.slug} slug={item.slug} title={item.title} summary={item.summary} href={hrefFor(item.slug)!} />
          ))}
        </CardGrid>
      </div>
    </PageColumn>
  );
}

export function ScreensIndex() {
  const items = allScreens();
  return (
    <PageColumn wide>
      <PageHeader title="Screens" lead={`${items.length} example screens, each put together from components in the library.`} />
      <div data-library="screens" className="mt-8">
        <CardGrid screens>
          {items.map(({ item }) => (
            <LibraryCard key={item.slug} screen slug={item.slug} title={item.title} summary={item.summary} href={hrefFor(item.slug)!} />
          ))}
        </CardGrid>
      </div>
    </PageColumn>
  );
}

export function CategoryIndex({ section }: { section: NavSection }) {
  const screens = allScreens().filter((s) => s.section.base === section.base);
  const components = allComponents().filter((s) => s.section.base === section.base);
  return (
    <PageColumn wide>
      <Breadcrumb base={section.base} />
      <PageHeader title={section.title} lead={section.description} />
      <CategoryTabs current={section.base} />
      <div data-category={categoryId(section.base)} className="mt-6 flex flex-col gap-12">
        <CardGrid>
          {components.map(({ item }) => (
            <LibraryCard key={item.slug} slug={item.slug} title={item.title} summary={item.summary} href={hrefFor(item.slug)!} />
          ))}
        </CardGrid>
        <section>
          <h2 className="mb-4 text-[20px] leading-6 font-semibold tracking-[-0.02em]">Screens</h2>
          <CardGrid screens>
            {screens.map(({ item }) => (
              <LibraryCard key={item.slug} screen slug={item.slug} title={item.title} summary={item.summary} href={hrefFor(item.slug)!} />
            ))}
          </CardGrid>
        </section>
      </div>
    </PageColumn>
  );
}
