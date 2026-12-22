"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { REQUESTS, VERSIONS } from "@/lib/deployment-samples";
import { TRAFFIC_SPLIT_BASE_TOKENS, TRAFFIC_SPLIT_SIZES, TRAFFIC_SPLIT_VARIANTS, TrafficSplit, trafficSplitTokensToStyle, resolveTrafficSplitTokens } from "./traffic-split";
import type { ModelVersion, TrafficSplitStatus, TrafficSplitVariant } from "./types";

const SURFACES = ["#f5f7fd", "#f6f8f7", "#faf7f2"];
const BORDERS = ["#e2e6f3", "#dfe8e4", "#ebe5da"];

const versionsFor = (status: string): ModelVersion[] =>
  VERSIONS["ward-notes"].map((v, i) => (status === "single" ? { ...v, share: i === 0 ? 100 : 0, errorRate: i === 0 ? 0.2 : v.errorRate, p95Ms: i === 0 ? 410 : v.p95Ms } : v));

export const trafficSplitDefinition = kitDefinition({
  slug: "traffic-split",
  name: "Traffic split",
  description:
    "Which versions are live and how much traffic each one gets. Drag the edge to move traffic, then apply it. Roll back to any earlier version in two clicks, and undo it in one.",
  file: "traffic-split",
  component: "TrafficSplit",
  selector: ".fdts",
  resolve: resolveTrafficSplitTokens,
  toStyle: trafficSplitTokensToStyle,
  baseTokens: TRAFFIC_SPLIT_BASE_TOKENS,
  sizes: TRAFFIC_SPLIT_SIZES,
  variants: TRAFFIC_SPLIT_VARIANTS,
  defaultVariant: "flow",
  readyLabel: "New version on trial",
  states: [
    { value: "single", label: "One version live", description: "All traffic on the newest" },
    { value: "failing", label: "Change fails", description: "Applying throws; traffic stays put" },
    { value: "locked", label: "View only", description: "No permission to move traffic" },
    { value: "loading", label: "Loading", description: "Skeleton while versions are fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "locked" ? s : "ready"),
  options: { showRequests: true },
  contentControls: [
    { type: "toggle", key: "showRequests", label: "Requests a minute", when: (c) => c.variant === "flow" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 50, max: 96, unit: "px", when: (c) => c.variant !== "bar" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Apply button", swatches: ["#3450d8", "#0f766e", "#6d4bb0", "#161d38"] },
        { type: "color", key: "newColor", label: "Newest version", swatches: ["#e08a3c", "#d9577e", "#2a9d8f"] },
        { type: "color", key: "stableColor", label: "Version before", swatches: ["#4a63e0", "#0f766e", "#6d4bb0"] },
        { type: "color", key: "alertColor", label: "Too many errors", swatches: ["#c4343c", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and quiet areas", swatches: SURFACES },
        { type: "color", key: "borderColor", label: "Border", swatches: BORDERS },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "bar" ? 420 : 720 }}>
        <TrafficSplit
          key={status}
          versions={versionsFor(status)}
          requestsPerMinute={c.showRequests ? REQUESTS["ward-notes"] : undefined}
          onApply={async () => {
            await new Promise((r) => setTimeout(r, 500));
            if (status === "failing") throw new Error("Refused");
          }}
          variant={c.variant as TrafficSplitVariant}
          size={c.size}
          status={(status === "loading" || status === "locked" ? status : "ready") as TrafficSplitStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Drag the dark edge, or focus it and use the arrow keys. Nothing moves until you press Apply. Rolling back asks once, and can be undone.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["ModelVersion"],
    data: `const versions: ModelVersion[] = ${ts(versionsFor(status))};`,
    props: {
      versions: raw("versions"),
      requestsPerMinute: c.showRequests && c.variant === "flow" ? REQUESTS["ward-notes"] : undefined,
      onApply: raw(`async (shares) => {\n    await fetch("/api/traffic", { method: "PUT", body: JSON.stringify(shares) });\n  }`),
    },
  }),
  reactNote: "Client component. It keeps its own split after the first render; change its key to load another model.",
  props: [
    { name: "versions", type: 'ModelVersion[]', description: "Newest first, with share, error rate and speed. Shares add up to 100." },
    { name: "requestsPerMinute", type: 'number', description: "Shown where the ribbons start." },
    { name: "errorLimit", type: 'number', default: '2', description: "Error rate at which a version is marked." },
    { name: "onApply", type: '(shares, reason) => void | Promise<void>', description: "Saves a new split. If it throws, traffic stays where it was." },
    { name: "variant", type: '"flow" | "list" | "bar"', default: '"flow"', description: "With ribbons, without them, or only the split." },
    { name: "status", type: '"ready" | "locked" | "loading"', default: '"ready"', description: "Locked can be read but not changed." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<TrafficSplitTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Start a new version on a small share and watch its errors.", "Keep the last good version deployed, so rolling back is instant.", "Write the note as what changed for users."],
    avoid: ["Applying while someone drags. Moving traffic is a decision.", "More than three live versions at once."],
    accessibility: ["Each edge is a slider with arrow, Page Up and Page Down keys.", "The new split is read out before it is applied.", "Rolling back asks for confirmation and moves focus to the button."],
  },
  features: [{ title: "Move traffic safely", items: ["Drag to split, apply when ready", "Roll back in two clicks, undo in one", "Marks the version with too many errors"] }],
  demo: {
    steps: [
      { action: "wait", label: "v2.4 has a tenth of the traffic", hold: 1400 },
      { action: "click", target: nth(".fdts-act button", 1), label: "Its errors are high: roll back", hold: 1500 },
      { action: "click", target: byText(".fdts-main", "Roll back"), label: "Confirm once", hold: 2000 },
      { action: "click", target: byText(".fdts-quiet", "Undo"), label: "And back again if you need to", hold: 1600 },
    ],
  },
});
