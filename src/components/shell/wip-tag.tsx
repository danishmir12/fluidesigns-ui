import type { ReactNode } from "react";
import { NAVIGATION } from "@/registry/navigation";

/** Small status tag, e.g. "WIP" on components that are still being finished. */
export function WipTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-[18px] items-center rounded-[5px] border border-[#fedf89] bg-[#fffaeb] px-1.5 text-[10.5px] font-semibold tracking-[0.02em] text-[#b54708]">
      {children}
    </span>
  );
}

export function componentTag(slug: string): string | undefined {
  return NAVIGATION.find((s) => s.base === "/components")?.items.find((i) => i.slug === slug)?.tag;
}
