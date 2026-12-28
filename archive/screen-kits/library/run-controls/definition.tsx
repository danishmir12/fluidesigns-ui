"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, type KitPreviewProps } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { AGENT, PERSON } from "@/lib/agent-run-samples";
import { RUN_CONTROLS_BASE_TOKENS, RUN_CONTROLS_SIZES, RUN_CONTROLS_VARIANTS, RunControls, resolveRunControlsTokens, runControlsTokensToStyle } from "./run-controls";
import type { RunControlsStatus, RunControlsVariant } from "./types";

const DOING: Record<RunControlsStatus, string> = {
  running: "Booking container 2 of 3 with Northline",
  paused: "Next: book container 2 of 3",
  person: "Book container 2 of 3 with Northline",
  stopped: "5 of 8 steps done",
  done: "Three containers arrive 6 January",
};
const KEEPS = "1 of 3 containers booked, for Oakline Furniture";
const LEAVES = "Two bookings, and the emails to customers";

/** Keeps the line under the status in step with the controls. */
function Demo({ config: c, tokens, status }: Pick<KitPreviewProps, "config" | "tokens" | "status">) {
  const [now, setNow] = useState(status as RunControlsStatus);
  return (
    <RunControls
      agent={AGENT}
      person={PERSON}
      doing={c.showDoing ? DOING[now] : undefined}
      keeps={KEEPS}
      leaves={LEAVES}
      status={now}
      onStatusChange={setNow}
      onStop={() => setNow("stopped")}
      onRestart={() => setNow("running")}
      variant={c.variant as RunControlsVariant}
      size={c.size}
      tokens={tokens}
    />
  );
}

export const runControlsDefinition = kitDefinition({
  slug: "run-controls",
  name: "Run controls",
  description:
    "Pause the agent, stop it, or take over and do a step yourself. The switch shows who has control at any moment: blue for the agent, orange for a person. Stopping first says what stays done and what won't happen.",
  file: "run-controls",
  component: "RunControls",
  selector: ".fdrc",
  resolve: resolveRunControlsTokens,
  toStyle: runControlsTokensToStyle,
  baseTokens: RUN_CONTROLS_BASE_TOKENS,
  sizes: RUN_CONTROLS_SIZES,
  variants: RUN_CONTROLS_VARIANTS,
  defaultVariant: "bar",
  readyLabel: "Working",
  readyValue: "running",
  stateProp: "defaultStatus",
  states: [
    { value: "paused", label: "Paused", description: "Waiting for Resume" },
    { value: "person", label: "You have control", description: "A person took over" },
    { value: "stopped", label: "Stopped", description: "Ended early" },
    { value: "done", label: "Done", description: "Every step is finished" },
  ],
  options: { showDoing: true },
  contentControls: [{ type: "toggle", key: "showDoing", label: "Say what it's doing" }],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "controlHeight", label: "Button height", min: 26, max: 48, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "agentColor", label: "Agent", swatches: ["#3350c8", "#1f6f5c", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "personColor", label: "Person", swatches: ["#b4531f", "#9f4a6b", "#0f7f66"] },
        { type: "color", key: "stopColor", label: "Stop", swatches: ["#b3352e", "#9a3412", "#1b1f2a"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Switch and hover", swatches: ["#f5f7fc", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "panel" ? 340 : undefined }}>
        <Demo key={status} config={c} tokens={tokens} status={status} />
      </div>
      {info(<p>Press Take over, then Hand back to leave the agent a note. Stop asks before it does anything.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    props: {
      agent: raw(JSON.stringify(AGENT)),
      person: raw(JSON.stringify(PERSON)),
      doing: c.showDoing ? DOING[status as RunControlsStatus] : undefined,
      keeps: KEEPS,
      leaves: LEAVES,
    },
  }),
  reactNote: "Client component. Without status it keeps its own; pass status and onStatusChange to drive it from your run.",
  props: [
    { name: "agent / person", type: "{ name, avatarUrl? }", description: "The two parties. Without a picture the agent gets a small face whose eyes follow its status." },
    { name: "doing", type: "string", description: "What is happening now, in a few words." },
    { name: "keeps / leaves", type: "string", description: "What stays done and what won't happen. Shown before stopping." },
    { name: "status / defaultStatus / onStatusChange", type: '"running" | "paused" | "person" | "stopped" | "done"', default: '"running"', description: "Controlled or not." },
    { name: "onStop", type: '(mode: "after-step" | "now") => void', description: "How to stop. With after-step, set the status to stopped once the step ends." },
    { name: "stopping", type: "boolean", default: "false", description: "A stop after this step is pending." },
    { name: "onHandBack", type: "(note: string) => void", description: "Control returns to the agent, with the note for it." },
    { name: "onRestart", type: "() => void", description: "Adds Run again once the run has ended." },
    { name: "variant", type: '"bar" | "panel" | "pill"', default: '"bar"', description: "One row, stacked, or a floating dark pill." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Button height, padding and type size." },
    { name: "tokens", type: "Partial<RunControlsTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Keep it in view for the whole run. People trust an agent they can stop.", "Say what stays done in keeps. That is what people worry about when they press Stop.", "Pass the hand-back note to the agent before it takes its next step."],
    avoid: ["Pausing halfway through something that can't be left half done. Finish it, then pause.", "Hiding Take over in a menu."],
    accessibility: ["The status is announced when it changes.", "Who has control is written out, not only shown by colour.", "Escape closes the stop and hand-back drawers."],
  },
  features: [{ title: "Always clear who has control", items: ["One switch for take over and hand back", "Says what stays done before stopping", "A note for the agent on hand-back"] }],
  demo: {
    steps: [
      { action: "wait", label: "The agent is booking", hold: 1100 },
      { action: "click", target: byText(".fdrc-btn", "Pause"), label: "Pause", hold: 1300 },
      { action: "click", target: byText(".fdrc-switch button", "Take over"), label: "Take over", hold: 1500 },
      { action: "click", target: byText(".fdrc-switch button", "Hand back"), label: "Hand back, with a note", hold: 900 },
      { action: "type", target: ".fdrc-drawer textarea", text: "Booked container 2 by phone.", label: "Tell it what changed", hold: 900 },
      { action: "click", target: byText(".fdrc-drawer .fdrc-btn", "Hand back"), label: "It carries on", hold: 1300 },
      { action: "click", target: byText(".fdrc-btn", "Stop"), label: "Stop says what stays done", hold: 2200 },
    ],
  },
});
