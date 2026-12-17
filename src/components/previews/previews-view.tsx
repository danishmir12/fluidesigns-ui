import Link from "next/link";
import { NAVIGATION } from "@/registry/navigation";
import { cn } from "@/lib/cn";
import { DemoPlayer } from "@/components/previews/demo-player";
import { WipTag } from "@/components/shell/wip-tag";

/** Components that have a live preview, in navigation order. */
export function previewableComponents() {
  return NAVIGATION.find((s) => s.base === "/components")!.items.filter((i) => i.status === "ready");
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
      <header className="flex flex-col gap-6">
        <div className="max-w-2xl">
          <div className="text-[12.5px] font-medium text-subtle">Previews</div>
          <h1 className="mt-3 text-[28px] leading-[1.15] font-semibold tracking-[-0.025em]">Every component, in motion</h1>
          <p className="mt-3 text-[15px] leading-7 text-muted">
            Pick a component to watch real interactions on the live component. The main preview plays a full script you
            can pause, speed up, jump through or restart; clicking inside it lets you take over. The clips below it each
            show one interaction: some loop while on screen, others play when you hover them.
          </p>
        </div>
        <nav aria-label="Components" className="-mx-1 overflow-x-auto px-1">
          <div className="inline-flex gap-1 rounded-lg border border-line bg-surface p-1">
            {items.map((i) => {
              const active = i.slug === slug;
              return (
                <Link
                  key={i.slug}
                  href={`/previews/${i.slug}`}
                  aria-current={active ? "page" : undefined}
                  data-preview-tab={i.slug}
                  className={cn(
                    "inline-flex h-8 items-center gap-2 rounded-md px-3 text-[13px] whitespace-nowrap transition-colors",
                    active ? "bg-ink font-medium text-white" : "text-muted hover:bg-surface-2 hover:text-ink",
                  )}
                >
                  {i.title}
                  {i.tag && !active && <WipTag>{i.tag}</WipTag>}
                  {i.tag && active && <span className="text-[11px] font-medium text-white/60">{i.tag}</span>}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>
      <DemoPlayer key={slug} slug={slug} />
    </div>
  );
}
