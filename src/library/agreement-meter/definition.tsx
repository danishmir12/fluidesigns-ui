"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { PEOPLE } from "@/lib/annotation-samples";
import {
  AGREEMENT_METER_BASE_TOKENS,
  AGREEMENT_METER_SIZES,
  AGREEMENT_METER_VARIANTS,
  AgreementMeter,
  agreementMeterTokensToStyle,
  resolveAgreementMeterTokens,
} from "./agreement-meter";
import type { AgreementMeterStatus, AgreementMeterVariant, AgreementPerson } from "./types";

/** Each person's agreement with the consensus over their last 200 items. */
const PEOPLE_AGREEMENT: AgreementPerson[] = [
  { id: PEOPLE[0].id, name: PEOPLE[0].name, avatarUrl: PEOPLE[0].avatarUrl, value: 0.91, note: "Matches the consensus on every span but Idle" },
  { id: PEOPLE[1].id, name: PEOPLE[1].name, avatarUrl: PEOPLE[1].avatarUrl, value: 0.58, note: "Calls Stir early and marks short pauses as Pour" },
  { id: PEOPLE[2].id, name: PEOPLE[2].name, avatarUrl: PEOPLE[2].avatarUrl, value: 0.82, note: "Differs on one Grasp, where the hand leaves the frame" },
];

const SCORES = { item: 0.76, low: 0.48 };

