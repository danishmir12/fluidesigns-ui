import type { DemoTarget } from "@/registry/types";

/** First element matching `selector` whose text content includes `text`. */
export function byText(selector: string, text: string, scope: "stage" | "document" = "stage"): DemoTarget {
  return (root) => {
    const base = scope === "document" ? document : root;
    return Array.from(base.querySelectorAll(selector)).find((el) => el.textContent?.trim().includes(text));
  };
}

/** The n-th (0-based) element matching `selector`. */
export function nth(selector: string, n: number): DemoTarget {
  return (root) => root.querySelectorAll(selector)[n];
}
