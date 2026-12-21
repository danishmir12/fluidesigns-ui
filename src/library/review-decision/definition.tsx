"use client";

import { useState, type ReactNode } from "react";
import { kitDefinition, SWATCH, ts, type AnyConfig } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { LABELS } from "@/lib/annotation-samples";
import {
  REVIEW_DECISION_BASE_TOKENS,
  REVIEW_DECISION_SIZES,
  REVIEW_DECISION_VARIANTS,
  ReviewDecision,
  resolveReviewDecisionTokens,
  reviewDecisionTokensToStyle,
} from "./review-decision";
import type { DecisionLabel, ReviewDecisionStatus, ReviewDecisionValue, ReviewDecisionVariant } from "./types";

const labels: DecisionLabel[] = LABELS.map(({ id, name, color, key }) => ({ id, name, color, key }));
const DECIDED: ReviewDecisionValue = { type: "fixed", label: "grasp", note: "Fingers close at 4.6 s, see §2.2" };

function Preview({ c, tokens, status, info }: { c: AnyConfig; tokens: Record<string, unknown>; status: string; info: (n: ReactNode) => ReactNode }) {
  const [value, setValue] = useState<ReviewDecisionValue | null>(status === "decided" ? DECIDED : null);
  const [log, setLog] = useState<string[]>([]);
  return (
    <>
      <div style={{ maxWidth: 420 }}>
        <ReviewDecision
          labels={labels}
          currentLabel={c.split ? null : "grasp"}
          value={value}
          onDecide={(d) => {
            setValue(d);
            setLog((l) => [...l, `${d.type}${d.label ? ` ${d.label}` : ""}${d.reason ? ` (${d.reason})` : ""}`]);
          }}
          onUndo={() => {
            setValue(null);
            setLog((l) => [...l, "undo"]);
          }}
          showNote={c.showNote}
          showShortcuts={c.showShortcuts}
          variant={c.variant as ReviewDecisionVariant}
          size={c.size}
          status={(status === "decided" ? "ready" : status) as ReviewDecisionStatus}
          tokens={tokens}
        />
      </div>
      {info(
        <>
          <p>Press A to accept, F then 1–5 to fix, R to reject, U to undo. Keys are ignored while you type a note.</p>
          {log.length > 0 && <p className="text-muted">{log.slice(-4).join(" · ")}</p>}
        </>,
      )}
    </>
  );
}

