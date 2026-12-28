"use client";

import { useState } from "react";
import { COMPONENTS } from "@/registry/components";
import { allScreens, findAnyItem, hrefFor } from "@/registry/navigation";
import { Breadcrumb } from "@/components/nav/relations";
import { CodePanel } from "@/components/playground/code-panel";
import { CopyButton, ViewTabs, type View } from "@/components/playground/view-tabs";
import { CardGrid, LibraryCard } from "@/components/library/thumb";
import { DocSection, PageColumn, PageHeader } from "@/components/library/ui";
import { EXAMPLES } from "@/components/kit/examples";
import { kitCode } from "@/lib/kit-code";

/**
 * A screen type: an example screen put together from its components, the
 * example's code, and the components themselves.
 */
export function KitPage({ slug }: { slug: string }) {
  const [view, setView] = useState<View>("preview");
  const { item } = findAnyItem(slug)!;
  const parts = item.composedOf ?? [];
  const example = EXAMPLES[slug];
  const tabs = example ? kitCode(slug, example.component, parts) : [];
  const others = allScreens().filter((s) => s.item.slug !== slug);

  return (
    <PageColumn wide>
      <Breadcrumb slug={slug} />
      <PageHeader title={item.title} lead={item.summary} />

      {example && (
        <section aria-label="Example" className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <ViewTabs view={view} onChange={setView} />
            <CopyButton code={tabs[0]?.files[0]?.code ?? ""} />
          </div>
          <div hidden={view !== "preview"} data-kit-example className="fd-stage rounded-2xl border border-line p-3 md:p-6">
            <example.Screen />
          </div>
          {view === "code" && <CodePanel tabs={tabs} componentSlug={slug} />}
          <p className="mt-3 max-w-[720px] text-[13px] leading-5 text-muted">{example.note}</p>
        </section>
      )}

      <DocSection id="parts" title="Components in this screen" description="Each one works alone, with its own variants, sizes, states and code.">
        <div data-kit-grid>
          <CardGrid>
            {parts.map((p) => {
              const part = findAnyItem(p)?.item;
              if (!COMPONENTS[p] || !part) return null;
              return <LibraryCard key={p} slug={p} title={part.title} summary={part.summary} href={hrefFor(p)!} />;
            })}
          </CardGrid>
        </div>
      </DocSection>

      <DocSection id="more" title="More screens">
        <div data-more-screens>
          <CardGrid screens>
            {others.slice(0, 2).map(({ item: o }) => (
              <LibraryCard key={o.slug} screen slug={o.slug} title={o.title} summary={o.summary} href={hrefFor(o.slug)!} />
            ))}
          </CardGrid>
        </div>
      </DocSection>
    </PageColumn>
  );
}
