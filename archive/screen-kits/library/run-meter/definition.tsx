"use client";

import { useState } from "react";
import { RunPlayer } from "@/components/playground/run-player";
import { kitDefinition, SWATCH, ts, type KitPreviewProps } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { TASK, momentOf, useAgentRun } from "@/lib/agent-run-samples";
import { RUN_METER_BASE_TOKENS, RUN_METER_SIZES, RUN_METER_VARIANTS, RunMeter, resolveRunMeterTokens, runMeterTokensToStyle } from "./run-meter";
import type { RunMeterItem, RunMeterStatus, RunMeterVariant } from "./types";

const FINISHED = momentOf(8, 0, "done").items;
const LIVE = momentOf(5, 15).items;
const itemsFor = (state: string): RunMeterItem[] => (state === "empty" ? [] : state === "finished" ? FINISHED : LIVE);
const limitFor = (state: string) => (state === "near" ? 0.5 : state === "reached" ? 0.4 : 1);
const special = (s: string) => ["near", "reached", "finished", "empty"].includes(s);

function Demo({ config: c, tokens, status, top }: Pick<KitPreviewProps, "config" | "tokens" | "status" | "top">) {
  const run = useAgentRun();
  const [limit, setLimit] = useState(limitFor(status));
  const live = status === "ready";
  return (
    <>
      {live && top(<RunPlayer status={run.status} onStatus={run.setStatus} onRestart={run.restart} />)}
      <RunMeter
        items={live ? run.items : itemsFor(status)}
        title={c.variant === "receipt" ? "Skipper" : undefined}
        reference={TASK.reference}
        limit={c.showLimit ? (live ? run.limit : limit) : undefined}
        onLimitChange={live ? run.setLimit : setLimit}
        compare={c.showCompare ? TASK.byHand : undefined}
        variant={c.variant as RunMeterVariant}
        size={c.size}
        status={(special(status) ? "ready" : status) as RunMeterStatus}
        tokens={tokens}
      />
    </>
  );
}

export const runMeterDefinition = kitDefinition({
  slug: "run-meter",
  name: "Run meter",
  description:
    "How long the run has taken and what it has cost, step by step. Time is on top and cost below, joined by a ribbon, so a step that was quick but expensive stands out. Set a limit and the run pauses when it gets there.",
  file: "run-meter",
  component: "RunMeter",
  selector: ".fdrm",
  resolve: resolveRunMeterTokens,
  toStyle: runMeterTokensToStyle,
  baseTokens: RUN_METER_BASE_TOKENS,
  sizes: RUN_METER_SIZES,
  variants: RUN_METER_VARIANTS,
  defaultVariant: "ribbon",
  readyLabel: "Follows the run",
  states: [
    { value: "near", label: "Close to the limit", description: "Over 80% of the limit is used" },
    { value: "reached", label: "Limit reached", description: "The run pauses here" },
    { value: "finished", label: "Finished", description: "All eight steps" },
    { value: "empty", label: "Nothing used yet", description: "Before the first step" },
    { value: "loading", label: "Loading", description: "Placeholder while the figures are fetched" },
  ],
  stateToProp: (s) => (special(s) ? "ready" : s),
  options: { showLimit: true, showCompare: true },
  contentControls: [
    { type: "toggle", key: "showLimit", label: "Cost limit" },
    { type: "toggle", key: "showCompare", label: "Compare with doing it by hand", when: (c) => c.variant !== "line" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "barHeight", label: "Bar height", min: 6, max: 30, unit: "px", when: (c) => c.variant === "ribbon" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "timeColor", label: "Time", swatches: ["#3350c8", "#1f6f5c", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "costColor", label: "Cost", swatches: ["#14806f", "#a8560c", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "limitColor", label: "Limit warning", swatches: ["#a8560c", "#b3352e", "#9f4a6b"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover", swatches: ["#f5f7fc", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info, top }) => (
    <>
      <div style={{ maxWidth: 440 }}>
        <Demo key={status} config={c} tokens={tokens} status={status} top={top} />
      </div>
      {info(<p>Point at a step to see its share of the time and of the cost, or click to keep it. Choosing the sailing took nine seconds and cost the most.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["RunMeterItem"],
    data: `const items: RunMeterItem[] = ${ts(itemsFor(status))};`,
    imports: c.showLimit ? 'import { useState } from "react";' : undefined,
    hooks: c.showLimit ? `const [limit, setLimit] = useState(${limitFor(status)});` : undefined,
    props: {
      items: raw("items"),
      title: c.variant === "receipt" ? "Skipper" : undefined,
      reference: c.variant === "receipt" ? TASK.reference : undefined,
      limit: c.showLimit ? raw("limit") : undefined,
      onLimitChange: c.showLimit ? raw("setLimit") : undefined,
      compare: c.showCompare && c.variant !== "line" ? TASK.byHand : undefined,
    },
  }),
  reactNote: "Client component. The meter only shows the limit: pause the run yourself when the cost reaches it.",
  props: [
    { name: "items", type: "RunMeterItem[]", description: "Steps with their seconds and cost so far. Steps that used nothing are left out." },
    { name: "title / currency / reference", type: "string", description: "Heading, sign before costs, and small print on the receipt." },
    { name: "limit", type: "number", description: "The cost at which the run pauses. The meter warns from 80%." },
    { name: "onLimitChange / limitStep", type: "(limit: number) => void / number", default: "- / 0.25", description: "Adds buttons to raise or lower the limit." },
    { name: "compare", type: "string", description: "One line to compare with, e.g. the time it takes by hand." },
    { name: "activeId / onActiveChange", type: "string | null", description: "The step kept highlighted, e.g. the one open in Run steps." },
    { name: "variant", type: '"ribbon" | "receipt" | "line"', default: '"ribbon"', description: "Joined bars, an itemised slip, or one row." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, bar height and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Placeholder while the figures are fetched." },
    { name: "tokens", type: "Partial<RunMeterTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Show cost in money, not tokens.", "Set a limit on every run, and pause when it's reached rather than stopping.", "Use the receipt once a run has finished, for the record."],
    avoid: ["Comparing with work done by hand unless you've measured it.", "Mixing in money the agent spent on someone's behalf. That belongs with the step."],
    accessibility: ["Each step on the time bar is a button that reads out its time and cost.", "Very short steps keep a minimum width so they can be reached.", "Reaching the limit is announced."],
  },
  features: [{ title: "Time against cost", items: ["A ribbon per step", "A limit people can change mid-run", "A receipt for finished runs"] }],
  demo: {
    steps: [
      { action: "wait", label: "Time above, cost below", hold: 1100 },
      { action: "click", target: nth(".fdrm-bar[data-kind='time'] button", 3), label: "Slow, but cheap", hold: 1700 },
      { action: "click", target: nth(".fdrm-bar[data-kind='time'] button", 4), label: "Quick, but the dearest step", hold: 1900 },
      { action: "click", target: ".fdrm-stepper button[aria-label='Raise the limit']", label: "Raise the limit", hold: 1300 },
      { action: "config", patch: { variant: "receipt", state: "finished" }, label: "A receipt when it's done", hold: 2200 },
    ],
  },
});
