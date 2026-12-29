"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { STEPS, TAMPERED_STEPS } from "@/lib/provenance-samples";
import {
  TRANSFORMATION_TRAIL_BASE_TOKENS,
  TRANSFORMATION_TRAIL_SIZES,
  TRANSFORMATION_TRAIL_VARIANTS,
  TransformationTrail,
  resolveTransformationTrailTokens,
  transformationTrailTokensToStyle,
} from "./transformation-trail";
import type { TransformationTrailStatus, TransformationTrailVariant } from "./types";

const stepsFor = (status: string) => (status === "tampered" ? TAMPERED_STEPS : status === "empty" ? [] : STEPS);
/** The step with the most to see: drag across the picture to compare. */
const OPENS_ON = "deidentify";
const special = (s: string) => s === "tampered" || s === "empty";

export const transformationTrailDefinition = kitDefinition({
  slug: "transformation-trail",
  name: "Transformation trail",
  description: "What was done to a dataset, step by step. Each line says how many clips were taken out and how many are left, and the picture shows the same clip after that step.",
  file: "transformation-trail",
  component: "TransformationTrail",
  selector: ".fdtt",
  resolve: resolveTransformationTrailTokens,
  toStyle: transformationTrailTokensToStyle,
  baseTokens: TRANSFORMATION_TRAIL_BASE_TOKENS,
  sizes: TRANSFORMATION_TRAIL_SIZES,
  variants: TRANSFORMATION_TRAIL_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "tampered", label: "Step changed later", description: "The check finds it" },
    { value: "empty", label: "No steps yet", description: "Nothing has been done to the data" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
  ],
  stateToProp: (s) => (special(s) ? "ready" : s),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "listWidth", label: "List width", min: 260, max: 420, unit: "px", when: (c) => c.variant === "full" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 30, max: 56, unit: "px" },
        { type: "slider", key: "rowRadius", label: "Row radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "removedColor", label: "Taken out", swatches: ["#f0702c", "#d99a00", "#9f4a6b"] },
        { type: "color", key: "editedColor", label: "Changed later", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [note, setNote] = useState("");
    return (
    <>
      <div style={{ maxWidth: c.variant === "compact" ? 440 : undefined, margin: "0 auto" }}>
        <TransformationTrail
          key={status}
          steps={stepsFor(status)}
          unit="clips"
          defaultStepId={OPENS_ON}
          variant={c.variant as TransformationTrailVariant}
          size={c.size}
          status={(special(status) ? "ready" : status) as TransformationTrailStatus}
          tokens={tokens}
          onStepChange={c.variant === "full" ? () => setNote("") : undefined}
          onDownload={() => setNote("This is where the record would download.")}
          onOpenStep={(step) => setNote(`This is where the ${step.out.toLocaleString("en")} clips left after ${step.title} would open.`)}
        />
      </div>
      {info(<p>{note && `${note} `}{c.variant === "full" && "Press a step to see the clip as it was then. "}For a check that finds something, set the state to Step changed later.</p>)}
    </>
    );
  },
  usage: (c, _tok, status) => ({
    types: ["TrailStep"],
    data: `const steps: TrailStep[] = ${ts(stepsFor(status))};`,
    props: { steps: raw("steps"), unit: "clips", defaultStepId: OPENS_ON, onDownload: raw("() => console.log(\"download\")"), onOpenStep: c.variant === "full" ? raw("(step) => console.log(\"open\", step.id)") : undefined },
  }),
  reactNote: "Client component. The check compares each step's previousHash with the hash of the step before; pass verifyStep to recompute the fingerprints on your server.",
  props: [
    { name: "steps", type: "TrailStep[]", description: "Steps in order: what was done, by whom, items in and out, reasons, a picture and fingerprints." },
    { name: "unit", type: "string", default: '"items"', description: "What is being counted, e.g. clips." },
    { name: "stepId / defaultStepId / onStepChange", type: "string / (id: string) => void", description: "The picked step. Starts on the last one." },
    { name: "verifyStep", type: "(step, previous) => boolean | Promise<boolean>", description: "Checks one link of the chain. The default compares the stored fingerprints." },
    { name: "onVerified", type: "({ ok, editedId? }) => void", description: "Called when the check ends." },
    { name: "onDownload", type: "() => void", description: "Adds a Download record button." },
    { name: "onOpenStep", type: "(step) => void", description: "Adds a link to the items as they were after the picked step." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With the picked step, or the steps alone. Compact is only to read unless onStepChange is given." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, list width and row height." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Loading shows still placeholders." },
    { name: "tokens", type: "Partial<TransformationTrailTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Showing a buyer or a lawyer where a dataset came from.",
      "Giving a reason for every item taken out. An unexplained drop is the first thing people ask about.",
      "Following the same item through every step, so each change is easy to see.",
    ],
    avoid: [
      "More than about eight steps. Put small ones together.",
      "Relying on hidden to protect anyone. It blurs in the browser and the original file can still be opened, so send an already blurred picture to people who may not see faces.",
      "Calling a trail tamper-proof on the default check alone. Use verifyStep with real fingerprints.",
    ],
    accessibility: [
      "The steps are tabs: arrow keys move between them, and each says how many are left.",
      "Counts are written out, so colour is never the only cue.",
      "The compare handle is a slider that arrow keys move.",
      "The result of the check is announced.",
    ],
  },
  features: [
    { title: "Reads like a statement", items: ["A line for every step", "What was taken out, and what is left", "Press a line for the reasons"] },
    { title: "One clip, all the way through", items: ["The same picture after every step", "Drag to compare before and after the blur"] },
    { title: "Finds later changes", items: ["Checks each step against the next", "Goes to the one that changed", "Your own check, if you have one"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Every step, and how many clips are left", hold: 1500 },
      { action: "click", target: nth(".fdtt-list [role=tab]", 2), label: "908 were taken out here, and why", hold: 1900 },
      { action: "click", target: nth(".fdtt-list [role=tab]", 4), label: "The same clip, labelled", hold: 1500 },
      { action: "click", target: ".fdtt-check", label: "Has anything been changed since?", hold: 2200 },
      { action: "config", patch: { state: "tampered" }, label: "The same trail with one step changed", hold: 700 },
      { action: "click", target: ".fdtt-check", label: "The check finds it", hold: 2400 },
    ],
  },
});
