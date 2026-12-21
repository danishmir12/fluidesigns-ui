import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { findAnyItem, hrefFor, siblingsOf, usedIn } from "@/registry/navigation";
import { cn } from "@/lib/cn";

const LEVEL_DOT: Record<string, string> = {
  "/atoms": "bg-[#8ea2ff]",
  "/molecules": "bg-[#5fd4b8]",
  "/pages": "bg-[#f2b45a]",
};

/** A pill that links to another component or page, with a dot for its level. */
export function ItemChip({ slug }: { slug: string }) {
  const found = findAnyItem(slug);
  if (!found) return null;
  const planned = found.item.status === "planned";
  return (
    <Link
      href={hrefFor(slug)!}
      data-chip={slug}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[12.5px] text-ink-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-ink",
        planned && "border-dashed text-subtle",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", LEVEL_DOT[found.section.base])} aria-hidden />
      {found.item.title}
      {planned && <span className="text-[11px] text-faint">soon</span>}
    </Link>
  );
}

/** "Built from" and "Used in" rows: how this item connects to the levels above and below. */
export function Relations({ slug }: { slug: string }) {
  const found = findAnyItem(slug);
  if (!found) return null;
  const parts = found.item.composedOf ?? [];
  const parents = usedIn(slug).filter((p) => p.item.status === "ready");
  if (!parts.length && !parents.length) return null;
  return (
    <div data-relations className="flex flex-col gap-2.5">
      {parts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-[68px] text-[12px] font-medium text-subtle">Built from</span>
          {parts.map((s) => (
            <ItemChip key={s} slug={s} />
          ))}
        </div>
      )}
      {parents.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 w-[68px] text-[12px] font-medium text-subtle">Used in</span>
          {parents.map(({ item }) => (
            <ItemChip key={item.slug} slug={item.slug} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Breadcrumb: Level / Item, with the level linking to its index. */
export function Breadcrumb({ slug }: { slug: string }) {
  const found = findAnyItem(slug);
  if (!found) return null;
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-subtle">
      <Link href={found.section.base} className="inline-flex items-center gap-1.5 hover:text-ink">
        <span className={cn("h-1.5 w-1.5 rounded-full", LEVEL_DOT[found.section.base])} aria-hidden />
        {found.section.title}
      </Link>
      <span aria-hidden>/</span>
      <span className="text-muted" aria-current="page">
        {found.item.title}
      </span>
    </nav>
  );
}

/** Previous / next within the same level, at the bottom of every page. */
export function PrevNext({ slug }: { slug: string }) {
  const { prev, next } = siblingsOf(slug);
  const found = findAnyItem(slug);
  if (!prev && !next) return null;
  return (
    <nav aria-label={`More ${found?.section.title.toLowerCase() ?? ""}`} data-prev-next className="grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
      {prev ? (
        <Link href={prev.href} className="group flex flex-col gap-1 rounded-xl border border-line bg-surface px-4 py-3 transition-colors hover:border-line-strong hover:bg-surface-2">
          <span className="inline-flex items-center gap-1 text-[12px] text-subtle">
            <ArrowLeft size={12} className="transition-transform group-hover:-translate-x-0.5" /> Previous
          </span>
          <span className="text-[14px] font-medium">{prev.item.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} className="group flex flex-col items-end gap-1 rounded-xl border border-line bg-surface px-4 py-3 text-right transition-colors hover:border-line-strong hover:bg-surface-2">
          <span className="inline-flex items-center gap-1 text-[12px] text-subtle">
            Next <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-[14px] font-medium">{next.item.title}</span>
        </Link>
      )}
    </nav>
  );
}