export const agreementMeterDefinition = kitDefinition({
  slug: "agreement-meter",
  name: "Agreement meter",
  description:
    "How much the annotators agree, as one number a research lead can trust: the share, a verdict, the statistic behind it, the target for the dataset and who is pulling it down.",
  file: "agreement-meter",
  component: "AgreementMeter",
  selector: ".fdam",
  resolve: resolveAgreementMeterTokens,
  toStyle: agreementMeterTokensToStyle,
  baseTokens: AGREEMENT_METER_BASE_TOKENS,
  sizes: AGREEMENT_METER_SIZES,
  variants: AGREEMENT_METER_VARIANTS,
  defaultVariant: "ring",
  readyLabel: "Ready",
  states: [
    { value: "low", label: "Low agreement", description: "48%, below the fair threshold" },
    { value: "loading", label: "Loading", description: "Skeleton while scores compute" },
  ],
  stateToProp: (s) => (s === "low" ? "ready" : s),
  options: { showPeople: true, showTarget: true, showMetric: true, showDelta: true, label: "Reviewer agreement" },
  contentControls: [
    { type: "toggle", key: "showPeople", label: "Per-person rows", when: (c) => c.variant !== "badge" },
    { type: "toggle", key: "showTarget", label: "Dataset target (80%)" },
    { type: "toggle", key: "showMetric", label: "Fleiss' kappa", when: (c) => c.variant !== "badge" },
    { type: "toggle", key: "showDelta", label: "Change since last batch", when: (c) => c.variant !== "badge" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px" },
        { type: "slider", key: "ringSize", label: "Ring size", min: 44, max: 128, unit: "px", when: (c) => c.variant === "ring" },
        { type: "slider", key: "thickness", label: "Thickness", min: 3, max: 16, unit: "px", when: (c) => c.variant !== "badge" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "goodColor", label: "Strong (80%+)", swatches: ["#1d7f4f", "#15803d", "#0f766e"] },
        { type: "color", key: "fairColor", label: "Fair (60–80%)", swatches: ["#b5770f", "#a16207", "#d97706"] },
        { type: "color", key: "lowColor", label: "Needs review", swatches: ["#c0362f", "#b91c1c", "#c026d3"] },
        { type: "color", key: "trackColor", label: "Track", swatches: ["#efefef", "#f1f1f3", "#efece4"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const low = status === "low";
    return (
      <>
        <div style={{ maxWidth: 380, ...(c.variant === "badge" && { display: "grid", justifyItems: "center" }) }}>
          <AgreementMeter
            value={low ? SCORES.low : SCORES.item}
            label={c.label}
            caption={low ? "People split on most spans of this clip" : "2.3 of 3 people agree on an average span"}
            metric={c.showMetric ? { name: "Fleiss' κ", value: low ? "0.29" : "0.61" } : undefined}
            target={c.showTarget ? 0.8 : undefined}
            delta={c.showDelta ? (low ? -9 : 4) : undefined}
            people={c.showPeople ? PEOPLE_AGREEMENT : undefined}
            variant={c.variant as AgreementMeterVariant}
            size={c.size}
            status={(low ? "ready" : status) as AgreementMeterStatus}
            tokens={tokens}
          />
        </div>
        {info(<p>Strong from 80%, fair from 60%. Change both with goodAt and fairAt.</p>)}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const low = status === "low";
    return {
      types: c.showPeople && c.variant !== "badge" ? ["AgreementPerson"] : [],
      data: c.showPeople && c.variant !== "badge" ? `const people: AgreementPerson[] = ${ts(PEOPLE_AGREEMENT)};` : undefined,
      props: {
        value: low ? SCORES.low : SCORES.item,
        label: c.label,
        caption: c.variant === "badge" ? undefined : low ? "People split on most spans of this clip" : "2.3 of 3 people agree on an average span",
        metric: c.showMetric && c.variant !== "badge" ? raw(`{ name: "Fleiss' κ", value: "${low ? "0.29" : "0.61"}" }`) : undefined,
        target: c.showTarget ? 0.8 : undefined,
        delta: c.showDelta && c.variant !== "badge" ? (low ? -9 : 4) : undefined,
        people: c.showPeople && c.variant !== "badge" ? raw("people") : undefined,
      },
    };
  },
  dependencies: ["lucide-react"],
  reactNote: "Plain React component with no state; it renders on the server too. Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "value", type: "number", description: "Agreement from 0 to 1." },
    { name: "label / caption", type: "string", description: "Heading, and a sentence that says what the number means." },
    { name: "metric", type: "{ name, value }", description: "The statistic behind the score, e.g. Fleiss' κ or Krippendorff's α." },
    { name: "target", type: "number", description: "Dataset bar, drawn as a tick, with a line saying above or below." },
    { name: "delta", type: "number", description: "Points of change since the last batch." },
    { name: "people", type: "AgreementPerson[]", description: "One row per person with their agreement with the consensus. Click a row to open its note and the gap to the target." },
    { name: "selectedPersonId / onSelectPerson", type: "string | null / (id) => void", description: "Control which person row is open." },
    { name: "goodAt / fairAt", type: "number", default: "0.8 / 0.6", description: "Thresholds for the strong and fair colours." },
    { name: "variant", type: '"ring" | "bar" | "badge"', default: '"ring"', description: "Dial, bar with target, or one inline pill." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, ring size and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while scores compute." },
    { name: "tokens", type: "Partial<AgreementMeterTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Say which statistic you used. A percentage alone hides chance agreement; kappa doesn't.",
      "Show the target the dataset is sold against, so 76% reads as 'not yet', not 'good'.",
      "Use the badge in queue rows and headers, the ring or bar in a side panel.",
    ],
    avoid: ["Ranking people publicly by agreement; show it to reviewers and leads only.", "Scores from fewer than three annotators; agreement between two people is noisy."],
    accessibility: ["The dial and bar have an image role named with the score and verdict.", "The verdict is written out, so colour is never the only signal."],
  },
  features: [{ title: "Trustworthy at a glance", items: ["Verdict in words beside the number", "Target tick on the ring or bar", "Who is pulling the score down, with a note per person on click"] }],
  demo: {
    steps: [
      { action: "wait", label: "76% with Fleiss' kappa and the target", hold: 1500 },
      { action: "config", patch: { variant: "bar" }, label: "As a bar", hold: 1500 },
      { action: "config", patch: { state: "low" }, label: "A clip people split on", hold: 1500 },
      { action: "config", patch: { variant: "badge", state: "" }, label: "As a badge for headers", hold: 1500 },
    ],
  },
});
