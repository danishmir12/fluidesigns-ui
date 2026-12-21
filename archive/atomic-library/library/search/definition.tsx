"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { SEARCH_BASE_TOKENS, SEARCH_SIZES, SEARCH_VARIANTS, SearchField, resolveSearchTokens, searchTokensToStyle } from "./search";
import type { SearchSize, SearchTokens, SearchVariant } from "./types";

export type SearchConfig = {
  variant: SearchVariant;
  size: SearchSize;
  state: string;
  placeholder: string;
  showShortcut: boolean;
  /** 0 = fill the container. */
  width: number;
} & Omit<SearchTokens, "width">;

const TOKEN_KEYS = Object.keys(SEARCH_BASE_TOKENS) as (keyof SearchTokens)[];
const FILLED_VALUE = "Northwind";
const ERROR = "Search needs at least 2 characters.";
const PEOPLE = ["Northwind Traders", "Acme Robotics", "Globex", "Initech", "Umbrella Health", "Stark Industries", "Wayne Logistics", "Hooli"];

export const SEARCH_DEFAULTS: SearchConfig = {
  variant: "outline",
  size: "md",
  state: "",
  placeholder: "Search customers",
  showShortcut: true,
  ...resolveSearchTokens("md"),
  width: 320,
};

function tokensOf(c: SearchConfig): SearchTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k as keyof SearchConfig];
  t.width = c.width > 0 ? c.width : null;
  return t as unknown as SearchTokens;
}
export const searchOverrides = (c: SearchConfig) => diff(tokensOf(c), resolveSearchTokens(c.size), TOKEN_KEYS);

function SearchPreview({ config: c, infoSlot }: { config: SearchConfig; infoSlot?: HTMLElement | null }) {
  const filled = has(c.state, "filled");
  const [value, setValue] = useState(filled ? FILLED_VALUE : "");
  const [prev, setPrev] = useState(c.state);
  if (prev !== c.state) {
    setPrev(c.state);
    setValue(filled ? FILLED_VALUE : "");
  }
  const q = value.trim().toLowerCase();
  const matches = q ? PEOPLE.filter((p) => p.toLowerCase().includes(q)) : [];
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const info = (
    <p aria-live="polite" className="text-[12.5px] text-subtle">
      {q ? `${matches.length} match${matches.length === 1 ? "" : "es"}${matches.length ? `: ${matches.join(", ")}` : ""}` : "Type to search. Escape clears the field."}
    </p>
  );
  return (
    <div className={`grid min-h-[180px] place-items-center ${stateClass}`}>
      <div style={{ width: c.width > 0 ? undefined : 420, maxWidth: "100%" }}>
        <SearchField
          variant={c.variant}
          size={c.size}
          tokens={searchOverrides(c)}
          value={value}
          onValueChange={setValue}
          placeholder={c.placeholder}
          aria-label={c.placeholder}
          shortcut={c.showShortcut ? "⌘K" : undefined}
          loading={has(c.state, "loading")}
          disabled={has(c.state, "disabled")}
          error={has(c.state, "error") ? ERROR : undefined}
        />
      </div>
      {infoSlot && createPortal(info, infoSlot)}
    </div>
  );
}

function usageProps(c: SearchConfig): Record<string, PropValue> {
  const tok = objectLiteral(searchOverrides(c) as Record<string, unknown>);
  return {
    variant: c.variant !== "outline" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    tokens: tok ? raw(tok) : undefined,
    value: raw("query"),
    onValueChange: raw("setQuery"),
    placeholder: c.placeholder,
    "aria-label": c.placeholder,
    shortcut: c.showShortcut ? "⌘K" : undefined,
    loading: has(c.state, "loading") || undefined,
    disabled: has(c.state, "disabled") || undefined,
    error: has(c.state, "error") ? ERROR : undefined,
  };
}

const SEARCH_SVG = `<svg class="fdsearch-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>`;

