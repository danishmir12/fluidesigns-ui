import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LAYER_COLOR, NAVIGATION, childrenOf, topLevel, type NavSection } from "@/registry/navigation";
import { WipTag } from "@/components/shell/wip-tag";
import { cn } from "@/lib/cn";

/** The index of one AI layer: every screen type as a card, built ones first. */
export function LayerIndex({ base }: { base: NavSection["base"] }) {
  const section = NAVIGATION.find((s) => s.base === base)!;
  const color = LAYER_COLOR[base];
  const ready = topLevel(section).filter((i) => i.status === "ready");
  const planned = topLevel(section).filter((i) => i.status === "planned");
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-5 py-10 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="flex items-center gap-2 text-[12px] font-medium text-subtle">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />
          Layer · {ready.length} built, {planned.length} to come
        </div>
        <h1 className="mt-3 text-[30px] leading-[1.1] font-semibold tracking-[-0.025em]">{section.title}</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">{section.description}</p>
        {section.audience && <p className="mt-2 text-[13.5px] leading-6 text-subtle">{section.audience}</p>}
      </header>

      <div data-level-grid className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...ready, ...planned].map((item) => {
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
              {childrenOf(section, item.slug).length > 0 && (
                <div data-kit-parts className="relative z-10 -mt-1 flex flex-wrap gap-1.5">
                  {childrenOf(section, item.slug).map((kid) => (
                    <Link
                      key={kid.slug}
                      href={`${base}/${kid.slug}`}
                      className="inline-flex h-6 items-center rounded-full border border-line bg-surface-2 px-2 text-[11.5px] text-ink-2 hover:border-line-strong hover:text-ink"
                    >
                      {kid.title}
                    </Link>
                  ))}
                </div>
              )}
              {item.brief && (
                <ul className="mt-auto flex flex-col gap-1 border-t border-line pt-3 text-[12.5px] text-subtle">
                  {item.brief.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <span className="mt-[7px] h-1 w-1 flex-none rounded-full" style={{ background: color }} aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
