import type { ReactNode } from "react";
import { findAnyItem } from "@/registry/navigation";

/** Small status tag, e.g. "WIP" on components that are still being finished. */
export function WipTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center rounded-[5px] border border-[#f0d9a8] bg-warning-soft px-1.5 text-[10.5px] font-semibold tracking-[0.02em] text-warning">
      {children}
    </span>
  );
}

export function componentTag(slug: string): string | undefined {
  return findAnyItem(slug)?.item.tag;
}