function tailwind(c: SearchConfig) {
  const t = tokensOf(c);
  const filledV = c.variant === "filled";
  const radius = c.variant === "pill" ? "rounded-full" : `rounded-[${t.radius}px]`;
  const surface = filledV ? `border-transparent bg-[${t.filledBackground}]` : `border-[${t.borderColor}] bg-[${t.background}]`;
  const invalid = has(c.state, "error");
  return `<div className="flex ${t.width ? `w-[${t.width}px]` : "w-full"} max-w-full flex-col gap-1.5">
  <label className="flex h-[${t.height}px] items-center gap-2 border ${radius} ${surface} ${c.variant === "pill" ? "pr-2.5 pl-3.5" : "pr-2 pl-2.5"} text-[${t.fontSize}px] text-[${t.placeholderColor}] transition focus-within:border-[${t.accent}] focus-within:bg-[${t.background}] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,${t.accent}_16%,transparent)]${invalid ? ` border-[${t.danger}]` : ""}${has(c.state, "disabled") ? " cursor-not-allowed opacity-50" : ""}">
    <svg className="size-[${t.fontSize + 1}px] flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
    <input
      type="search"
      placeholder=${JSON.stringify(c.placeholder)}
      aria-label=${JSON.stringify(c.placeholder)}${has(c.state, "filled") ? `\n      defaultValue=${JSON.stringify(FILLED_VALUE)}` : ""}${has(c.state, "disabled") ? "\n      disabled" : ""}
      className="h-full min-w-0 flex-1 bg-transparent text-[${t.textColor}] outline-none placeholder:text-[${t.placeholderColor}] [&::-webkit-search-cancel-button]:hidden"
    />${c.showShortcut && !has(c.state, "filled") ? `
    <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-b-2 border-[${t.borderColor}] bg-[${t.background}] px-[5px] font-[inherit] text-[11px] font-medium">⌘K</kbd>` : ""}
  </label>${invalid ? `
  <p className="m-0 text-[12.5px] text-[${t.danger}]">${ERROR}</p>` : ""}
</div>`;
}

function getCode(c: SearchConfig) {
  const filled = has(c.state, "filled");
  const right = has(c.state, "loading")
    ? `\n    <svg class="fdsearch-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`
    : c.showShortcut && !filled
      ? `\n    <kbd class="fdsearch-kbd">⌘K</kbd>`
      : "";
  return buildSimpleCode({
    file: "search-example",
    component: "SearchExample",
    libFiles: ["search/search.tsx", "search/types.ts", "search/search.css"],
    imports: `import { useState } from "react";\nimport { SearchField } from "{lib}/search/search";`,
    hooks: `const [query, setQuery] = useState(${JSON.stringify(filled ? FILLED_VALUE : "")});`,
    jsx: `<SearchField\n${jsxProps(usageProps(c), "  ")}\n/>`,
    html: `<div class="fdsearch-wrap">
  <label class="fdsearch" data-variant="${c.variant}" data-size="${c.size}"${has(c.state, "disabled") ? " data-disabled" : ""}${has(c.state, "error") ? " data-invalid" : ""}>
    ${SEARCH_SVG}
    <input class="fdsearch-input" type="search" placeholder="${escapeHtml(c.placeholder)}" aria-label="${escapeHtml(c.placeholder)}"${filled ? ` value="${FILLED_VALUE}"` : ""}${has(c.state, "disabled") ? " disabled" : ""}${has(c.state, "error") ? ' aria-invalid="true"' : ""} />${right}
  </label>${has(c.state, "error") ? `\n  <p class="fdsearch-error">${ERROR}</p>` : ""}
</div>`,
    htmlScript: `// Escape clears the field, like the React component.
document.querySelector(".fdsearch-input").addEventListener("keydown", function (e) {
  if (e.key === "Escape") e.target.value = "";
});`,
    theme: themeSheet("Search field", ".fdsearch-wrap", searchTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { SearchFieldProps, SearchTokens } from "{lib}/search/types";

/** Search field configuration generated from the Fluidesigns playground. */
export const searchTokens: Partial<SearchTokens> = ${objectLiteral(searchOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const searchConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  placeholder: ${JSON.stringify(c.placeholder)},
  tokens: searchTokens,
} satisfies Partial<SearchFieldProps>;
`,
    dependencies: ["lucide-react"],
  });
}

export const searchDefinition: ComponentDefinition<SearchConfig> = {
  slug: "search",
  name: "Search field",
  description:
    "Finds things in a list, a table or the whole app. Clears with Escape or the × button, shows a shortcut hint while empty and a spinner while results load.",
  defaults: SEARCH_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(SEARCH_VARIANTS) as SearchVariant[]).map((v) => ({ value: v, ...SEARCH_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "28px" },
        { value: "md", label: "Medium", description: "34px" },
        { value: "lg", label: "Large", description: "42px" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Empty",
      groups: [
        { id: "interaction", label: "Interaction", mode: "multi", hint: "Combine freely" },
        { id: "content", label: "Content", mode: "single" },
        { id: "status", label: "Status", mode: "single" },
      ],
      options: [
        { value: "hover", label: "Hover", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "filled", label: "Filled", description: "Has a query, shows clear", group: "content" },
        { value: "loading", label: "Loading", group: "content" },
        { value: "disabled", label: "Disabled", group: "status" },
        { value: "error", label: "Error", group: "status" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (SEARCH_SIZES[value as SearchSize] as Partial<SearchConfig>) : {}),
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
      title: "Content",
      controls: [{ type: "toggle", key: "showShortcut", label: "Shortcut hint", hint: "Shown while the field is empty" }],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "width", label: "Width", min: 0, max: 560, step: 10, unit: "px", hint: "0 = fill the container" },
        { type: "slider", key: "height", label: "Height", min: 24, max: 52, unit: "px" },
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 20, unit: "px", when: (c) => c.variant !== "pill" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 17, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "background", label: "Background", swatches: ["#ffffff", "#fafafa"] },
        { type: "color", key: "filledBackground", label: "Filled background", swatches: ["#f4f5f7", "#eef0f4", "#f5f6fb"], when: (c) => c.variant === "filled" },
        { type: "color", key: "borderColor", label: "Border", swatches: ["#e4e4e7", "#d5d7da"] },
        { type: "color", key: "textColor", label: "Text", swatches: ["#181d27", "#111318"] },
        { type: "color", key: "placeholderColor", label: "Placeholder & icon", swatches: ["#a4a7ae", "#8a8f99", "#717680"] },
        { type: "color", key: "accent", label: "Focus", swatches: ["#2a4bd7", "#111318", "#6941c6"] },
      ],
    },
  ],
  Preview: SearchPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["search/search.tsx", "search/types.ts", "search/search.css"],
    notes: [
      "A native type=\"search\" input: mobile keyboards show a Search key.",
      "Escape clears the query; the × button returns focus to the field.",
      "The Data Table toolbar's search uses the same recipe.",
    ],
  },
  props: [
    { name: "value / defaultValue", type: "string", description: "Controlled or uncontrolled query." },
    { name: "onValueChange", type: "(value: string) => void", description: "Called on every keystroke and on clear." },
    { name: "shortcut", type: "ReactNode", description: "Key hint shown while empty, e.g. ⌘K." },
    { name: "loading", type: "boolean", default: "false", description: "Spinner on the right; sets aria-busy." },
    { name: "error", type: "ReactNode", description: "Invalid state with a message below." },
    { name: "variant", type: '"outline" | "filled" | "pill"', default: '"outline"', description: "Visual treatment." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Height and type size." },
    { name: "tokens", type: "Partial<SearchTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Say what's searchable in the placeholder: “Search customers”.", "Show results as you type when the data is local."],
    avoid: ["A search field with a separate Search button for local filtering.", "Placeholder text as the only label in a form."],
    accessibility: ["Pass aria-label when there's no visible label.", "The clear button has its own label and keeps focus in the field."],
  },
};
