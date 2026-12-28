"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { MODELS, SITES, WARD_NOTES_RECOVERED } from "@/lib/deployment-samples";
import { MODEL_PLACEMENT_BASE_TOKENS, MODEL_PLACEMENT_SIZES, MODEL_PLACEMENT_VARIANTS, ModelPlacement, modelPlacementTokensToStyle, resolveModelPlacementTokens } from "./model-placement";
import type { ModelPlacementVariant, PlacedModel } from "./types";

const SURFACES = ["#f7f7f7", "#f6f8f7", "#faf7f2"];
const BORDERS = ["#ebebeb", "#dfe8e4", "#ebe5da"];

const DOWN: PlacedModel = { ...MODELS[3], health: "down", copies: { ready: 0, total: 2 }, note: "Both copies stopped at 14:21. The on-call engineer has been paged." };
const modelsFor = (status: string): PlacedModel[] =>
  status === "empty"
    ? []
    : status === "healthy"
      ? [WARD_NOTES_RECOVERED, ...MODELS.slice(1)]
      : status === "down"
        ? MODELS.map((m) => (m.id === DOWN.id ? DOWN : m))
        : MODELS;

export const modelPlacementDefinition = kitDefinition({
  slug: "model-placement",
  name: "Model placement",
  description:
    "Where each model runs, drawn as a floor plan: your own rooms behind one wall, a provider's region outside it. Pick a model to see its hardware, its copies and how fast it answers.",
  file: "model-placement",
  component: "ModelPlacement",
  selector: ".fdmp",
  resolve: resolveModelPlacementTokens,
  toStyle: modelPlacementTokensToStyle,
  baseTokens: MODEL_PLACEMENT_BASE_TOKENS,
  sizes: MODEL_PLACEMENT_SIZES,
  variants: MODEL_PLACEMENT_VARIANTS,
  defaultVariant: "plan",
  readyLabel: "One model slow",
  states: [
    { value: "healthy", label: "All healthy", description: "Nothing needs a look" },
    { value: "down", label: "A model is down", description: "No copies are answering" },
    { value: "empty", label: "Nothing deployed", description: "Before the first model" },
    { value: "loading", label: "Loading", description: "Skeleton while places are fetched" },
  ],
  stateToProp: (s) => (s === "loading" ? s : "ready"),
  options: { showDetail: true },
  contentControls: [
    { type: "toggle", key: "showDetail", label: "Facts for the picked model" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "wallWidth", label: "Wall thickness", min: 1, max: 6, step: 0.5, unit: "px", when: (c) => c.variant === "plan" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Picked", swatches: ["#3450d8", "#0f766e", "#6d4bb0", "#1c1c1e"] },
        { type: "color", key: "wallColor", label: "Walls", swatches: ["#1c1c1e", "#3450d8", "#12403a", "#3a2f55"] },
        { type: "color", key: "healthyColor", label: "Healthy", swatches: ["#1d7f4f", "#0f766e", "#3450d8"] },
        { type: "color", key: "slowColor", label: "Slow", swatches: ["#94600f", "#a16207", "#7048e8"] },
        { type: "color", key: "downColor", label: "Down", swatches: ["#c0362f", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and quiet areas", swatches: SURFACES },
        { type: "color", key: "borderColor", label: "Border", swatches: BORDERS },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "panel" ? 400 : undefined }}>
        <ModelPlacement
          key={status}
          sites={SITES}
          models={modelsFor(status)}
          defaultSelectedId={MODELS[0].id}
          showDetail={c.showDetail}
          variant={c.variant as ModelPlacementVariant}
          size={c.size}
          status={status === "loading" ? "loading" : "ready"}
          tokens={tokens}
        />
      </div>
      {info(<p>Pick a model for its facts. The warning at the top right steps through the models that need a look. Each small bar is one running copy.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["PlacedModel", "PlacementSite"],
    data: `const sites: PlacementSite[] = ${ts(SITES)};\n\nconst models: PlacedModel[] = ${ts(modelsFor(status))};`,
    props: { sites: raw("sites"), models: raw("models"), defaultSelectedId: MODELS[0].id, showDetail: c.showDetail ? undefined : false },
  }),
  reactNote: "Client component. Pass selectedId and onSelect to drive the rest of a screen from the picked model.",
  props: [
    { name: "sites", type: 'PlacementSite[]', description: "Places a model can run. On-premises and your cloud are drawn inside the wall, a provider region outside." },
    { name: "models", type: 'PlacedModel[]', description: "Name, site, health, copies, hardware and speed." },
    { name: "selectedId / defaultSelectedId", type: 'string | null', description: "The picked model, controlled or not." },
    { name: "onSelect", type: '(id | null) => void', description: "Called when a model is picked or let go." },
    { name: "wallLabel", type: 'string', default: '"Inside your walls"', description: "Label on the outer wall." },
    { name: "showDetail", type: 'boolean', default: 'true', description: "Facts for the picked model." },
    { name: "variant", type: '"plan" | "list" | "panel"', default: '"plan"', description: "Floor plan, filterable rows, or grouped for a side panel." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while places are fetched." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<ModelPlacementTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Draw the wall where your control ends, not where the contract ends.", "Say in the note what is wrong and what is being done.", "Name models by the job they do."],
    avoid: ["More than three rooms inside the wall. Use the list instead.", "Internal host names on the plan. Keep them in the logs."],
    accessibility: ["Health is written in words when it is not healthy, never only a colour.", "Each model is a button that reports whether it is picked.", "The facts are announced when another model is picked."],
  },
  features: [{ title: "Location you can see", items: ["Your walls, your rooms, and what sits outside", "One bar per running copy", "Steps through the models that need a look"] }],
  demo: {
    steps: [
      { action: "wait", label: "Five models, three places", hold: 1200 },
      { action: "click", target: nth(".fdmp-model", 2), label: "The scan reader, in your cloud", hold: 1500 },
      { action: "click", target: byText(".fdmp-model", "Policy search"), label: "Outside the walls, public data only", hold: 1700 },
      { action: "click", target: byText(".fdmp-alert", "needs a look"), label: "Straight to the slow one", hold: 1700 },
    ],
  },
});
