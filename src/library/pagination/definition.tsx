"use client";

import { createPortal } from "react-dom";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import {
  PAGINATION_BASE_TOKENS,
  PAGINATION_SIZES,
  PAGINATION_VARIANTS,
  Pagination,
  paginationRange,
  paginationTokensToStyle,
  resolvePaginationTokens,
} from "./pagination";
import type { PaginationSize, PaginationTokens, PaginationVariant } from "./types";

export type PaginationConfig = {
  variant: PaginationVariant;
  size: PaginationSize;
  state: string;
  page: number;
  pageCount: number;
  siblingCount: number;
} & { [K in keyof PaginationTokens]: PaginationTokens[K] };

const TOKEN_KEYS = Object.keys(PAGINATION_BASE_TOKENS) as (keyof PaginationTokens)[];

export const PAGINATION_DEFAULTS: PaginationConfig = {
  variant: "numbered",
  size: "md",
  state: "",
  page: 5,
  pageCount: 12,
  siblingCount: 1,
  ...resolvePaginationTokens("md"),
};

function tokensOf(c: PaginationConfig): PaginationTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as PaginationTokens;
}
export const paginationOverrides = (c: PaginationConfig) => diff(tokensOf(c), resolvePaginationTokens(c.size), TOKEN_KEYS);

function PaginationPreview({
  config: c,
  setConfig,
  infoSlot,
}: {
  config: PaginationConfig;
  setConfig: (p: Partial<PaginationConfig>) => void;
  infoSlot?: HTMLElement | null;
}) {
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const from = (c.page - 1) * 10 + 1;
  const info = (
    <p aria-live="polite" className="text-[12.5px] text-subtle">
      Page {c.page} of {c.pageCount}: rows {from}–{from + 9}
    </p>
  );
  return (
    <div className={`grid min-h-[180px] place-items-center ${stateClass}`}>
      <Pagination
        variant={c.variant}
        size={c.size}
        tokens={paginationOverrides(c)}
        page={Math.min(c.page, c.pageCount)}
        pageCount={c.pageCount}
        siblingCount={c.siblingCount}
        disabled={has(c.state, "disabled")}
        onPageChange={(page) => setConfig({ page })}
      />
      {infoSlot && createPortal(info, infoSlot)}
    </div>
  );
}

function usageProps(c: PaginationConfig): Record<string, PropValue> {
  const tok = objectLiteral(paginationOverrides(c) as Record<string, unknown>);
  return {
    page: raw("page"),
    pageCount: c.pageCount,
    onPageChange: raw("setPage"),
    siblingCount: c.siblingCount !== 1 ? c.siblingCount : undefined,
    variant: c.variant !== "numbered" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    disabled: has(c.state, "disabled") || undefined,
    tokens: tok ? raw(tok) : undefined,
  };
}

const CHEV = (d: "left" | "right", cls = "") =>
  `<svg${cls} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"}"/></svg>`;
const CHEV_JSX = (d: "left" | "right") =>
  `<svg className="size-[15px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="${d === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"}" /></svg>`;

function htmlMarkup(c: PaginationConfig) {
  const labels = c.variant === "numbered";
  const dis = has(c.state, "disabled");
  const pages =
    c.variant === "simple"
      ? `  <span class="fdpg-status">Page <strong>${c.page}</strong> of ${c.pageCount}</span>`
      : `  <ol class="fdpg-pages">\n${paginationRange(c.page, c.pageCount, c.siblingCount)
          .map((p) =>
            p === "gap"
              ? `    <li class="fdpg-gap" aria-hidden="true">…</li>`
              : `    <li><button type="button" class="fdpg-btn fdpg-page" aria-label="Page ${p}"${p === c.page ? ' aria-current="page"' : ""}${dis ? " disabled" : ""}>${p}</button></li>`,
          )
          .join("\n")}\n  </ol>`;
  return `<nav class="fdpg" aria-label="Pagination" data-variant="${c.variant}" data-size="${c.size}">
  <button type="button" class="fdpg-btn fdpg-step"${labels ? "" : ' aria-label="Previous"'}${dis || c.page === 1 ? " disabled" : ""}>${CHEV("left")}${labels ? "<span>Previous</span>" : ""}</button>
${pages}
  <button type="button" class="fdpg-btn fdpg-step"${labels ? "" : ' aria-label="Next"'}${dis || c.page === c.pageCount ? " disabled" : ""}>${labels ? "<span>Next</span>" : ""}${CHEV("right")}</button>
</nav>`;
}

