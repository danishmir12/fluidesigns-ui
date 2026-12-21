"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { ComponentDefinition } from "@/registry/types";
import { diff, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { byText, nth } from "@/lib/demo";
import {
  ANNOTATION_REVIEW_BASE_TOKENS,
  ANNOTATION_REVIEW_SIZES,
  ANNOTATION_REVIEW_VARIANTS,
  AnnotationReview,
  annotationReviewTokensToStyle,
  consensusOf,
  resolveAnnotationReviewTokens,
} from "./annotation-review";
import { SAMPLES, SAMPLE_ANNOTATORS, type ReviewSample } from "./sample-data";
import type {
  AnnotationModality,
  AnnotationReviewSize,
  AnnotationReviewStatus,
  AnnotationReviewTokens,
  AnnotationReviewVariant,
  AnnotationSegment,
  ReviewDecision,
} from "./types";

export type AnnotationReviewConfig = {
  variant: AnnotationReviewVariant;
  size: AnnotationReviewSize;
  state: string;
  modality: AnnotationModality;
  showGuidelines: boolean;
  showAgreement: boolean;
  showShortcuts: boolean;
  showPager: boolean;
} & { [K in keyof AnnotationReviewTokens]: AnnotationReviewTokens[K] };

const TOKEN_KEYS = Object.keys(ANNOTATION_REVIEW_BASE_TOKENS) as (keyof AnnotationReviewTokens)[];

export const ANNOTATION_REVIEW_DEFAULTS: AnnotationReviewConfig = {
  variant: "split",
  size: "md",
  state: "",
  modality: "video",
  showGuidelines: true,
  showAgreement: true,
  showShortcuts: true,
  showPager: true,
  ...resolveAnnotationReviewTokens("md"),
};

function tokensOf(c: AnnotationReviewConfig): AnnotationReviewTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as AnnotationReviewTokens;
}
export const annotationReviewOverrides = (c: AnnotationReviewConfig) => diff(tokensOf(c), resolveAnnotationReviewTokens(c.size), TOKEN_KEYS);

const statusOf = (c: AnnotationReviewConfig): AnnotationReviewStatus => (c.state || "ready") as AnnotationReviewStatus;

/** A submitted review shows every segment decided: consensus accepted, splits fixed, one rejected. */
function decidedSegments(sample: ReviewSample): AnnotationSegment[] {
  return sample.segments.map((s, i): AnnotationSegment => {
    const c = consensusOf(s);
    const decision: ReviewDecision =
      i === sample.segments.length - 2
        ? { type: "rejected", reason: "Wrong boundaries" }
        : c.label
          ? { type: "accepted", label: c.label }
          : { type: "fixed", label: Object.values(s.votes).find(Boolean) ?? sample.labels[0].id };
    return { ...s, decision };
  });
}

function segmentsFor(c: AnnotationReviewConfig) {
  const sample = SAMPLES[c.modality];
  return statusOf(c) === "submitted" ? decidedSegments(sample) : sample.segments;
}

/* --------------------------------- Preview --------------------------------- */

function AnnotationReviewPreview({
  config: c,
  setConfig,
  infoSlot,
}: {
  config: AnnotationReviewConfig;
  setConfig: (p: Partial<AnnotationReviewConfig>) => void;
  infoSlot?: HTMLElement | null;
}) {
  const sample = SAMPLES[c.modality];
  const [log, setLog] = useState<string[]>([]);
  const labelName = (id?: string) => sample.labels.find((l) => l.id === id)?.name ?? id;
  const status = statusOf(c);
  const info = (
    <div className="flex flex-col gap-1 text-[12.5px] text-subtle" aria-live="polite">
      <p>Click a consensus segment, then Accept, Fix or Reject. With focus inside: A, F, R to decide, J and K to move, Space to play.</p>
      {log.length > 0 && <p className="text-muted">{log.slice(-3).join(" · ")}</p>}
    </div>
  );
  return (
    <>
      <AnnotationReview
        // Changing the example or the state starts a fresh review.
        key={`${c.modality}-${status}`}
        title={sample.title}
        meta={sample.meta}
        modality={c.modality}
        duration={sample.duration}
        labels={sample.labels}
        annotators={SAMPLE_ANNOTATORS}
        segments={segmentsFor(c)}
        waveform={sample.waveform}
        position={c.showPager ? sample.position : undefined}
        onPrevious={c.showPager ? () => setLog((l) => [...l, "Previous item"]) : undefined}
        onNext={c.showPager ? () => setLog((l) => [...l, "Next item"]) : undefined}
        onDecision={(id, d) => setLog((l) => [...l, `${id}: ${d.type}${d.label ? ` as ${labelName(d.label)}` : ""}${d.reason ? ` (${d.reason})` : ""}`])}
        onSubmit={(all) => setLog((l) => [...l, `Submitted ${Object.keys(all).length} decisions`])}
        onRetry={() => setConfig({ state: "" })}
        variant={c.variant}
        size={c.size}
        status={status}
        showGuidelines={c.showGuidelines}
        showAgreement={c.showAgreement}
        showShortcuts={c.showShortcuts}
        tokens={annotationReviewOverrides(c)}
      />
      {infoSlot && createPortal(info, infoSlot)}
    </>
  );
}

