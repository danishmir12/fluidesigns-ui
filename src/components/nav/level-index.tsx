import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NAVIGATION, usedIn, type NavSection } from "@/registry/navigation";
import { ItemChip } from "@/components/nav/relations";
import { WipTag } from "@/components/shell/wip-tag";
import { cn } from "@/lib/cn";

export const LEVEL_META: Record<string, { step: string; accent: string; soft: string }> = {
  "/atoms": { step: "01", accent: "text-[#8ea2ff]", soft: "bg-[#8ea2ff]" },
  "/molecules": { step: "02", accent: "text-[#5fd4b8]", soft: "bg-[#5fd4b8]" },
  "/pages": { step: "03", accent: "text-[#f2b45a]", soft: "bg-[#f2b45a]" },
};

/** The index of one level: every atom, molecule or page as a card. */
export function LevelIndex({ base }: { base: NavSection["base"] }) {
  const section = NAVIGATION.find((s) => s.base === base)!;
  const meta = LEVEL_META[base];
  const ready = section.items.filter((i) => i.status === "ready");
  const planned = section.items.filter((i) => i.status === "planned");
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-5 py-10 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className={cn("font-mono text-[12px] tracking-[0.08em]", meta.accent)}>{meta.step} · LEVEL</div>
        <h1 className="mt-3 text-[30px] leading-[1.1] font-semibold tracking-[-0.025em]">{section.title}</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">{section.description}</p>
      </header>

      <div data-level-grid className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...ready, ...planned].map((item) => {
          const parents = usedIn(item.slug);
          const isPlanned = item.status === "planned";
          return (
            <div
              key={item.slug}
              className={cn(
                "group relative flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong hover:bg-surface-2",
                isPlanned && "border-dashed bg-transparent",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1.5">
                  <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
                    {/* The title link stretches over the card; chips below sit above it. */}
                    <Link href={`${base}/${item.slug}`} className="after:absolute after:inset-0 after:rounded-xl">
                      {item.title}
                    </Link>
                    {item.tag && <WipTag>{item.tag}</WipTag>}
                  </h2>
                  <p className="text-[13px] leading-5 text-muted">{item.summary}</p>
                </div>
                {isPlanned ? (
                  <span className="flex-none rounded-full border border-line px-2 py-0.5 text-[11px] text-subtle">Soon</span>
                ) : (
                  <ArrowRight size={15} className="mt-1 flex-none text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                )}
              </div>
              {(item.composedOf?.length || parents.length) ? (
                <div className="relative z-10 mt-auto flex flex-col gap-2 border-t border-line pt-3">
                  <div className="text-[11.5px] text-subtle">{item.composedOf?.length ? "Built from" : "Used in"}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(item.composedOf ?? parents.map((p) => p.item.slug)).map((s) => (
                      <ItemChip key={s} slug={s} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
