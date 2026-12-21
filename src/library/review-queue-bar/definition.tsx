"use client";

import { useEffect, useState } from "react";
import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { CLIP, REVIEWER } from "@/lib/annotation-samples";
import {
  REVIEW_QUEUE_BAR_BASE_TOKENS,
  REVIEW_QUEUE_BAR_SIZES,
  REVIEW_QUEUE_BAR_VARIANTS,
  ReviewQueueBar,
  resolveReviewQueueBarTokens,
  reviewQueueBarTokensToStyle,
} from "./review-queue-bar";
import type { ReviewQueueBarStatus, ReviewQueueBarVariant, ReviewQueueCounts } from "./types";

const PARTIAL: ReviewQueueCounts = { accepted: 3, fixed: 1, rejected: 1, total: 7 };
const COMPLETE: ReviewQueueCounts = { accepted: 4, fixed: 2, rejected: 1, total: 7 };
const META = `${CLIP.dataset} · 1080p, 30 fps`;

export const reviewQueueBarDefinition = kitDefinition({
  slug: "review-queue-bar",
  name: "Review queue bar",
  description:
    "Where the reviewer is in the queue and how far through the item: x of N with previous and next, a progress bar split by accepted, fixed and rejected, auto-advance, requeue and submit with ⌘↵.",
  file: "review-queue-bar",
  component: "ReviewQueueBar",
  selector: ".fdrq",
  resolve: resolveReviewQueueBarTokens,
  toStyle: reviewQueueBarTokensToStyle,
  baseTokens: REVIEW_QUEUE_BAR_BASE_TOKENS,
  sizes: REVIEW_QUEUE_BAR_SIZES,
  variants: REVIEW_QUEUE_BAR_VARIANTS,
  defaultVariant: "bar",
  readyLabel: "In progress",
  readyValue: "ready",
  states: [
    { value: "complete", label: "Ready to submit", description: "Every segment decided" },
    { value: "submitting", label: "Submitting", description: "Spinner on Submit" },
    { value: "submitted", label: "Submitted", description: "Done, next item" },
    { value: "error", label: "Submit failed", description: "Message under the bar" },
  ],
  stateToProp: (s) => (s === "complete" ? "ready" : s),
  options: { showReviewer: true, showAutoAdvance: true, showRequeue: true },
  contentControls: [
    { type: "toggle", key: "showReviewer", label: "Reviewer and timer", when: (c) => c.variant === "bar" },
    { type: "toggle", key: "showAutoAdvance", label: "Auto-advance", when: (c) => c.variant !== "minimal" },
    { type: "toggle", key: "showRequeue", label: "Requeue", when: (c) => c.variant !== "minimal" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "height", label: "Button height", min: 26, max: 48, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Submit", swatches: SWATCH.accent },
        { type: "color", key: "floatingBackground", label: "Floating pill", swatches: ["#14182b", "#111318", "#1d1b2e"], when: (c) => c.variant === "floating" },
        { type: "color", key: "acceptColor", label: "Accepted", swatches: ["#12805c", "#15803d"] },
        { type: "color", key: "fixColor", label: "Fixed", swatches: ["#b86e00", "#a16207"] },
        { type: "color", key: "rejectColor", label: "Rejected", swatches: ["#cf3b2c", "#b91c1c"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, setConfig, info }) {
    const [index, setIndex] = useState(CLIP.index);
    const [auto, setAuto] = useState(true);
    const [elapsed, setElapsed] = useState(84);
    const [log, setLog] = useState<string[]>([]);
    useEffect(() => {
      const id = setInterval(() => setElapsed((e) => e + 1), 1000);
      return () => clearInterval(id);
    }, []);
    const complete = status !== "ready";
    return (
      <>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <ReviewQueueBar
            title={CLIP.title}
            meta={META}
            index={index}
            total={CLIP.total}
            counts={complete ? COMPLETE : PARTIAL}
            reviewer={c.showReviewer ? { name: REVIEWER.name, avatarUrl: REVIEWER.avatarUrl } : undefined}
            elapsed={c.showReviewer ? elapsed : undefined}
            autoAdvance={auto}
            onAutoAdvanceChange={c.showAutoAdvance ? setAuto : undefined}
            onPrevious={() => setIndex((i) => i - 1)}
            onNext={() => setIndex((i) => i + 1)}
            onRequeue={c.showRequeue ? () => setLog((l) => [...l, "Requeued"]) : undefined}
            onSubmit={() => {
              setLog((l) => [...l, "Submitted"]);
              setConfig({ state: "submitted" });
            }}
            variant={c.variant as ReviewQueueBarVariant}
            size={c.size}
            status={(status === "complete" ? "ready" : status) as ReviewQueueBarStatus}
            tokens={tokens}
          />
        </div>
        {info(
          <>
            <p>Submit unlocks when every segment is decided (pick “Ready to submit”). ⌘/Ctrl + Enter submits, E requeues.</p>
            {log.length > 0 && <p className="text-muted">{log.slice(-3).join(" · ")}</p>}
          </>,
        )}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const complete = status !== "ready";
    const c2 = complete ? COMPLETE : PARTIAL;
    return {
      imports: `import { useState } from "react";`,
      hooks: `const [index, setIndex] = useState(${CLIP.index});${c.showAutoAdvance && c.variant !== "minimal" ? "\nconst [autoAdvance, setAutoAdvance] = useState(true);" : ""}`,
      props: {
        title: CLIP.title,
        meta: META,
        index: raw("index"),
        total: CLIP.total,
        counts: raw(`{ accepted: ${c2.accepted}, fixed: ${c2.fixed}, rejected: ${c2.rejected}, total: ${c2.total} }`),
        reviewer: c.showReviewer && c.variant === "bar" ? raw(`{ name: "${REVIEWER.name}", avatarUrl: "${REVIEWER.avatarUrl}" }`) : undefined,
        elapsed: c.showReviewer && c.variant === "bar" ? 84 : undefined,
        autoAdvance: c.showAutoAdvance && c.variant !== "minimal" ? raw("autoAdvance") : undefined,
        onAutoAdvanceChange: c.showAutoAdvance && c.variant !== "minimal" ? raw("setAutoAdvance") : undefined,
        onPrevious: raw("() => setIndex((i) => i - 1)"),
        onNext: raw("() => setIndex((i) => i + 1)"),
        onRequeue: c.showRequeue && c.variant !== "minimal" ? raw(`() => console.log("requeue")`) : undefined,
        onSubmit: raw(`() => console.log("submit")`),
      },
    };
  },
  reactNote: "Client component. With `hotkeys` on (the default) ⌘/Ctrl + Enter submits and E requeues from anywhere except text fields.",
  props: [
    { name: "title / meta", type: "string", description: "Item name (mono) and a line of details." },
    { name: "index / total", type: "number", description: "1-based position in the queue." },
    { name: "counts", type: "ReviewQueueCounts", description: "Accepted, fixed and rejected segments, and the total; Submit unlocks when all are decided." },
    { name: "reviewer / elapsed", type: "{ name, avatarUrl } / number", description: "Who's reviewing and seconds on this item." },
    { name: "autoAdvance / onAutoAdvanceChange", type: "boolean / (on) => void", description: "Switch shown when the handler is set; Submit reads 'Submit and next'." },
    { name: "onPrevious / onNext / onRequeue / onSubmit", type: "() => void", description: "Queue actions. Each control is hidden or disabled without its handler." },
    { name: "hotkeys", type: "boolean", default: "true", description: "⌘/Ctrl + Enter submits, E requeues." },
    { name: "variant", type: '"bar" | "floating" | "minimal"', default: '"bar"', description: "Header bar, dark floating pill, or progress and submit only." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Button height and type size." },
    { name: "status / errorMessage", type: '"ready" | "submitting" | "submitted" | "error"', default: '"ready"', description: "Submit progress, and a message when it fails." },
    { name: "tokens", type: "Partial<ReviewQueueBarTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Put the bar at the top of the review screen, or float it over long timelines.", "Keep Submit disabled until every segment is decided.", "Offer Requeue for items that need a second look later."],
    avoid: ["A confirm dialog on submit; the progress bar already says it's complete.", "Showing the timer to people paid per item if it adds pressure; it's for leads."],
    accessibility: ["The bar is a toolbar; progress is a progressbar with its count.", "Auto-advance is a real switch.", "Shortcuts are shown on the buttons they trigger."],
  },
  features: [{ title: "Keeps the queue moving", items: ["Progress split by outcome", "Auto-advance and requeue", "⌘↵ to submit"] }],
  demo: {
    steps: [
      { action: "wait", label: "5 of 7 decided", hold: 1300 },
      { action: "config", patch: { state: "complete" }, label: "Every segment decided", hold: 1100 },
      { action: "click", target: ".fdrq-submit", label: "Submit and next", hold: 1500 },
      { action: "config", patch: { variant: "floating", state: "" }, label: "Floating over the work", hold: 1600 },
    ],
  },
});