export const reviewDecisionDefinition = kitDefinition({
  slug: "review-decision",
  name: "Review decision",
  description:
    "Accept, fix or reject one segment, from the keyboard. Fix opens the label set with number keys; reject asks why. Every decision can carry a note for the annotators and be undone.",
  file: "review-decision",
  component: "ReviewDecision",
  selector: ".fdrd",
  resolve: resolveReviewDecisionTokens,
  toStyle: reviewDecisionTokensToStyle,
  baseTokens: REVIEW_DECISION_BASE_TOKENS,
  sizes: REVIEW_DECISION_SIZES,
  variants: REVIEW_DECISION_VARIANTS,
  defaultVariant: "buttons",
  readyLabel: "Ready",
  states: [
    { value: "decided", label: "Decided", description: "Outcome with the note and Undo" },
    { value: "saving", label: "Saving", description: "Spinner while the decision is sent" },
    { value: "disabled", label: "Disabled", description: "Nothing selected yet" },
  ],
  stateToProp: (s) => (s === "decided" ? "ready" : s),
  options: { showNote: true, showShortcuts: true, split: false },
  contentControls: [
    { type: "toggle", key: "split", label: "People split (no consensus)" },
    { type: "toggle", key: "showNote", label: "Note for annotators" },
    { type: "toggle", key: "showShortcuts", label: "Key hints" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 22, unit: "px" },
        { type: "slider", key: "height", label: "Button height", min: 28, max: 52, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "acceptColor", label: "Accept", swatches: ["#12805c", "#15803d", "#2a4bd7"] },
        { type: "color", key: "fixColor", label: "Fix", swatches: ["#b86e00", "#a16207", "#7c3aed"] },
        { type: "color", key: "rejectColor", label: "Reject", swatches: ["#cf3b2c", "#b91c1c", "#be185d"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Drawer", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config, tokens, status, info }) => <Preview key={`${status}-${config.split}`} c={config} tokens={tokens} status={status} info={info} />,
  usage: (c, _tok, status) => ({
    imports: `import { useState } from "react";`,
    types: ["DecisionLabel", "ReviewDecisionValue"],
    data: `const labels: DecisionLabel[] = ${ts(labels)};`,
    hooks: `const [decision, setDecision] = useState<ReviewDecisionValue | null>(${status === "decided" ? ts(DECIDED) : "null"});`,
    props: {
      labels: raw("labels"),
      currentLabel: c.split ? raw("null") : "grasp",
      value: raw("decision"),
      onDecide: raw("setDecision"),
      onUndo: raw("() => setDecision(null)"),
      showNote: c.showNote ? undefined : false,
      showShortcuts: c.showShortcuts ? undefined : false,
    },
  }),
  reactNote: "Interactive client component. With `hotkeys` on (the default) A, F, R and U work anywhere on the page except in text fields; turn it off when two reviews share a page.",
  props: [
    { name: "labels", type: "DecisionLabel[]", description: "The label set offered when fixing, with optional number keys." },
    { name: "currentLabel", type: "string | null", description: "The label under review. Null means people split, so Accept opens the label picker." },
    { name: "value / onDecide", type: "ReviewDecisionValue / (d) => void", description: "Controlled decision, or leave value undefined and listen." },
    { name: "onUndo", type: "() => void", description: "Called from the outcome's Undo (or U)." },
    { name: "rejectReasons", type: "string[]", description: "Reasons offered when rejecting." },
    { name: "showNote", type: "boolean", default: "true", description: "Note for the annotators while fixing or rejecting." },
    { name: "showShortcuts / hotkeys", type: "boolean", default: "true", description: "Key hints, and page-wide shortcuts." },
    { name: "variant", type: '"buttons" | "segmented" | "compact"', default: '"buttons"', description: "Outlined buttons, a joined control, or icon buttons." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Button height and type size." },
    { name: "status", type: '"ready" | "saving" | "disabled"', default: '"ready"', description: "Saving shows a spinner and blocks input." },
    { name: "tokens", type: "Partial<ReviewDecisionTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Make Accept the filled button; it's the right answer most of the time.", "Always ask for a reason on reject, so annotators learn from it.", "Pair with the Guideline card so the rule is beside the button."],
    avoid: ["Confirm dialogs. Undo is faster and safer.", "Hotkeys on two instances at once; only one should listen."],
    accessibility: ["Fix and Reject report aria-expanded for their drawers.", "The outcome is a live status, so screen readers hear 'Accepted as Grasp'.", "Shortcuts never fire while typing in a field."],
  },
  features: [
    { title: "Keyboard first", items: ["A, F, R, U and 1–9", "Esc backs out of a drawer", "Key hints you can hide"] },
    { title: "Feedback loop", items: ["Reject reasons", "Note for the annotators", "Undo instead of confirm"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Grasp is the consensus", hold: 1200 },
      { action: "click", target: ".fdrd-btn[data-tone='fixed']", label: "Fix it", hold: 1200 },
      { action: "type", target: ".fdrd-note", text: "Hand only touches the lid", label: "Leave a note", hold: 900 },
      { action: "click", target: byText(".fdrd-label", "Reach"), label: "It's a Reach", hold: 1500 },
      { action: "click", target: ".fdrd-undo", label: "Undo", hold: 1000 },
      { action: "click", target: ".fdrd-btn[data-tone='rejected']", label: "Reject", hold: 900 },
      { action: "click", target: byText(".fdrd-reason", "Wrong boundaries"), label: "Wrong boundaries", hold: 800 },
      { action: "click", target: ".fdrd-confirm", label: "Rejected", hold: 1500 },
    ],
  },
  clips: [
    {
      id: "decision-segmented",
      title: "Segmented, like a rating bar",
      trigger: "hover",
      config: { variant: "segmented" },
      steps: [
        { action: "click", target: ".fdrd-btn[data-tone='accepted']", label: "Accept", hold: 1200 },
        { action: "click", target: ".fdrd-undo", label: "Undo", hold: 800 },
      ],
    },
  ],
});
