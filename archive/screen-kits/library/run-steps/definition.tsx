"use client";

import { RunPlayer } from "@/components/playground/run-player";
import { kitDefinition, SWATCH, ts, type KitPreviewProps } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { momentOf, useAgentRun } from "@/lib/agent-run-samples";
import { RUN_STEPS_BASE_TOKENS, RUN_STEPS_SIZES, RUN_STEPS_VARIANTS, RunSteps, resolveRunStepsTokens, runStepsTokensToStyle } from "./run-steps";
import type { RunStep, RunStepsStatus, RunStepsVariant } from "./types";

const LIVE = momentOf(5, 15).steps;
/** The second booking failed and the agent stopped to ask. */
const FAILED: RunStep[] = LIVE.map((s) =>
  s.id === "book"
    ? { ...s, state: "failed", seconds: 20, reason: "Northline refused the second container.", calls: s.calls?.map((c, i) => (i === 1 ? { ...c, state: "failed", got: "The booking form asked for a customs code we don't have", seconds: 9 } : c)) }
    : s,
);
const stepsFor = (state: string) => (state === "failed" ? FAILED : state === "finished" ? momentOf(8, 0, "done").steps : state === "empty" ? [] : LIVE);
const special = (s: string) => ["failed", "finished", "empty"].includes(s);

function Demo({ config: c, tokens, status, top }: Pick<KitPreviewProps, "config" | "tokens" | "status" | "top">) {
  const run = useAgentRun();
  const live = status === "running";
  const props = { defaultOpenId: c.startOpen ? (status === "failed" ? "book" : "compare") : null, variant: c.variant as RunStepsVariant, size: c.size, tokens };
  return (
    <>
      {live && top(<RunPlayer status={run.status} onStatus={run.setStatus} onRestart={run.restart} />)}
      {live ? (
        <RunSteps {...props} steps={run.steps} status={run.status === "running" ? "running" : "paused"} />
      ) : (
        <RunSteps {...props} steps={stepsFor(status)} status={(special(status) ? "running" : status) as RunStepsStatus} onMarkDone={() => {}} onRetry={() => {}} />
      )}
    </>
  );
}

export const runStepsDefinition = kitDefinition({
  slug: "run-steps",
  name: "Run steps",
  description:
    "What the agent has done, is doing and will do next. Each step has a one-line reason and opens to show the tools it used: what it asked, and what came back. The line is solid where the agent has been and dotted ahead, and it loops where something had to be tried again.",
  file: "run-steps",
  component: "RunSteps",
  selector: ".fdrs",
  resolve: resolveRunStepsTokens,
  toStyle: runStepsTokensToStyle,
  baseTokens: RUN_STEPS_BASE_TOKENS,
  sizes: RUN_STEPS_SIZES,
  variants: RUN_STEPS_VARIANTS,
  defaultVariant: "thread",
  readyLabel: "Follows the run",
  readyValue: "running",
  states: [
    { value: "paused", label: "Paused", description: "Stopped in the middle of a step" },
    { value: "person", label: "You have control", description: "A person does the current step" },
    { value: "failed", label: "Step failed", description: "The agent couldn't carry on" },
    { value: "finished", label: "Finished", description: "Every step is done" },
    { value: "empty", label: "No steps yet", description: "The run has only just started" },
    { value: "loading", label: "Loading", description: "Placeholder while the run is fetched" },
  ],
  stateToProp: (s) => (special(s) ? "running" : s),
  options: { startOpen: true },
  contentControls: [{ type: "toggle", key: "startOpen", label: "Start with a step open", when: (c) => c.variant !== "now" }],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "nodeSize", label: "Icon size", min: 20, max: 40, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "agentColor", label: "Agent", swatches: ["#3350c8", "#1f6f5c", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "personColor", label: "Person", swatches: ["#b4531f", "#9f4a6b", "#0f7f66"] },
        { type: "color", key: "failedColor", label: "Failed", swatches: ["#b3352e", "#9a3412", "#be185d"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Tool calls and hover", swatches: ["#f5f7fc", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info, top }) => (
    <>
      <div style={{ maxWidth: 640 }}>
        <Demo key={`${status}-${c.startOpen}`} config={c} tokens={tokens} status={status} top={top} />
      </div>
      {info(<p>Open a step to see the tools it used. On Compared other sailings, one carrier didn&apos;t answer, so the line loops back. Press Play the run to watch the next steps happen.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["RunStep"],
    data: `const steps: RunStep[] = ${ts(stepsFor(status))};`,
    props: { steps: raw("steps"), defaultOpenId: c.startOpen && c.variant !== "now" ? (status === "failed" ? "book" : "compare") : undefined },
  }),
  reactNote: "Client component. Replace the steps as events arrive from your agent; open and closed steps stay as they are.",
  props: [
    { name: "steps", type: "RunStep[]", description: "Steps in order: title, one-line reason, state, time, cost and tool calls. A failed call inside a finished step draws a loop." },
    { name: "title / currency", type: "string", default: '"Steps" / "$"', description: "Heading, and the sign before costs in the table." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null", description: "Which step is open. One at a time." },
    { name: "onMarkDone", type: "(id: string) => void", description: "Adds Mark as done to the current step while a person has control." },
    { name: "onRetry", type: "(id: string) => void", description: "Adds Try again to a failed step." },
    { name: "variant", type: '"thread" | "table" | "now"', default: '"thread"', description: "One line of steps, dense rows with cost, or only the step in hand." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, icon and type size." },
    { name: "status", type: '"running" | "paused" | "person" | "loading"', default: '"running"', description: "How the current step is drawn." },
    { name: "tokens", type: "Partial<RunStepsTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Write steps as things a manager would say: Compared other sailings, not http_get.", "Show the steps still to come, so people can step in before something happens.", "Keep failed attempts. The loop tells people where to look twice."],
    avoid: ["One step per tool call. Group the calls that serve one purpose.", "Reasons longer than a sentence. Use Step reasoning for the rest."],
    accessibility: ["Steps are an ordered list of buttons that say whether they're open.", "Retries, failures and who did a step are written out as well as drawn.", "Nothing moves on its own; the current step is marked with a label."],
  },
  features: [{ title: "Follow it at a glance", items: ["Solid line behind, dotted ahead", "A loop where it tried again", "What each tool was asked, and what it said"] }],
  demo: {
    config: { startOpen: false },
    steps: [
      { action: "wait", label: "Five steps done, three to go", hold: 1200 },
      { action: "click", target: nth(".fdrs-row", 3), label: "One carrier didn't answer the first time", hold: 2200 },
      { action: "click", target: nth(".fdrs-row", 2), label: "What it asked, and what came back", hold: 1800 },
      { action: "config", patch: { variant: "table" }, label: "As a table, with cost", hold: 1600 },
      { action: "config", patch: { variant: "now" }, label: "Only the step in hand", hold: 1000 },
      { action: "click", target: ".fdrs-near[data-where='before']", label: "Look back one", hold: 1600 },
    ],
  },
});