/* ---------------------------------- Code ----------------------------------- */

const ts = (v: unknown) => JSON.stringify(v, null, 2);

function usageProps(c: AnnotationReviewConfig): Record<string, PropValue> {
  const sample = SAMPLES[c.modality];
  const tok = objectLiteral(annotationReviewOverrides(c) as Record<string, unknown>);
  const status = statusOf(c);
  return {
    title: sample.title,
    meta: sample.meta,
    modality: c.modality !== "video" ? c.modality : undefined,
    duration: sample.duration,
    labels: raw("labels"),
    annotators: raw("annotators"),
    segments: raw("segments"),
    waveform: sample.waveform ? raw("waveform") : undefined,
    position: c.showPager ? raw(`{ index: ${sample.position.index}, total: ${sample.position.total} }`) : undefined,
    onPrevious: c.showPager ? raw(`() => console.log("previous item")`) : undefined,
    onNext: c.showPager ? raw(`() => console.log("next item")`) : undefined,
    onDecision: raw("(segmentId, decision) => console.log(segmentId, decision)"),
    onSubmit: raw("(decisions) => console.log(decisions)"),
    onRetry: status === "error" ? raw(`() => console.log("retry")`) : undefined,
    variant: c.variant !== "split" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    status: status !== "ready" ? status : undefined,
    showGuidelines: c.showGuidelines ? undefined : false,
    showAgreement: c.showAgreement ? undefined : false,
    showShortcuts: c.showShortcuts ? undefined : false,
    tokens: tok ? raw(tok) : undefined,
  };
}

