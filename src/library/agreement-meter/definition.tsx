"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { clips } from "@/lib/agreement-samples";
import { PEOPLE } from "@/lib/annotation-samples";
import { CLIP_LABELS } from "@/lib/timeline-samples";
import {
  AGREEMENT_METER_BASE_TOKENS,
  AGREEMENT_METER_SIZES,
  AGREEMENT_METER_VARIANTS,
  AgreementMeter,
  agreementMeterTokensToStyle,
  resolveAgreementMeterTokens,
} from "./agreement-meter";
import type { AgreementMeterStatus, AgreementMeterVariant, AgreementPerson } from "./types";

/** Exported examples point at the hosted sample, so they run anywhere. */
const HOST = "https://fluidesigns-ui.vercel.app";
const people: AgreementPerson[] = PEOPLE.map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));
const itemsFor = (state: string) => (state === "empty" ? [] : clips(state === "low" ? 26 : state === "all" ? 0 : 12));
const NOUN: [string, string] = ["clip", "clips"];

export const agreementMeterDefinition = kitDefinition({
  slug: "agreement-meter",
  name: "Agreement meter",
  description: "How far people agree, drawn from the clips themselves. Every column is one clip and every dot is somebody who saw it differently, so you can go straight to what they need to talk about.",
  file: "agreement-meter",
  component: "AgreementMeter",
  selector: ".fdam",
  resolve: resolveAgreementMeterTokens,
  toStyle: agreementMeterTokensToStyle,
  baseTokens: AGREEMENT_METER_BASE_TOKENS,
  sizes: AGREEMENT_METER_SIZES,
  variants: AGREEMENT_METER_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "low", label: "Low agreement", description: "People differ on more than half" },
    { value: "all", label: "Everyone agrees", description: "Nothing left to talk through" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No answers yet", description: "Before two people have labelled anything" },
  ],
  stateToProp: (s) => (s === "loading" ? s : "ready"),
  options: { showTarget: true, showKappa: false },
  contentControls: [
    { type: "toggle", key: "showTarget", label: "Target (80%)", when: (c) => c.variant !== "badge" },
    { type: "toggle", key: "showKappa", label: "Fleiss' kappa", when: (c) => c.variant !== "badge" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px", when: (c) => c.variant !== "badge" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 20, max: 40, unit: "px", when: (c) => c.variant !== "badge" },
        { type: "slider", key: "cellRadius", label: "Cell radius", min: 0, max: 8, unit: "px", when: (c) => c.variant !== "badge" },
        { type: "slider", key: "pictureWidth", label: "Picture width", min: 120, max: 300, unit: "px", when: (c) => c.variant === "full" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "agreeColor", label: "Agrees", swatches: ["#a5d8b0", "#a9cdf5", "#c9ccd3"] },
        { type: "color", key: "differColor", label: "Differs", swatches: ["#f0702c", "#7a5af0", "#17181c"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const badge = c.variant === "badge";
    return (
      <>
        <div style={badge ? { display: "grid", justifyItems: "center" } : { maxWidth: c.variant === "compact" ? 440 : 680, margin: "0 auto" }}>
          <AgreementMeter
            key={status}
            items={itemsFor(status)}
            people={people}
            labels={CLIP_LABELS}
            noun={NOUN}
            target={c.showTarget ? 0.8 : undefined}
            showKappa={c.showKappa}
            variant={c.variant as AgreementMeterVariant}
            size={c.size}
            status={(status === "loading" ? "loading" : "ready") as AgreementMeterStatus}
            tokens={tokens}
          />
        </div>
        {info(
          <p>
            {c.variant === "full" && "Drag across the meter to look through the clips, or press a person to see only what they differ on. Footage: "}
            {c.variant === "full" ? (
              <>
                Intel IoT DevKit sample videos,{" "}
                <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/">
                  CC BY 4.0
                </a>
                , trimmed.
              </>
            ) : (
              "Made from the same fifty clips as the full meter."
            )}
          </p>,
        )}
      </>
    );
  },
  usage: (c, _tok, status) => ({
    types: ["AgreementItem", "AgreementLabel", "AgreementPerson"],
    data: `const people: AgreementPerson[] = ${ts(people)};

const labels: AgreementLabel[] = ${ts(CLIP_LABELS)};

/** What each person said about each clip. The meter works out the rest. */
const items: AgreementItem[] = [
${itemsFor(status)
  .map((i) => `  ${JSON.stringify({ ...i, image: HOST + i.image })},`)
  .join("\n")}
];`,
    props: {
      items: raw("items"),
      people: raw("people"),
      labels: raw("labels"),
      noun: raw(JSON.stringify(NOUN)),
      target: c.showTarget && c.variant !== "badge" ? 0.8 : undefined,
      showKappa: (c.showKappa && c.variant !== "badge") || undefined,
    },
  }),
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. Works in React 18/19 projects whose bundler supports CSS imports.",
  installNotes: ["The sample pictures are hosted with this library: Intel IoT DevKit sample videos, CC BY 4.0, trimmed. Swap in your own."],
  props: [
    { name: "items", type: "AgreementItem[]", description: "What was labelled: id, name, `votes` by person id, and a picture if there is one. The score is worked out from these." },
    { name: "people", type: "AgreementPerson[]", description: "Who labelled it: id, name and photo. Without a photo the initial shows." },
    { name: "labels", type: "AgreementLabel[]", description: "Id, name and colour of each label." },
    { name: "noun", type: "[one, many]", default: '["item", "items"]', description: "What to call them, e.g. clip and clips." },
    { name: "target", type: "number", description: "Share everyone should agree on, 0 to 1. Drawn as a line, with how many are left to reach it." },
    { name: "showKappa", type: "boolean", default: "false", description: "Adds Fleiss' kappa, over the items everybody answered." },
    { name: "selectedId / defaultSelectedId / onSelect", type: "string / (id: string) => void", description: "The picked item. Starts on the first one people differ on." },
    { name: "variant", type: '"full" | "compact" | "badge"', default: '"full"', description: "With the picked item, the meter alone, or one inline pill." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, row height, padding and picture." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Loading shows still placeholders." },
    { name: "tokens", type: "Partial<AgreementMeterTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Deciding whether a batch is ready, and what to talk about if it isn't.",
      "Going through disagreements together, one at a time.",
      "The badge in a table of batches, the full meter once one is opened.",
    ],
    avoid: [
      "Ranking people. Somebody who differs may be the one who is right.",
      "More than about two hundred items at once. The columns get too thin to pick; show one batch.",
      "Two people only. Every difference is a tie, so nobody stands out.",
    ],
    accessibility: [
      "The meter is a slider: arrow keys move one item at a time and read out who said what.",
      "Whoever differs is a dot and everyone else a bar, so colour is never the only cue.",
      "Each person is a button named with how many they differ on.",
    ],
  },
  features: [
    { title: "Made of the work itself", items: ["A column for every clip, a row for every person", "Agreed on the left, so it fills like a meter", "The score is counted, never typed in"] },
    { title: "Straight to the differences", items: ["Drag across to look through them", "Press a person to see only theirs", "Who said what, beside the picture"] },
    { title: "Honest about the target", items: ["A line across the meter", "How many more it takes to get there", "Fleiss' kappa when you need it"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Each column is a clip, each dot somebody who differs", hold: 1600 },
      { action: "click", target: nth(".fdam-steps button", 1), label: "Go to the next difference", hold: 1300 },
      { action: "click", target: nth(".fdam-names button", 1), label: "Only what Kenji sees differently", hold: 1700 },
      { action: "click", target: nth(".fdam-steps button", 1), label: "And through those", hold: 1300 },
      { action: "click", target: nth(".fdam-names button", 1), label: "Back to everyone", hold: 1200 },
      { action: "config", patch: { variant: "badge" }, label: "As a badge for a table", hold: 1500 },
    ],
  },
});
