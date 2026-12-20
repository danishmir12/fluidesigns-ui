import { NAVIGATION } from "@/registry/navigation";
import { DemoPlayer } from "@/components/previews/demo-player";
import { PreviewTabsBar } from "@/components/previews/preview-tabs-bar";

/** Components that have a live preview, in navigation order. */
export function previewableComponents() {
  return NAVIGATION.find((s) => s.base === "/components")!.items.filter(
    (i) => i.status === "ready",
  );
}

/**
 * The Previews page for one component: a tab per component at the top, then
 * that component's main demo and its interaction clips. One component at a
 * time keeps the page short as the library grows.
 */
export function PreviewsView({ slug }: { slug: string }) {
  const items = previewableComponents();
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-5 py-10 md:px-8 lg:px-10">
      <header>
        <div className="max-w-2xl">
          <div className="text-[12.5px] font-medium text-subtle">Previews</div>
          <h1 className="mt-3 text-[28px] leading-[1.15] font-semibold tracking-[-0.025em]">
            Every component, in motion
          </h1>
          <p className="mt-3 text-[15px] leading-7 text-muted">
            Pick a component to watch real interactions on the live component.
            The main preview plays a full script you can pause, speed up, jump
            through or restart; clicking inside it lets you take over. The clips
            below it each show one interaction: some loop while on screen,
            others play when you hover them.
          </p>
        </div>
      </header>
      <PreviewTabsBar
        items={items.map((i) => ({ slug: i.slug, title: i.title, tag: i.tag }))}
        slug={slug}
      />
      <DemoPlayer key={slug} slug={slug} />
    </div>
  );
}
