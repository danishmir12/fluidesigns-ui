"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { CLIP, LABELS, MODEL, PEOPLE, SPANS, majority } from "@/lib/annotation-samples";
import {
  LABEL_TIMELINE_BASE_TOKENS,
  LABEL_TIMELINE_SIZES,
  LABEL_TIMELINE_VARIANTS,
  LabelTimeline,
  formatTimecode,
  labelTimelineTokensToStyle,
  resolveLabelTimelineTokens,
} from "./label-timeline";
import type { LabelTimelineStatus, LabelTimelineVariant, TimelineLabel, TimelineSegment, TimelineTrack } from "./types";

const labels: TimelineLabel[] = LABELS.map(({ id, name, color }) => ({ id, name, color }));

function tracksFor(showModel: boolean): TimelineTrack[] {
  return [
    { id: "consensus", name: "Consensus", subtitle: "Majority of 3", kind: "consensus" },
    ...PEOPLE.map((p) => ({ id: p.id, name: p.name, subtitle: p.role, avatarUrl: p.avatarUrl, kind: "person" as const })),
    ...(showModel ? [{ id: MODEL.id, name: MODEL.name, subtitle: MODEL.role, kind: "model" as const }] : []),
  ];
}

/** Model guesses: right on most spans, wrong where people also struggled. */
const MODEL_VOTES: Record<string, string> = { s1: "idle", s2: "reach", s3: "reach", s4: "pour", s5: "stir", s6: "stir", s7: "idle" };

function segmentsFor(showModel: boolean, reviewed: boolean): TimelineSegment[] {
  const out: TimelineSegment[] = [];
  SPANS.forEach((s, i) => {
    const m = majority(s.votes);
    const split = m.agree < m.total;
    const status = reviewed ? (i === 5 ? "fixed" : i === 4 ? "rejected" : "accepted") : undefined;
    out.push({ id: s.id, trackId: "consensus", start: s.start, end: s.end, label: reviewed && i === 5 ? "reach" : m.label, flagged: split, status });
    for (const p of PEOPLE) out.push({ id: `${s.id}-${p.id}`, trackId: p.id, start: s.start, end: s.end, label: s.votes[p.id] ?? null, flagged: !!m.label && !!s.votes[p.id] && s.votes[p.id] !== m.label });
    if (showModel) out.push({ id: `${s.id}-model`, trackId: MODEL.id, start: s.start, end: s.end, label: MODEL_VOTES[s.id], flagged: !!m.label && MODEL_VOTES[s.id] !== m.label });
  });
  return out;
}