function getCode(c: AnnotationReviewConfig) {
  const sample = SAMPLES[c.modality];
  const data = `const labels: AnnotationLabel[] = ${ts(sample.labels)};

const annotators: Annotator[] = ${ts(SAMPLE_ANNOTATORS)};

const segments: AnnotationSegment[] = ${ts(segmentsFor(c))};${sample.waveform ? `\n\nconst waveform = [${sample.waveform.join(", ")}];` : ""}`;
  const tabs = buildSimpleCode({
    file: "annotation-review-example",
    component: "AnnotationReviewExample",
    libFiles: ["annotation-review/annotation-review.tsx", "annotation-review/types.ts", "annotation-review/annotation-review.css"],
    imports: `import { AnnotationReview } from "{lib}/annotation-review/annotation-review";
import type { AnnotationLabel, AnnotationSegment, Annotator } from "{lib}/annotation-review/types";

${data}`,
    jsx: `<AnnotationReview\n${jsxProps(usageProps(c), "  ")}\n/>`,
    html: "",
    theme: themeSheet("Annotation review", ".fdar", annotationReviewTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: "",
    typed: `import type { AnnotationReviewProps, AnnotationReviewTokens } from "{lib}/annotation-review/types";

/** Annotation review configuration generated from the Fluidesigns playground. */
export const annotationReviewTokens: Partial<AnnotationReviewTokens> = ${objectLiteral(annotationReviewOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const annotationReviewConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  modality: ${JSON.stringify(c.modality)},
  status: ${JSON.stringify(statusOf(c))},
  showGuidelines: ${c.showGuidelines},
  showAgreement: ${c.showAgreement},
  showShortcuts: ${c.showShortcuts},
  tokens: annotationReviewTokens,
} satisfies Partial<AnnotationReviewProps>;
`,
    dependencies: ["lucide-react"],
    reactNote:
      "Interactive client component (keyboard shortcuts, playhead clock, decisions). Works in React 18/19 projects whose bundler supports CSS imports. Pass your own player through `media` and drive `currentTime` to sync the playhead.",
  });
  // A review tool is interactive; a static HTML or Tailwind snapshot wouldn't do the job, so only tested exports are offered.
  return tabs.filter((t) => t.id !== "html" && t.id !== "tailwind");
}

/* ------------------------------- Definition -------------------------------- */

const consensus = (n: number) => nth(".fdar-seg--consensus", n);

export const annotationReviewDefinition: ComponentDefinition<AnnotationReviewConfig> = {
  slug: "annotation-review",
  name: "Annotation review",
  description:
    "Check labels on video, audio and scenes. Every annotator gets a track under a consensus track, so disagreements show up as hatched spans before you play a single frame. Accept, fix or reject each segment with the guideline for that label right beside it.",
  defaults: ANNOTATION_REVIEW_DEFAULTS,
  previewLayout: "padded",
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(ANNOTATION_REVIEW_VARIANTS) as AnnotationReviewVariant[]).map((v) => ({ value: v, ...ANNOTATION_REVIEW_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Compact", description: "Long clips, many tracks" },
        { value: "md", label: "Default", description: "Everyday review" },
        { value: "lg", label: "Roomy", description: "Large screens, demos" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Reviewing",
      groups: [{ id: "system", label: "System", mode: "single" }],
      options: [
        { value: "loading", label: "Loading", group: "system", description: "Skeletons while the item loads" },
        { value: "error", label: "Save failed", group: "system", description: "Banner with retry" },
        { value: "submitted", label: "Submitted", group: "system", description: "Decisions locked, read-only" },
        { value: "empty", label: "Queue clear", group: "system", description: "Nothing left to review" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (ANNOTATION_REVIEW_SIZES[value as AnnotationReviewSize] as Partial<AnnotationReviewConfig>) : {}),
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State" },
      ],
    },
    {
      title: "Content",
      controls: [
        {
          type: "segmented",
          key: "modality",
          label: "Modality",
          options: [
            { value: "video", label: "Video" },
            { value: "audio", label: "Audio" },
            { value: "scene", label: "Scene" },
          ],
        },
        { type: "toggle", key: "showGuidelines", label: "Guideline beside the work" },
        { type: "toggle", key: "showAgreement", label: "Agreement score" },
        { type: "toggle", key: "showShortcuts", label: "Shortcut hints" },
        { type: "toggle", key: "showPager", label: "Queue position and pager" },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px" },
        { type: "slider", key: "trackHeight", label: "Track height", min: 18, max: 44, unit: "px" },
        { type: "slider", key: "segmentRadius", label: "Segment radius", min: 0, max: 12, unit: "px" },
        { type: "slider", key: "panelWidth", label: "Panel width", min: 240, max: 400, unit: "px", when: (c) => c.variant === "split" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#2a4bd7", "#4338ca", "#0f766e", "#181d27"] },
        { type: "color", key: "background", label: "Background", swatches: ["#ffffff", "#fcfcfd", "#fbfaf7"] },
        { type: "color", key: "surface", label: "Tracks and panel", swatches: ["#f7f8fb", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: ["#e6e8ef", "#e4e4e7", "#ebe7de"] },
        { type: "color", key: "textColor", label: "Text", swatches: ["#161a26", "#111318"] },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: ["#626a7e", "#71717a"] },
        { type: "color", key: "acceptColor", label: "Accept", swatches: ["#13845a", "#15803d"] },
        { type: "color", key: "fixColor", label: "Fix", swatches: ["#b7700b", "#a16207"] },
        { type: "color", key: "rejectColor", label: "Reject", swatches: ["#c4372f", "#b91c1c"] },
        { type: "color", key: "disagreeColor", label: "Disagreement", swatches: ["#d9542b", "#c026d3", "#b7700b"] },
        { type: "color", key: "mediaBackground", label: "Media background", swatches: ["#11131c", "#000000", "#1b1f33"] },
      ],
    },
  ],
  Preview: AnnotationReviewPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["annotation-review/annotation-review.tsx", "annotation-review/types.ts", "annotation-review/annotation-review.css"],
    notes: [
      "Self-contained: React and lucide-react only. Keep the three files side by side.",
      "Exports are offered for React, Next.js, CSS and TypeScript. There is no static HTML or Tailwind version, because the review needs its interactions.",
      "Pass your own <video>, audio or 3D viewer through `media`, and feed its time into `currentTime` so the playhead follows.",
    ],
  },
  props: [
    { name: "title / meta", type: "ReactNode", description: "Item name (shown in mono) and a line of capture details." },
    {
      name: "modality",
      type: '"video" | "audio" | "scene"',
      default: '"video"',
      description: "Picks the built-in media surface: frame with the active box, waveform, or frame with every region.",
    },
    { name: "duration", type: "number", description: "Length in seconds; the timeline and ruler scale to it." },
    { name: "labels", type: "AnnotationLabel[]", description: "Label ids, names, colours, and the guideline and examples shown beside the work." },
    { name: "annotators", type: "Annotator[]", description: "One track each. Initials are used when there is no photo." },
    { name: "segments", type: "AnnotationSegment[]", description: "Spans with each annotator's vote, an optional box, and an optional earlier decision." },
    { name: "media", type: "ReactNode", description: "Your own player. Replaces the built-in surface." },
    {
      name: "currentTime / onTimeChange",
      type: "number / (s) => void",
      description: "Control the playhead, or leave unset and the component keeps its own clock.",
    },
    { name: "selectedId / onSelect", type: "string / (id) => void", description: "Control which segment is open in the panel." },
    { name: "onDecision", type: "(segmentId, decision) => void", description: "Every accept, fix (with the new label) or reject (with a reason)." },
    { name: "onSubmit", type: "(decisions) => void", description: "Enabled once every segment has a decision." },
    { name: "rejectReasons", type: "string[]", description: "Reasons offered when rejecting." },
    { name: "variant", type: '"split" | "stacked" | "timeline"', default: '"split"', description: "Layout. Split stacks on its own below 720px of width." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Track height, padding and type size." },
    {
      name: "status",
      type: '"ready" | "loading" | "empty" | "submitted" | "error"',
      default: '"ready"',
      description: "System state; error shows `errorMessage` and `onRetry`.",
    },
    {
      name: "showGuidelines / showAgreement / showShortcuts",
      type: "boolean",
      default: "true",
      description: "Turn the guideline card, agreement scores and key hints on or off.",
    },
    { name: "tokens", type: "Partial<AnnotationReviewTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Second-pass QA, when two or more people labelled the same item and someone has to settle it.",
      "Put the guideline text for each label in `labels`, so reviewers judge against the same rules annotators used.",
      "Keep segments to one label each; overlapping events belong on their own item or layer.",
    ],
    avoid: [
      "First-pass labelling. This screen reviews labels, it doesn't draw them.",
      "More than six annotator tracks; summarise extra annotators in the consensus instead.",
      "Hiding the agreement score from reviewers who are paid per item; low agreement is where their time should go.",
    ],
    accessibility: [
      "Consensus segments are buttons with the label, time range, agreement and decision in their names.",
      "A, F and R decide, J and K move between segments, Space plays; nothing fires while typing in a field.",
      "Disagreement is shown with hatching and a 'differs' tag, not colour alone.",
    ],
  },
  features: [
    {
      title: "Personal to the work",
      items: [
        "A track per annotator with their initials",
        "Guideline and do/don't examples for the label in play",
        "Moves to the next open segment after each decision",
      ],
    },
    {
      title: "Built for QA",
      items: ["Agreement ring for the item and per segment", "Hatched spans where annotators split", "Submit only when every segment is decided"],
    },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Seven segments, three annotators", hold: 1400 },
      { action: "click", target: consensus(2), label: "Open the segment Kenji labelled differently", hold: 1500 },
      { action: "click", target: ".fdar-btn[data-tone='accept']", label: "Accept the majority: Grasp", hold: 1300 },
      { action: "click", target: ".fdar-btn[data-tone='accept']", label: "Pour: everyone agrees", hold: 1300 },
      { action: "click", target: ".fdar-btn[data-tone='accept']", label: "Place, with one skipped vote", hold: 1300 },
      { action: "click", target: ".fdar-btn[data-tone='fix']", label: "No consensus here: fix it", hold: 1000 },
      { action: "click", target: byText(".fdar-choice", "Reach"), label: "It's a Reach", hold: 1400 },
      { action: "click", target: ".fdar-play", label: "Play from here", hold: 2200 },
      { action: "click", target: ".fdar-play", label: "Pause", hold: 1200 },
    ],
  },
  clips: [
    {
      id: "review-reject",
      title: "Reject with a reason",
      description: "Pick a reason; the review moves on by itself.",
      trigger: "auto",
      config: { variant: "timeline", size: "sm" },
      steps: [
        { action: "wait", label: "Split decision", hold: 800 },
        { action: "click", target: consensus(5), label: "Open the split segment", hold: 1000 },
        { action: "click", target: ".fdar-btn[data-tone='reject']", label: "Reject", hold: 800 },
        { action: "click", target: byText(".fdar-reason", "Wrong boundaries"), label: "Wrong boundaries", hold: 700 },
        { action: "click", target: ".fdar-reject .fdar-btn", label: "Rejected", hold: 1600 },
      ],
    },
    {
      id: "review-audio",
      title: "Audio: play through the waveform",
      description: "Segments tint the waveform; the playhead follows the clock.",
      trigger: "hover",
      config: { modality: "audio", variant: "stacked", size: "sm", showGuidelines: false },
      steps: [
        { action: "click", target: consensus(2), label: "Overlap, 2 of 3 agree", hold: 1000 },
        { action: "click", target: ".fdar-play", label: "Play", hold: 2400 },
        { action: "click", target: ".fdar-play", label: "Pause", hold: 800 },
      ],
    },
  ],
};