function tailwind(c: PaginationConfig) {
  const t = tokensOf(c);
  const labels = c.variant === "numbered";
  const dis = has(c.state, "disabled");
  const base = `inline-flex h-[${t.height}px] min-w-[${t.height}px] items-center justify-center gap-1 rounded-[${t.radius}px] border text-[${t.fontSize}px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[${t.accent}] disabled:cursor-not-allowed disabled:opacity-40`;
  const step = `${base} border-[${t.borderColor}] bg-[${t.activeBackground}] ${labels ? "px-2.5" : `w-[${t.height}px] px-0`} font-medium text-[${t.textColor}] hover:bg-[${t.hoverBackground}]`;
  const page = `${base} border-transparent px-2 text-[${t.mutedColor}] hover:bg-[${t.hoverBackground}] hover:text-[${t.textColor}]`;
  const current = `${base} border-[${t.borderColor}] bg-[${t.activeBackground}] px-2 font-semibold text-[${t.textColor}]`;
  const middle =
    c.variant === "simple"
      ? `  <span className="px-1 whitespace-nowrap">\n    Page <strong className="font-semibold text-[${t.textColor}]">${c.page}</strong> of ${c.pageCount}\n  </span>`
      : `  <ol className="m-0 flex list-none items-center gap-0.5 p-0">\n${paginationRange(c.page, c.pageCount, c.siblingCount)
          .map((p) =>
            p === "gap"
              ? `    <li aria-hidden className="min-w-5 text-center">…</li>`
              : `    <li>\n      <button type="button" aria-label="Page ${p}"${p === c.page ? ` aria-current="page"` : ""}${dis ? " disabled" : ""} className="${p === c.page ? current : page}">\n        ${p}\n      </button>\n    </li>`,
          )
          .join("\n")}\n  </ol>`;
  return `<nav aria-label="Pagination" className="flex items-center gap-2 text-[${t.fontSize}px] text-[${t.mutedColor}] tabular-nums">
  <button type="button"${labels ? "" : ` aria-label="Previous"`}${dis || c.page === 1 ? " disabled" : ""} className="${step}">
    ${CHEV_JSX("left")}${labels ? "\n    Previous" : ""}
  </button>
${middle}
  <button type="button"${labels ? "" : ` aria-label="Next"`}${dis || c.page === c.pageCount ? " disabled" : ""} className="${step}">
    ${labels ? "Next\n    " : ""}${CHEV_JSX("right")}
  </button>
</nav>`;
}