export const labelTimelineDefinition = kitDefinition({
  slug: "label-timeline",
  name: "Label timeline",
  description:
    "Every annotator on their own track under a consensus track, on one clock. Disagreements show as hatched spans and orange dots before anyone presses play. Click to seek, click a segment to open it.",
  file: "label-timeline",
  component: "LabelTimeline",
  selector: ".fdlt",
  resolve: resolveLabelTimelineTokens,
  toStyle: labelTimelineTokensToStyle,
  baseTokens: LABEL_TIMELINE_BASE_TOKENS,
  sizes: LABEL_TIMELINE_SIZES,
  variants: LABEL_TIMELINE_VARIANTS,
  defaultVariant: "tracks",
  readyLabel: "Ready",
  states: [
    { value: "reviewed", label: "Reviewed", description: "Accepted, fixed and rejected marks on the consensus" },
    { value: "loading", label: "Loading", description: "Shimmer while labels load" },
    { value: "empty", label: "No labels yet", description: "Nobody has submitted" },
  ],
  options: { showRuler: true, showLegend: true, showPlayhead: true, showModel: false },
  contentControls: [
    { type: "toggle", key: "showRuler", label: "Ruler and clock" },
    { type: "toggle", key: "showPlayhead", label: "Playhead" },
    { type: "toggle", key: "showLegend", label: "Legend with time per label" },
    { type: "toggle", key: "showModel", label: "Pre-label model track" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "trackHeight", label: "Track height", min: 18, max: 48, unit: "px" },
        { type: "slider", key: "segmentRadius", label: "Segment radius", min: 0, max: 14, unit: "px" },
        { type: "slider", key: "headerWidth", label: "Name column", min: 110, max: 240, unit: "px", when: (c) => c.variant === "tracks" },
        { type: "slider", key: "fontSize", label: "Font size", min: 10, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Playhead and selection", swatches: SWATCH.accent },
        { type: "color", key: "flagColor", label: "Disagreement", swatches: ["#e0612f", "#c026d3", "#b7700b"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "laneColor", label: "Lanes", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [time, setTime] = useState(5.2);
    const [selected, setSelected] = useState<string | undefined>("s3");
    const reviewed = status === "reviewed";
    return (
      <>
        <LabelTimeline
          duration={CLIP.duration}
          labels={labels}
          tracks={tracksFor(c.showModel)}
          segments={segmentsFor(c.showModel, reviewed)}
          currentTime={time}
          onSeek={setTime}
          selectedId={selected}
          onSelect={(s) => {
            setSelected(s.id.split("-")[0]);
            setTime(s.start);
          }}
          variant={c.variant as LabelTimelineVariant}
          size={c.size}
          status={(reviewed ? "ready" : status) as LabelTimelineStatus}
          showRuler={c.showRuler}
          showLegend={c.showLegend}
          showPlayhead={c.showPlayhead}
          tokens={tokens}
        />
        {info(
          <p>
            Click a lane or the ruler to seek ({formatTimecode(time)}). Click a segment to select its span; arrow keys move along a track.
          </p>,
        )}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const reviewed = status === "reviewed";
    return {
      imports: `import { useState } from "react";`,
      types: ["TimelineLabel", "TimelineSegment", "TimelineTrack"],
      data: `const labels: TimelineLabel[] = ${ts(labels)};

const tracks: TimelineTrack[] = ${ts(tracksFor(c.showModel))};

const segments: TimelineSegment[] = ${ts(segmentsFor(c.showModel, reviewed))};`,
      hooks: `const [time, setTime] = useState(0);
const [selectedId, setSelectedId] = useState<string>();`,
      props: {
        duration: CLIP.duration,
        labels: raw("labels"),
        tracks: raw("tracks"),
        segments: raw("segments"),
        currentTime: raw("time"),
        onSeek: raw("setTime"),
        selectedId: raw("selectedId"),
        onSelect: raw("(segment) => setSelectedId(segment.id)"),
        showRuler: c.showRuler ? undefined : false,
        showLegend: c.showLegend ? undefined : false,
        showPlayhead: c.showPlayhead ? undefined : false,
      },
    };
  },
  // "Reviewed" is data (segment.status), not a status value.
  stateToProp: (s) => (s === "reviewed" ? "ready" : s),
  reactNote: "Interactive client component. Feed your player's time into `currentTime` and seek it from `onSeek`. Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "duration", type: "number", description: "Length in seconds. The ruler picks a tick step that leaves 6–10 labels." },
    { name: "labels", type: "TimelineLabel[]", description: "Label id, name and colour." },
    { name: "tracks", type: "TimelineTrack[]", description: "Rows, top to bottom. `kind` is consensus, person (photo or initials) or model." },
    { name: "segments", type: "TimelineSegment[]", description: "Spans per track. `label: null` draws a skipped (or no-consensus) span; `flagged` adds the disagreement dot; `status` marks accepted, fixed or rejected." },
    { name: "currentTime / onSeek", type: "number / (s) => void", description: "Playhead position, and clicks on the ruler or a lane." },
    { name: "selectedId / onSelect", type: "string / (segment) => void", description: "Selected segment; a band is drawn across every track for its span." },
    { name: "variant", type: '"tracks" | "compact"', default: '"tracks"', description: "Compact keeps only the avatars, for side panels." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Track height and type size." },
    { name: "status", type: '"ready" | "loading" | "empty"', default: '"ready"', description: "Loading shows a still placeholder in each lane; empty explains why nothing shows." },
    { name: "showRuler / showPlayhead / showLegend", type: "boolean", default: "true", description: "Ruler with clock, playhead, and the legend with time per label." },
    { name: "tokens", type: "Partial<LabelTimelineTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Put the consensus first: it's the row reviewers act on, and the people below explain it.",
      "Give every person a photo or initials, so reviewers learn who tends to disagree.",
      "Add the model track when pre-labels were shown to annotators; it explains anchoring.",
    ],
    avoid: ["More than six people; summarise extra annotators in the consensus.", "Overlapping segments on one track. Use a second track for a second layer."],
    accessibility: [
      "Each segment is a button named with the track, label, time range and disagreement.",
      "Left and right arrows move between segments on a track.",
      "Disagreement is shown with a dot and hatching, never colour alone.",
    ],
  },
  features: [
    { title: "Read at a glance", items: ["Hatched span where people split", "Orange dot on the votes that differ", "Time per label in the legend"] },
    { title: "Plays with the rest of the kit", items: ["Shares the clock with the Annotation player", "Selection drives Annotator votes and the Guideline card", "Status marks from the Review decision bar"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Three annotators and a consensus", hold: 1300 },
      { action: "click", target: nth(".fdlt-row[data-kind='consensus'] .fdlt-seg", 5), label: "Open the three-way split", hold: 1500 },
      { action: "click", target: nth(".fdlt-row[data-kind='consensus'] .fdlt-seg", 2), label: "Grasp: Kenji differs", hold: 1500 },
      { action: "config", patch: { showModel: true }, label: "Add the pre-label model", hold: 1500 },
      { action: "config", patch: { state: "reviewed" }, label: "After review", hold: 1600 },
    ],
  },
  clips: [
    {
      id: "timeline-compact",
      title: "Compact, for a side panel",
      trigger: "hover",
      config: { variant: "compact", size: "sm", showLegend: false },
      steps: [
        { action: "click", target: nth(".fdlt-row[data-kind='consensus'] .fdlt-seg", 3), label: "Pour", hold: 900 },
        { action: "click", target: nth(".fdlt-row[data-kind='consensus'] .fdlt-seg", 5), label: "Split", hold: 900 },
      ],
    },
  ],
});

export const LABEL_TIMELINE_SAMPLE = { labels, tracksFor, segmentsFor };
