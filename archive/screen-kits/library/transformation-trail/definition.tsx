"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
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
const special = (s: string) => s === "tampered" || s === "empty";

export const transformationTrailDefinition = kitDefinition({
  slug: "transformation-trail",
  name: "Transformation trail",
  description:
    "Everything done to the data, in order. The band is as wide as the data that's left, so you can see where clips were taken out and open the step to read why. Check the chain to find out whether any step was edited afterwards.",
  file: "transformation-trail",
  component: "TransformationTrail",
  selector: ".fdtt",
  resolve: resolveTransformationTrailTokens,
  toStyle: transformationTrailTokensToStyle,
  baseTokens: TRANSFORMATION_TRAIL_BASE_TOKENS,
  sizes: TRANSFORMATION_TRAIL_SIZES,
  variants: TRANSFORMATION_TRAIL_VARIANTS,
  defaultVariant: "ribbon",
  readyLabel: "Ready",
  states: [
    { value: "tampered", label: "Step edited later", description: "The chain check finds a broken link" },
    { value: "empty", label: "No steps yet", description: "Nothing has been done to the data" },
    { value: "loading", label: "Loading", description: "Skeleton while the trail is fetched" },
  ],
  stateToProp: (s) => (special(s) ? "ready" : s),
  options: { startOpen: true },
  contentControls: [{ type: "toggle", key: "startOpen", label: "Start with a step open" }],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "bandWidth", label: "Band width", min: 46, max: 140, unit: "px", when: (c) => c.variant === "ribbon" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "bandColor", label: "Data kept", swatches: ["#1f6f5c", "#2f4b8f", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "removedColor", label: "Data removed", swatches: ["#b0601a", "#a16207", "#9f4a6b"] },
        { type: "color", key: "brokenColor", label: "Broken link", swatches: ["#b93a32", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and fingerprint", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "strip" ? undefined : 660 }}>
        <TransformationTrail
          key={`${status}-${c.startOpen}`}
          steps={stepsFor(status)}
          unit="clips"
          defaultOpenId={c.startOpen ? "deidentify" : null}
          variant={c.variant as TransformationTrailVariant}
          size={c.size}
          status={(special(status) ? "ready" : status) as TransformationTrailStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Open a step for its reasons and figures. On De-identified, drag across the frame to compare. Try Check the chain, then again with the state set to Step edited later.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["TrailStep"],
    data: `const steps: TrailStep[] = ${ts(stepsFor(status))};`,
    props: { steps: raw("steps"), unit: "clips", defaultOpenId: c.startOpen ? "deidentify" : undefined },
  }),
  reactNote: "Client component. The check compares each step's previousHash with the hash of the step before; pass verifyStep to recompute the fingerprints on your server.",
  props: [
    { name: "steps", type: "TrailStep[]", description: "Steps in order: kind, actor, time, items in and out, reasons for removal, and fingerprints." },
    { name: "title / unit", type: "string", description: "Heading, and what is being counted, e.g. clips." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null", description: "Which step is open. One at a time." },
    { name: "verifyStep", type: "(step, previous) => boolean | Promise<boolean>", description: "Checks one link of the chain. The default compares the stored fingerprints." },
    { name: "onVerified", type: "({ ok, brokenId? }) => void", description: "Called when the check ends." },
    { name: "onOpenConsent", type: "(consent: string) => void", description: "Makes the consent chip a button, e.g. to open that version in the Licence record." },
    { name: "variant", type: '"ribbon" | "rail" | "strip"', default: '"ribbon"', description: "Narrowing band, plain line, or steps side by side." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, band width and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while the trail is fetched." },
    { name: "tokens", type: "Partial<TransformationTrailTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Give a reason for every item removed. An unexplained drop is the first thing a lawyer asks about.", "Name the tool and its version, so the step can be repeated.", "Use verifyStep with real hashes before you call a trail tamper-proof."],
    avoid: ["Merging steps to make the trail look shorter.", "Showing people's faces in the before frame outside the team that may see them."],
    accessibility: ["Counts are written out; the band is decoration on top.", "The compare handle is a slider: arrow keys move it.", "The result of the chain check is announced."],
  },
  features: [{ title: "Shows what was taken out", items: ["Band width follows the count", "Before and after comparison", "Finds a step that was edited later"] }],
  demo: {
    config: { startOpen: false },
    steps: [
      { action: "wait", label: "12,480 clips in, 10,412 out", hold: 1300 },
      { action: "click", target: nth(".fdtt-row", 2), label: "Why 908 clips were left out", hold: 1800 },
      { action: "click", target: byText(".fdtt-btn", "Check the chain"), label: "Check that no step was edited", hold: 2400 },
      { action: "config", patch: { state: "tampered" }, label: "The same trail with one step edited", hold: 700 },
      { action: "click", target: byText(".fdtt-btn", "Check the chain"), label: "The check finds it", hold: 2200 },
    ],
  },
});
