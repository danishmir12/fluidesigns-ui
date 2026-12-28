"use client";

import { useState, type ReactNode } from "react";
import { kitDefinition, SWATCH, ts, type AnyConfig } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { LABELS, REVIEWER } from "@/lib/annotation-samples";
import {
  REVIEW_DECISION_BASE_TOKENS,
  REVIEW_DECISION_SIZES,
  REVIEW_DECISION_VARIANTS,
  ReviewDecision,
  resolveReviewDecisionTokens,
  reviewDecisionTokensToStyle,
} from "./review-decision";
import type { DecisionLabel, ReviewDecisionStatus, ReviewDecisionValue, ReviewDecisionVariant } from "./types";

const labels: DecisionLabel[] = LABELS.map(({ id, name, color }) => ({ id, name, color }));
const reviewer = { name: REVIEWER.name, avatarUrl: REVIEWER.avatarUrl };
const DECIDED: ReviewDecisionValue = { type: "fixed", label: "grasp", note: "Fingers close at 4.6 s, see §2.2" };

function Preview({ c, tokens, status, info }: { c: AnyConfig; tokens: Record<string, unknown>; status: string; info: (n: ReactNode) => ReactNode }) {
  const [value, setValue] = useState<ReviewDecisionValue | null>(status === "decided" ? DECIDED : null);
  const [log, setLog] = useState<string[]>([]);
  return (
    <>
      <div style={{ maxWidth: 380, padding: 16, border: "1px solid #ebebeb", borderRadius: 12, background: "#ffffff" }}>
        <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 1.45, color: "#6e6e73" }}>
          <span style={{ display: "block", color: "#1c1c1e", fontWeight: 500 }}>{c.split ? "No agreement on this span" : "Is this a grasp?"}</span>
          00:04.4 to 00:06.2
        </p>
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
          reviewer={c.showReviewer ? reviewer : undefined}
          variant={c.variant as ReviewDecisionVariant}
          size={c.size}
          status={(status === "decided" ? "ready" : status) as ReviewDecisionStatus}
          tokens={tokens}
        />
      </div>
      {info(
        <>
          <p>Accept takes the consensus label. Fix opens the label set, Reject asks why; both take an optional note. Undo brings the buttons back.</p>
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
    "Accept, fix or reject one segment. Accept carries the label it confirms; Fix opens the label set; Reject asks what's wrong. Every decision leaves a quiet receipt with who decided, the note for the annotators, and Undo.",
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
  options: { showNote: true, showReviewer: true, split: false },
  contentControls: [
    { type: "toggle", key: "split", label: "People split (no consensus)" },
    { type: "toggle", key: "showNote", label: "Note for annotators" },
    { type: "toggle", key: "showReviewer", label: "Reviewer on the receipt" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 22, unit: "px" },
        { type: "slider", key: "height", label: "Button height", min: 26, max: 48, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "acceptColor", label: "Accept", swatches: ["#1d7f4f", "#0f766e", "#3b5bdb"] },
        { type: "color", key: "fixColor", label: "Fix", swatches: ["#94600f", "#a16207", "#7048e8"] },
        { type: "color", key: "rejectColor", label: "Reject", swatches: ["#c0362f", "#be185d", "#9a3412"] },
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
    data: `const labels: DecisionLabel[] = ${ts(labels)};${c.showReviewer ? `\n\nconst reviewer = ${ts(reviewer)};` : ""}`,
    hooks: `const [decision, setDecision] = useState<ReviewDecisionValue | null>(${status === "decided" ? ts(DECIDED) : "null"});`,
    props: {
      labels: raw("labels"),
      currentLabel: c.split ? raw("null") : "grasp",
      value: raw("decision"),
      onDecide: raw("setDecision"),
      onUndo: raw("() => setDecision(null)"),
      showNote: c.showNote ? undefined : false,
      reviewer: c.showReviewer ? raw("reviewer") : undefined,
    },
  }),
  reactNote: "Interactive client component. Plain buttons: Tab and Enter work, and nothing listens on the page, so several can share a screen.",
  props: [
    { name: "labels", type: "DecisionLabel[]", description: "The label set offered when fixing." },
    { name: "currentLabel", type: "string | null", description: "The label under review. Null means people split, so Accept opens the label picker." },
    { name: "value / onDecide", type: "ReviewDecisionValue / (d) => void", description: "Controlled decision, or leave value undefined and listen." },
    { name: "onUndo", type: "() => void", description: "Called from the receipt's Undo." },
    { name: "rejectReasons", type: "string[]", description: "Reasons offered when rejecting." },
    { name: "showNote", type: "boolean", default: "true", description: "Note for the annotators while fixing or rejecting." },
    { name: "reviewer", type: "{ name, avatarUrl? }", description: "Who decides, shown on the receipt. Without it the receipt says \"You\"." },
    { name: "variant", type: '"buttons" | "segmented" | "compact"', default: '"buttons"', description: "Compact buttons in a row, a joined control, or icon buttons." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Button height and type size." },
    { name: "status", type: '"ready" | "saving" | "disabled"', default: '"ready"', description: "Saving shows a spinner and blocks input." },
    { name: "tokens", type: "Partial<ReviewDecisionTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Keep Accept first; it's the right answer most of the time.", "Always ask for a reason on reject, so annotators learn from it.", "Pair with the Guideline card so the rule is beside the button."],
    avoid: ["Confirm dialogs. Undo is faster and safer.", "Loud filled buttons for all three; colour sits in the icon so the panel stays calm."],
    accessibility: ["Fix and Reject report aria-expanded for their drawers.", "The receipt is a live status, so screen readers hear 'Accepted as Grasp'.", "Every action is a plain button; no page-wide shortcuts."],
  },
  features: [
    { title: "Calm, then clear", items: ["Neutral buttons with a coloured icon", "Accept shows the label it confirms"] },
    { title: "Feedback loop", items: ["Reject reasons", "Note for the annotators", "A receipt with who decided, and Undo"] },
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
