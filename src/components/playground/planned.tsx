import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { NavItem } from "@/registry/navigation";

export function PlannedComponent({ item }: { item: NavItem }) {
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 py-8 md:px-8 lg:px-10">
      <header>
        <div className="text-[12.5px] text-subtle">Components</div>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{item.title}</h1>
          <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11.5px] font-medium text-muted">Planned</span>
        </div>
        <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted">{item.summary}</p>
      </header>
      <div className="grid place-items-center rounded-xl border border-dashed border-line-strong bg-surface px-6 py-20 text-center">
        <div className="max-w-md">
          <div className="text-[15px] font-semibold">Not built yet</div>
          <p className="mt-2 text-[13px] leading-5 text-muted">
            This component will get the same treatment as the Data Table and Modal: variants, sizes and states, live
            customisation, and exportable code. Share a design reference to get it started.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link href="/components/data-tables" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-[12.5px] font-medium text-white hover:bg-ink-2">
              See Data Table <ArrowRight size={13} />
            </Link>
            <Link href="/components/modals" className="inline-flex h-8 items-center rounded-md border border-line bg-surface px-3 text-[12.5px] font-medium hover:bg-surface-2">
              See Modal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
