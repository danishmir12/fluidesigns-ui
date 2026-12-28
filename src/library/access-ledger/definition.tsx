"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { ACCESS, LEDGER_FROM, TODAY } from "@/lib/provenance-samples";
import { ACCESS_LEDGER_BASE_TOKENS, ACCESS_LEDGER_SIZES, ACCESS_LEDGER_VARIANTS, AccessLedger, accessLedgerTokensToStyle, resolveAccessLedgerTokens } from "./access-ledger";
import type { AccessLedgerStatus, AccessLedgerVariant } from "./types";

export const accessLedgerDefinition = kitDefinition({
  slug: "access-ledger",
  name: "Access ledger",
  description:
    "Who opened the data, what they took, when and why. Drag across the days to pick a range, filter by action or person, and open an entry for where it came from and the clause that allowed or refused it.",
  file: "access-ledger",
  component: "AccessLedger",
  selector: ".fdal",
  resolve: resolveAccessLedgerTokens,
  toStyle: accessLedgerTokensToStyle,
  baseTokens: ACCESS_LEDGER_BASE_TOKENS,
  sizes: ACCESS_LEDGER_SIZES,
  variants: ACCESS_LEDGER_VARIANTS,
  defaultVariant: "table",
  readyLabel: "Ready",
  states: [
    { value: "empty", label: "No entries yet", description: "Nobody has opened the data" },
    { value: "loading", label: "Loading", description: "Skeleton while entries are fetched" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: { showChart: true, showFilters: true },
  contentControls: [
    { type: "toggle", key: "showChart", label: "Activity per day", when: (c) => c.variant !== "recent" },
    { type: "toggle", key: "showFilters", label: "Search and filters", when: (c) => c.variant !== "recent" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "chartHeight", label: "Chart height", min: 28, max: 110, unit: "px", when: (c) => c.variant !== "recent" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#1f6f5c", "#2f4b8f", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "deniedColor", label: "Refused", swatches: ["#b93a32", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and header", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "recent" ? 420 : c.variant === "feed" ? 640 : undefined }}>
        <AccessLedger
          entries={status === "empty" ? [] : ACCESS}
          from={LEDGER_FROM}
          to={TODAY}
          showChart={c.showChart}
          showFilters={c.showFilters}
          variant={c.variant as AccessLedgerVariant}
          size={c.size}
          status={(status === "empty" ? "ready" : status) as AccessLedgerStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Click a day to pick it and again to clear it, or drag for a range. The chart follows the other filters.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["AccessEntry"],
    data: `const entries: AccessEntry[] = ${status === "empty" ? "[]" : ts(ACCESS)};`,
    props: {
      entries: raw("entries"),
      from: LEDGER_FROM,
      to: TODAY,
      showChart: c.showChart ? undefined : false,
      showFilters: c.showFilters ? undefined : false,
    },
  }),
  reactNote: "Client component; filtering happens in the browser. For a long ledger, page on the server and pass one page of entries.",
  props: [
    { name: "entries", type: "AccessEntry[]", description: "Person, action, target, amount, purpose and details. Shown newest first." },
    { name: "title", type: "string", description: "Heading." },
    { name: "from / to", type: "string", description: "First and last day of the chart, as ISO dates. Defaults to the entries' own range." },
    { name: "showChart / showFilters", type: "boolean", default: "true", description: "Activity per day; search, action and person filters." },
    { name: "recentCount", type: "number", default: "4", description: "Entries the recent variant starts with." },
    { name: "onOpenEntry", type: "(entry | null) => void", description: "Called when an entry is opened or closed." },
    { name: "variant", type: '"table" | "feed" | "recent"', default: '"table"', description: "Columns, sentences by day, or the last few." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, chart height and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while entries are fetched." },
    { name: "tokens", type: "Partial<AccessLedgerTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Ask for a purpose when people open the data, and show it here.", "Log refusals too. They prove the limits work.", "List jobs and API keys beside people; most downloads are theirs."],
    avoid: ["Letting anyone edit or delete entries.", "Raw event names. Write what the person did."],
    accessibility: ["Each day is a button named with its count, so the chart works without dragging.", "The number of matching entries is announced as filters change.", "Refused entries are named in words, not only in red."],
  },
  features: [{ title: "Answers who, what, when and why", items: ["Pick a range by dragging across days", "Filter by action or person", "The clause that allowed or refused it"] }],
  demo: {
    steps: [
      { action: "wait", label: "Three weeks of access", hold: 1200 },
      { action: "click", target: byText(".fdal-chips button", "Refused"), label: "Only what was refused", hold: 1300 },
      { action: "click", target: nth(".fdal-row", 0), label: "Where from, and which clause", hold: 1900 },
      { action: "click", target: byText(".fdal-clear", "Clear"), label: "Back to everything", hold: 1200 },
    ],
  },
});