function getCode(c: PaginationConfig) {
  return buildSimpleCode({
    file: "pagination-example",
    component: "PaginationExample",
    libFiles: ["pagination/pagination.tsx", "pagination/types.ts", "pagination/pagination.css"],
    imports: `import { useState } from "react";\nimport { Pagination } from "{lib}/pagination/pagination";`,
    hooks: `const [page, setPage] = useState(${c.page});`,
    jsx: `<Pagination\n${jsxProps(usageProps(c), "  ")}\n/>`,
    html: htmlMarkup(c),
    htmlNote: "Static markup for the current page. Wire the buttons to your own navigation (or render links instead of buttons).",
    theme: themeSheet("Pagination", ".fdpg", paginationTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { PaginationProps, PaginationTokens } from "{lib}/pagination/types";

/** Pagination configuration generated from the Fluidesigns playground. */
export const paginationTokens: Partial<PaginationTokens> = ${objectLiteral(paginationOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const paginationConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  siblingCount: ${c.siblingCount},
  tokens: paginationTokens,
} satisfies Partial<PaginationProps>;
`,
    dependencies: ["lucide-react"],
  });
}

export const paginationDefinition: ComponentDefinition<PaginationConfig> = {
  slug: "pagination",
  name: "Pagination",
  description:
    "Moves through long lists one page at a time. The row of pages keeps the same length as you page, so Previous and Next never jump under the pointer.",
  defaults: PAGINATION_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(PAGINATION_VARIANTS) as PaginationVariant[]).map((v) => ({ value: v, ...PAGINATION_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "28px" },
        { value: "md", label: "Medium", description: "32px" },
        { value: "lg", label: "Large", description: "38px" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      options: [
        { value: "hover", label: "Hover", description: "On the next page" },
        { value: "focus", label: "Focus", description: "On the current page" },
        { value: "disabled", label: "Disabled" },
      ],
    },
  },
  onChange: (key, value, next) => {
    if (key === "size") return PAGINATION_SIZES[value as PaginationSize] as Partial<PaginationConfig>;
    if (key === "pageCount" && next.page > Number(value)) return { page: Number(value) };
    return {};
  },
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State" },
      ],
    },
    {
      title: "Pages",
      controls: [
        { type: "slider", key: "page", label: "Current page", min: 1, max: 40 },
        { type: "slider", key: "pageCount", label: "Page count", min: 1, max: 40 },
        { type: "slider", key: "siblingCount", label: "Neighbours", min: 0, max: 3, hint: "Pages shown on each side of the current one", when: (c) => c.variant !== "simple" },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "height", label: "Button size", min: 24, max: 44, unit: "px" },
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 22, unit: "px", hint: "Half the size makes circles" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "textColor", label: "Current page", swatches: ["#181d27", "#2a4bd7"] },
        { type: "color", key: "mutedColor", label: "Other pages", swatches: ["#535862", "#717680"] },
        { type: "color", key: "borderColor", label: "Border", swatches: ["#e4e4e7", "#d5d7da", "#c9d2f6"] },
        { type: "color", key: "activeBackground", label: "Current fill", swatches: ["#ffffff", "#f5f7fe", "#eef1fd"] },
        { type: "color", key: "hoverBackground", label: "Hover fill", swatches: ["#f5f5f5", "#f5f6fb"] },
        { type: "color", key: "accent", label: "Focus", swatches: ["#2a4bd7", "#111318"] },
      ],
    },
  ],
  Preview: PaginationPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["pagination/pagination.tsx", "pagination/types.ts", "pagination/pagination.css"],
    notes: [
      "Controlled: keep the page in state (or in the URL) and pass it back in.",
      "paginationRange() is exported if you need the same page list elsewhere, e.g. for links.",
      "The Data Table footer uses the same pager.",
    ],
  },
  props: [
    { name: "page", type: "number", description: "Current page, 1-based." },
    { name: "pageCount", type: "number", description: "Total pages." },
    { name: "onPageChange", type: "(page: number) => void", description: "Called with the new page." },
    { name: "siblingCount", type: "number", default: "1", description: "Pages on each side of the current one." },
    { name: "variant", type: '"numbered" | "compact" | "simple"', default: '"numbered"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Button size." },
    { name: "disabled", type: "boolean", default: "false", description: "Disables every button, e.g. while a page loads." },
    { name: "tokens", type: "Partial<PaginationTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Numbered when people jump to a page; simple when they only step forward.", "Keep it under the list it controls, aligned with the list's edge."],
    avoid: ["Pagination for fewer than two pages; hide it instead.", "Infinite scroll and pagination on the same list."],
    accessibility: [
      "Wrapped in <nav aria-label=\"Pagination\"> with aria-current on the current page.",
      "Icon-only arrows carry Previous and Next labels.",
    ],
  },
};
