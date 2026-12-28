"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { COSTS, PERIOD } from "@/lib/usage-samples";
import { COST_BREAKDOWN_BASE_TOKENS, COST_BREAKDOWN_SIZES, COST_BREAKDOWN_VARIANTS, CostBreakdown, costBreakdownTokensToStyle, resolveCostBreakdownTokens } from "./cost-breakdown";
import type { CostBreakdownStatus, CostBreakdownVariant } from "./types";

export const costBreakdownDefinition = kitDefinition({
  slug: "cost-breakdown",
  name: "Cost breakdown",
  description:
    "What the money goes on, by model, team or feature. The ribbon joins each item's share of requests to its share of cost, so the expensive ones widen as they fall. Open one to see what it is made of.",
  file: "cost-breakdown",
  component: "CostBreakdown",
  selector: ".fducb",
  resolve: resolveCostBreakdownTokens,
  toStyle: costBreakdownTokensToStyle,
  baseTokens: COST_BREAKDOWN_BASE_TOKENS,
  sizes: COST_BREAKDOWN_SIZES,
  variants: COST_BREAKDOWN_VARIANTS,
  defaultVariant: "ribbon",
  readyLabel: "Ready",
  states: [
    { value: "empty", label: "Nothing spent", description: "No requests yet" },
    { value: "loading", label: "Loading", description: "Skeleton while costs are fetched" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: { groupId: "model", showTakeaway: true },
  contentControls: [
    {
      type: "segmented",
      key: "groupId",
      label: "Split by",
      options: [
        { value: "model", label: "Model" },
        { value: "team", label: "Team" },
        { value: "feature", label: "Feature" },
      ],
    },
    { type: "toggle", key: "showTakeaway", label: "Takeaway sentence", when: (c) => c.variant !== "receipt" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "ribbonHeight", label: "Ribbon height", min: 24, max: 140, unit: "px", when: (c) => c.variant === "ribbon" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3b5bd9", "#0f766e", "#7048c8", "#1a1d2b"] },
        { type: "color", key: "series1", label: "Series 1", swatches: ["#3b5bd9", "#2f4b8f"] },
        { type: "color", key: "series2", label: "Series 2", swatches: ["#e8734a", "#c2553a"] },
        { type: "color", key: "series3", label: "Series 3", swatches: ["#1c9c86", "#0f766e"] },
        { type: "color", key: "series4", label: "Series 4", swatches: ["#d99a1c", "#b7791f"] },
        { type: "color", key: "series5", label: "Series 5", swatches: ["#8a5fd0", "#6d4bb0"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Soft fill", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, setConfig, tokens, status, info }) => (
    <>
      <div style={{ width: "100%", maxWidth: c.variant === "bars" ? 460 : c.variant === "receipt" ? 380 : 760, margin: "0 auto" }}>
        <CostBreakdown
          key={c.groupId}
          groups={status === "empty" ? [] : COSTS}
          defaultGroupId={c.groupId}
          onGroupChange={(groupId) => setConfig({ groupId })}
          period={PERIOD}
          previousLabel="November"
          showTakeaway={c.showTakeaway}
          variant={c.variant as CostBreakdownVariant}
          size={c.size}
          status={(status === "empty" ? "ready" : status) as CostBreakdownStatus}
          tokens={tokens}
        />
      </div>
      {c.variant === "ribbon" && info(<p>Point at a ribbon to follow it, click to open it. One that widens on the way down costs more than its share of requests.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["CostGroup"],
    data: `const groups: CostGroup[] = ${status === "empty" ? "[]" : ts(COSTS)};`,
    props: {
      groups: raw("groups"),
      defaultGroupId: c.groupId !== "model" ? c.groupId : undefined,
      period: PERIOD,
      previousLabel: "November",
      showTakeaway: c.showTakeaway ? undefined : false,
    },
  }),
  reactNote: "Client component. Every group should add up to the same total; the component adds up what it is given.",
  props: [
    { name: "groups", type: "CostGroup[]", description: "Ways to split the total. Each item has a cost, a request count, last period's cost and its parts." },
    { name: "defaultGroupId", type: "string", description: "The split shown first. Defaults to the first group." },
    { name: "defaultOpenId", type: "string", description: "The item open at the start." },
    { name: "onGroupChange", type: "(id: string) => void", description: "Called when another split is picked." },
    { name: "onSelect", type: "(item | null, group) => void", description: "Called when an item is opened or closed, e.g. to filter a chart." },
    { name: "title / period", type: "string", description: "Heading and the dates it covers." },
    { name: "previousLabel", type: "string", default: '"last month"', description: "What the change is measured against." },
    { name: "currency", type: "string", default: '"USD"', description: "ISO currency code." },
    { name: "showTakeaway", type: "boolean", default: "true", description: "One sentence about the item whose cost is most out of step with its requests." },
    { name: "variant", type: '"ribbon" | "bars" | "receipt"', default: '"ribbon"', description: "Requests against cost, a ranked list, or an itemised bill." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, ribbon height and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while costs are fetched." },
    { name: "tokens", type: "Partial<CostBreakdownTokens>", description: "Override any visual value, including the five series colours." },
  ],
  guidelines: {
    use: ["Keep to five items a split and fold the rest into Other.", "Name models the way your team says them.", "Use the receipt where finance reads it: exports, emails, a monthly summary."],
    avoid: ["A new colour order when the ranking changes. Colour belongs to the item.", "Splits that add up to different totals."],
    accessibility: ["Every value in the ribbon is also in the list below it, and the list works from the keyboard.", "Colour always sits beside a name.", "The change says up or down to screen readers."],
  },
  features: [{ title: "Shows what is out of step", items: ["Requests joined to cost", "By model, team or feature", "What each item is made of"] }],
  demo: {
    steps: [
      { action: "wait", label: "Few requests, most of the cost", hold: 1500 },
      { action: "click", target: nth(".fducb-row", 0), label: "What it is spent on", hold: 1700 },
      { action: "click", target: byText(".fducb-tabs button", "Team"), label: "The same total by team", hold: 1600 },
      { action: "config", patch: { variant: "receipt", groupId: "model" }, label: "Or as a receipt", hold: 2000 },
    ],
  },
});
