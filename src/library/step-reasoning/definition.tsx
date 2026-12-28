"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts, type KitPreviewProps } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { reasonsFor, type SailingId } from "@/lib/agent-run-samples";
import { STEP_REASONING_BASE_TOKENS, STEP_REASONING_SIZES, STEP_REASONING_VARIANTS, StepReasoning, resolveStepReasoningTokens, stepReasoningTokensToStyle } from "./step-reasoning";
import type { StepReasoningStatus, StepReasoningVariant } from "./types";

const reasonsIn = (c: { showUnsure?: boolean }, pick: SailingId = "northline", by?: string) =>
  reasonsFor(pick, by).map((r) => (c.showUnsure ? r : { ...r, unsure: undefined }));

function Demo({ config: c, tokens, status }: Pick<KitPreviewProps, "config" | "tokens" | "status">) {
  const [pick, setPick] = useState<SailingId>(status === "changed" ? "blue" : "northline");
  return (
    <StepReasoning
      reasons={reasonsIn(c, pick, pick === "northline" ? undefined : "Mara Lindqvist")}
      defaultReasonId="choose"
      onPick={c.canPick ? (_, option) => setPick(option as SailingId) : undefined}
      variant={c.variant as StepReasoningVariant}
      size={c.size}
      status={(status === "changed" ? "ready" : status) as StepReasoningStatus}
      tokens={tokens}
    />
  );
}

export const stepReasoningDefinition = kitDefinition({
  slug: "step-reasoning",
  name: "Step reasoning",
  description:
    "Why the agent did what it did, in a sentence or two. The words that rest on something it read are marked; click them to see the source. When it had a choice, the options it turned down are listed with the reason, and you can pick another one.",
  file: "step-reasoning",
  component: "StepReasoning",
  selector: ".fdsr",
  resolve: resolveStepReasoningTokens,
  toStyle: stepReasoningTokensToStyle,
  baseTokens: STEP_REASONING_BASE_TOKENS,
  sizes: STEP_REASONING_SIZES,
  variants: STEP_REASONING_VARIANTS,
  defaultVariant: "note",
  readyLabel: "Ready",
  states: [
    { value: "changed", label: "Changed by a person", description: "Someone picked another option" },
    { value: "loading", label: "Loading", description: "Placeholder while the reasoning is fetched" },
  ],
  stateToProp: (s) => (s === "changed" ? "ready" : s),
  options: { canPick: true, showUnsure: true },
  contentControls: [
    { type: "toggle", key: "canPick", label: "Let people change the pick" },
    { type: "toggle", key: "showUnsure", label: "Say what it isn't sure of" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "markColor", label: "Marker", swatches: ["#ffe9a8", "#d5e6ff", "#d3efdd", "#ffdccf"] },
        { type: "color", key: "accentColor", label: "Picked option", swatches: ["#3350c8", "#1f6f5c", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover", swatches: ["#f5f7fc", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: 460 }}>
        <Demo key={status} config={c} tokens={tokens} status={status} />
      </div>
      {info(<p>Click the marked words to see where they come from. Pick another sailing with Use this, or move between steps with the arrows.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["StepReason"],
    data: `const reasons: StepReason[] = ${ts(status === "changed" ? reasonsIn(c, "blue", "Mara Lindqvist") : reasonsIn(c))};`,
    props: { reasons: raw("reasons"), defaultReasonId: "choose", onPick: c.canPick ? raw("(reasonId, optionId) => console.log(reasonId, optionId)") : undefined },
  }),
  reactNote: "Client component. onPick only reports the choice: update pickedId in your data to show it.",
  props: [
    { name: "reasons", type: "StepReason[]", description: "One per step: because (plain words, or words tied to a source), sources, options and doubts." },
    { name: "reasonId / defaultReasonId / onReasonChange", type: "string", description: "Which step's reasoning is shown." },
    { name: "onPick", type: "(reasonId, optionId) => void", description: "Adds Use this to the other options. Leave it out once it's too late to change." },
    { name: "variant", type: '"note" | "margin" | "line"', default: '"note"', description: "A card, text beside a step, or one sentence that opens." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Placeholder while the reasoning is fetched." },
    { name: "tokens", type: "Partial<StepReasoningTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Two sentences at most. Put figures in the options.", "Mark only words that rest on something the agent read, and quote it exactly.", "Say what the agent isn't sure of. It tells people where to check."],
    avoid: ["Showing the model's raw thinking. Summarise it for the person who has to answer for the result.", "Leaving Use this on after the step has run."],
    accessibility: ["Marked words are buttons that say whether their source is open.", "The picked option is written out, not only filled in.", "Each Use this button names its option."],
  },
  features: [{ title: "Reasoning you can check", items: ["Marked words open their source", "Options it turned down, and why", "Pick another option before it acts"] }],
  demo: {
    steps: [
      { action: "wait", label: "Why it chose Northline", hold: 1300 },
      { action: "click", target: ".fdsr-fact", label: "The contract it relied on", hold: 1900 },
      { action: "click", target: nth(".fdsr-use", 0), label: "Pick another sailing", hold: 1800 },
      { action: "click", target: ".fdsr-nav button", label: "The step before", hold: 1700 },
    ],
  },
});
