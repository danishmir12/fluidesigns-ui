import { layerSections } from "@/registry/navigation";
import { DemoPlayer } from "@/components/previews/demo-player";
import { PageColumn, PageHeader } from "@/components/library/ui";
import { PreviewTabsBar } from "@/components/previews/preview-tabs-bar";

/** Screens that have a live preview, in navigation order. */
export function previewableComponents() {
  return layerSections().flatMap((s) => s.items.filter((i) => !i.composedOf));
}

/**
 * The Previews page for one component: a tab per component at the top, then
 * that component's main demo and its interaction clips. One component at a
 * time keeps the page short as the library grows.
 */
export function PreviewsView({ slug }: { slug: string }) {
  const items = previewableComponents();
  return (
    <PageColumn wide className="gap-10">
      <PageHeader title="Previews" lead="Watch a component being used. Press Play for the full run, or click into it and take over." />
      <PreviewTabsBar items={items.map((i) => ({ slug: i.slug, title: i.title }))} slug={slug} />
      <DemoPlayer key={slug} slug={slug} />
    </PageColumn>
  );
}
