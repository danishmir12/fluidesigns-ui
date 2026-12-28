"use client";

import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { GUIDELINES, LABELS } from "@/lib/annotation-samples";
import {
  GUIDELINE_CARD_BASE_TOKENS,
  GUIDELINE_CARD_SIZES,
  GUIDELINE_CARD_VARIANTS,
  GuidelineCard,
  guidelineCardTokensToStyle,
  resolveGuidelineCardTokens,
} from "./guideline-card";
import type { GuidelineCardStatus, GuidelineCardVariant, GuidelineExample } from "./types";

const VERSION = "v4.1 · 3 Dec";
const HREF = "https://example.com/guidelines/kitchen-actions#grasp";

function sample(labelId: string) {
  const l = LABELS.find((x) => x.id === labelId) ?? LABELS[0];
  const g = GUIDELINES[l.id];
  const examples: GuidelineExample[] = [
    { kind: "do", text: g.do },
    { kind: "dont", text: g.dont },
  ];
  return { label: { name: l.name, color: l.color }, rule: g.rule, body: g.body, examples };
}

export const guidelineCardDefinition = kitDefinition({
  slug: "guideline-card",
  name: "Guideline card",
  description:
    "The rule for the label in play, beside the work: section number, version, the rule in plain words and one do and one don't. Flags when the rule changed after the item was labelled.",
  file: "guideline-card",
  component: "GuidelineCard",
  selector: ".fdgc",
  resolve: resolveGuidelineCardTokens,
  toStyle: guidelineCardTokensToStyle,
  baseTokens: GUIDELINE_CARD_BASE_TOKENS,
  sizes: GUIDELINE_CARD_SIZES,
  variants: GUIDELINE_CARD_VARIANTS,
  defaultVariant: "card",
  readyLabel: "Ready",
  states: [
    { value: "changed", label: "Rule changed", description: "Edited after the item was labelled" },
    { value: "loading", label: "Loading", description: "Skeleton lines" },
  ],
  options: { labelId: "grasp", showExamples: true, collapsible: false, showVersion: true, showLink: true },
  contentControls: [
    { type: "select", key: "labelId", label: "Label", options: LABELS.map((l) => ({ value: l.id, label: l.name })) },
    { type: "toggle", key: "showExamples", label: "Do and don't" },
    { type: "toggle", key: "collapsible", label: "Collapse examples", when: (c) => !!c.showExamples },
    { type: "toggle", key: "showVersion", label: "Version" },
    { type: "toggle", key: "showLink", label: "Link to full guidelines" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 22, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "doColor", label: "Do", swatches: ["#12805c", "#15803d", "#0f766e"] },
        { type: "color", key: "dontColor", label: "Don't", swatches: ["#cf3b2c", "#b91c1c", "#be185d"] },
        { type: "color", key: "warnColor", label: "Rule changed", swatches: ["#b86e00", "#a16207", "#c2410c"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Examples", swatches: ["#f7f7f9", "#f4f4f5", "#f6f4ef"] },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status }) {
    const s = sample(c.labelId);
    return (
      <div style={{ maxWidth: 380 }}>
        <GuidelineCard
          key={`${c.collapsible}`}
          label={s.label}
          rule={s.rule}
          version={c.showVersion ? VERSION : undefined}
          body={s.body}
          examples={c.showExamples ? s.examples : undefined}
          href={c.showLink ? HREF : undefined}
          collapsible={c.collapsible}
          variant={c.variant as GuidelineCardVariant}
          size={c.size}
          status={status as GuidelineCardStatus}
          tokens={tokens}
        />
      </div>
    );
  },
  usage: (c) => {
    const s = sample(c.labelId);
    return {
      types: c.showExamples ? ["GuidelineExample"] : [],
      data: c.showExamples ? `const examples: GuidelineExample[] = ${JSON.stringify(s.examples, null, 2)};` : undefined,
      props: {
        label: raw(JSON.stringify(s.label).replace(/"(\w+)":/g, "$1: ")),
        rule: s.rule,
        version: c.showVersion ? VERSION : undefined,
        body: s.body,
        examples: c.showExamples ? raw("examples") : undefined,
        href: c.showLink ? HREF : undefined,
        collapsible: c.collapsible && c.showExamples ? true : undefined,
      },
    };
  },
  reactNote: "Client component (the examples toggle keeps state). Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "label", type: "{ name, color }", description: "The label the rule is for; its colour tints the card." },
    { name: "rule / version", type: "string", description: "Section number (e.g. §2.2) and guideline version." },
    { name: "body", type: "string", description: "The rule, in plain words." },
    { name: "examples", type: "GuidelineExample[]", description: "Do and don't lines." },
    { name: "href", type: "string", description: "Link to the full guidelines (opens a new tab)." },
    { name: "collapsible", type: "boolean", default: "false", description: "Hide the examples behind a toggle." },
    { name: "changeNote", type: "string", description: "Text for the 'changed' status." },
    { name: "variant", type: '"card" | "inline" | "callout"', default: '"card"', description: "Bordered, flat, or tinted with the label colour." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "status", type: '"ready" | "loading" | "changed"', default: '"ready"', description: "Changed warns that annotators saw an older rule." },
    { name: "tokens", type: "Partial<GuidelineCardTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Show the rule for the selected segment's label, not the whole guideline.", "Keep one do and one don't; more belongs in the full guidelines.", "Mark rule changes, so reviewers don't punish people for following the old rule."],
    avoid: ["Long policy text. Link out instead.", "Hiding the card while someone decides; it's what they decide against."],
    accessibility: ["The card is an aside named after its label.", "Do and don't are written out next to their icons.", "The examples toggle reports aria-expanded."],
  },
  features: [{ title: "Judged against the same rules", items: ["Section number and version", "Do and don't from the guideline", "Warns when the rule changed"] }],
  demo: {
    steps: [
      { action: "wait", label: "Grasp, §2.2", hold: 1400 },
      { action: "config", patch: { labelId: "pour" }, label: "Selection moves to Pour", hold: 1400 },
      { action: "config", patch: { variant: "callout" }, label: "As a callout", hold: 1400 },
      { action: "config", patch: { state: "changed" }, label: "Rule changed since labelling", hold: 1600 },
    ],
  },
});
