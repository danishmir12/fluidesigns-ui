import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { findAnyItem } from "@/registry/navigation";
import { Breadcrumb, PrevNext, Relations } from "@/components/nav/relations";

export function PlannedComponent({ slug }: { slug: string }) {
  const found = findAnyItem(slug)!;
  const { item, section } = found;
  const ready = section.items.filter((i) => i.status === "ready" && !i.parent).slice(0, 2);
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 py-8 md:px-8 lg:px-10">
      <header className="flex flex-col gap-3">
        <Breadcrumb slug={slug} />
        <div className="flex items-center gap-3">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{item.title}</h1>
          <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11.5px] font-medium text-muted">Planned</span>
        </div>
        <p className="max-w-2xl text-[14px] leading-6 text-muted">{item.summary}</p>
        <div className="mt-1">
          <Relations slug={slug} />
        </div>
      </header>
      <div className="grid place-items-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-20 text-center">
        <div className="max-w-md">
          <div className="text-[15px] font-semibold">Not built yet</div>
          {item.brief && (
            <ul data-brief className="mx-auto mt-3 flex max-w-xs flex-col gap-1 text-left text-[13px] text-muted">
              {item.brief.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-[8px] h-1 w-1 flex-none rounded-full bg-accent" aria-hidden />
                  {b}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[13px] leading-5 text-muted">
            It will get the same treatment as every screen in the library: variants, sizes and states, live customisation,
            and exportable code. Share a design reference to get it started.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {ready.map((r, i) => (
              <Link
                key={r.slug}
                href={`${section.base}/${r.slug}`}
                className={
                  i === 0
                    ? "inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-[12.5px] font-medium text-on-accent hover:bg-accent-hover"
                    : "inline-flex h-8 items-center rounded-md border border-line bg-surface px-3 text-[12.5px] font-medium hover:bg-surface-2"
                }
              >
                See {r.title} {i === 0 && <ArrowRight size={13} />}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <PrevNext slug={slug} />
    </div>
  );
}
