"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { LABELS, MODEL, PEOPLE, SPANS, majority } from "@/lib/annotation-samples";
import { formatTimecode } from "@/library/label-timeline/label-timeline";
import {
  ANNOTATOR_VOTES_BASE_TOKENS,
  ANNOTATOR_VOTES_SIZES,
  ANNOTATOR_VOTES_VARIANTS,
  AnnotatorVotes,
  annotatorVotesTokensToStyle,
  resolveAnnotatorVotesTokens,
} from "./annotator-votes";
import type { AnnotatorVotesStatus, AnnotatorVotesVariant, Vote, VoteLabel } from "./types";

const labels: VoteLabel[] = LABELS.map(({ id, name, color }) => ({ id, name, color }));

/** Per-person confidence and seconds, varied so the list reads like real work. */
const EXTRA: Record<string, { confidence: number; seconds: number }[]> = {
  ao: [{ confidence: 0.92, seconds: 14 }, { confidence: 0.88, seconds: 21 }, { confidence: 0.84, seconds: 38 }],
  kw: [{ confidence: 0.71, seconds: 9 }, { confidence: 0.64, seconds: 12 }, { confidence: 0.52, seconds: 17 }],
  lr: [{ confidence: 0.86, seconds: 26 }, { confidence: 0.8, seconds: 31 }, { confidence: 0.6, seconds: 44 }],
};
const SPAN_CHOICES = ["s3", "s5", "s6"];
const MODEL_VOTE: Record<string, string> = { s3: "reach", s5: "stir", s6: "stir" };

export function votesFor(spanId: string, withModel = false): { votes: Vote[]; consensus: string | null; title: string } {
  const s = SPANS.find((x) => x.id === spanId) ?? SPANS[2];
  const k = Math.max(0, SPAN_CHOICES.indexOf(s.id));
  const votes: Vote[] = PEOPLE.map((p) => ({
    id: p.id,
    name: p.name,
    avatarUrl: p.avatarUrl,
    role: p.role,
    label: s.votes[p.id] ?? null,
    ...(s.votes[p.id] ? EXTRA[p.id][k] : { seconds: EXTRA[p.id][k].seconds }),
  }));
  if (withModel) votes.push({ id: MODEL.id, name: MODEL.name, role: MODEL.role, label: MODEL_VOTE[s.id] ?? "idle", confidence: 0.67, kind: "model" });
  return { votes, consensus: majority(s.votes).label, title: `Votes · ${formatTimecode(s.start)} – ${formatTimecode(s.end)}` };
}

export const annotatorVotesDefinition = kitDefinition({
  slug: "annotator-votes",
  name: "Annotator votes",
  description:
    "Who said what on the selected span: each person's label, how sure they were and how long they spent, with the votes that differ from the consensus called out. As a list, a poll or avatar stacks.",
  file: "annotator-votes",
  component: "AnnotatorVotes",
  selector: ".fdav",
  resolve: resolveAnnotatorVotesTokens,
  toStyle: annotatorVotesTokensToStyle,
  baseTokens: ANNOTATOR_VOTES_BASE_TOKENS,
  sizes: ANNOTATOR_VOTES_SIZES,
  variants: ANNOTATOR_VOTES_VARIANTS,
  defaultVariant: "list",
  readyLabel: "Ready",
  states: [{ value: "loading", label: "Loading", description: "Skeleton rows" }],
  options: { spanId: "s3", showModel: false, showConfidence: true, showTime: true },
  contentControls: [
    {
      type: "segmented",
      key: "spanId",
      label: "Span",
      options: [
        { value: "s3", label: "2 of 3" },
        { value: "s5", label: "Skipped" },
        { value: "s6", label: "Split" },
      ],
    },
    { type: "toggle", key: "showModel", label: "Pre-label model" },
    { type: "toggle", key: "showConfidence", label: "Confidence", when: (c) => c.variant === "list" },
    { type: "toggle", key: "showTime", label: "Time spent", when: (c) => c.variant === "list" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 22, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 6, max: 24, unit: "px" },
        { type: "slider", key: "avatarSize", label: "Avatar", min: 18, max: 44, unit: "px", when: (c) => c.variant === "list" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "flagColor", label: "Differs", swatches: ["#e0612f", "#c026d3", "#b7700b"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Bars and chips", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status }) {
    const v = votesFor(c.spanId, c.showModel);
    return (
      <div style={{ maxWidth: 420 }}>
        <AnnotatorVotes
          votes={v.votes}
          labels={labels}
          consensus={v.consensus}
          title={v.title}
          showConfidence={c.showConfidence}
          showTime={c.showTime}
          variant={c.variant as AnnotatorVotesVariant}
          size={c.size}
          status={status as AnnotatorVotesStatus}
          tokens={tokens}
        />
      </div>
    );
  },
  usage: (c) => {
    const v = votesFor(c.spanId, c.showModel);
    return {
      types: ["Vote", "VoteLabel"],
      data: `const labels: VoteLabel[] = ${ts(labels)};

const votes: Vote[] = ${ts(v.votes)};`,
      props: {
        votes: raw("votes"),
        labels: raw("labels"),
        consensus: v.consensus ?? raw("null"),
        title: v.title,
        showConfidence: c.showConfidence ? undefined : false,
        showTime: c.showTime ? undefined : false,
      },
    };
  },
  reactNote: "Plain React component with no state; it renders on the server too. Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "votes", type: "Vote[]", description: "One per person (or model): label or null, confidence, seconds spent, role, photo." },
    { name: "labels", type: "VoteLabel[]", description: "Label names and colours." },
    { name: "consensus", type: "string | null", description: "Votes that differ from it are flagged. Null reads 'No consensus'." },
    { name: "title", type: "string", default: '"Votes"', description: "Heading, e.g. the span's time range." },
    { name: "showConfidence / showTime", type: "boolean", default: "true", description: "Confidence bar and time spent, in the list." },
    { name: "variant", type: '"list" | "grouped" | "stack"', default: '"list"', description: "Rows, poll bars, or avatar stacks." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Avatar, padding and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton rows while votes load." },
    { name: "tokens", type: "Partial<AnnotatorVotesTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Show it for the selected span, beside the decision.", "Keep time spent: three seconds on a hard span is a signal.", "Use the poll view when there are more than four people."],
    avoid: ["Showing confidence when annotators weren't asked for it.", "Names to annotators reviewing each other; use initials there."],
    accessibility: ["'Differs' is written out, not only a coloured ring.", "Skipped votes say 'Skipped' instead of leaving a gap."],
  },
  features: [{ title: "Explains the consensus", items: ["Who differs, in words", "Confidence and time spent", "Model vote beside people"] }],
  demo: {
    steps: [
      { action: "wait", label: "Kenji differs on Grasp", hold: 1400 },
      { action: "config", patch: { spanId: "s6" }, label: "A three-way split", hold: 1400 },
      { action: "config", patch: { variant: "grouped", showModel: true }, label: "As a poll, with the model", hold: 1600 },
      { action: "config", patch: { variant: "stack" }, label: "Avatar stacks", hold: 1400 },
    ],
  },
});
