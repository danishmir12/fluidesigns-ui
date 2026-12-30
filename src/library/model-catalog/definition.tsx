"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { MODELS } from "@/lib/model-samples";
import { MODEL_CATALOG_BASE_TOKENS, MODEL_CATALOG_SIZES, MODEL_CATALOG_VARIANTS, ModelCatalog, modelCatalogTokensToStyle, resolveModelCatalogTokens } from "./model-catalog";
import type { ModelCatalogStatus, ModelCatalogVariant } from "./types";

const STARTS_WITH = ["harbour-large", "harbour-small"];
const IN_USE = "harbour-small";
const pickedFor = (state: string) => (state === "ready" ? STARTS_WITH : []);

/** The catalog with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string) => void } & Pick<React.ComponentProps<typeof ModelCatalog>, "variant" | "size" | "tokens">) {
  const [status, setStatus] = useState<ModelCatalogStatus>(state === "loading" || state === "error" ? state : "ready");
  return (
    <ModelCatalog
      {...props}
      models={state === "empty" ? [] : MODELS}
      status={status}
      defaultPicked={pickedFor(state)}
      usedId={IN_USE}
      onCompare={(models) => onDone(`This is where ${models.map((m) => m.name).join(" and ")} would open in a Model playground.`)}
      onReload={() => setStatus("ready")}
    />
  );
}

export const modelCatalogDefinition = kitDefinition({
  slug: "model-catalog",
  name: "Model catalog",
  description: "Every model a team can use, with its price and speed. Pick up to three to compare.",
  file: "model-catalog",
  component: "ModelCatalog",
  selector: ".fdmc",
  resolve: resolveModelCatalogTokens,
  toStyle: modelCatalogTokensToStyle,
  baseTokens: MODEL_CATALOG_BASE_TOKENS,
  sizes: MODEL_CATALOG_SIZES,
  variants: MODEL_CATALOG_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "none", label: "None picked", description: "Before anyone chooses" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No models yet", description: "Nothing to pick from" },
    { value: "error", label: "Didn't load", description: "The models couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" || s === "none" ? "ready" : s),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 40, max: 88, unit: "px" },
        { type: "slider", key: "logoSize", label: "Logo", min: 16, max: 40, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [note, setNote] = useState<string | null>(null);
    return (
      <>
        <Example key={status} state={status} variant={c.variant as ModelCatalogVariant} size={c.size} tokens={tokens} onDone={setNote} />
        {info(<p>{note ?? "Pick models from the list to compare them. The models and prices are made up."}</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["CatalogModel"],
    data: `const models: CatalogModel[] = ${ts(status === "empty" ? [] : MODELS)};`,
    props: {
      models: raw("models"),
      defaultPicked: pickedFor(status).length ? raw(JSON.stringify(pickedFor(status))) : undefined,
      usedId: IN_USE,
      onCompare: raw("(models) => console.log(models.map((model) => model.id))"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. It keeps what is picked, or hands that to you with picked and onPickedChange.",
  installNotes: ["The models and prices are made up. Pass in the ones your team can use."],
  props: [
    { name: "models", type: "CatalogModel[]", description: "Name, maker, logo, what it is good at, how much it reads at once, prices per million tokens and speed." },
    { name: "picked / defaultPicked / onPickedChange", type: "string[] / (ids: string[]) => void", description: "The picked models, by id, in the order they were picked." },
    { name: "max", type: "number", default: "3", description: "How many can be picked." },
    { name: "onCompare", type: "(models: CatalogModel[]) => void", description: "Adds the main button, for the picked models. Reads Try model while there is one." },
    { name: "usedId", type: "string | null", description: "The model your product uses now." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the models didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading, search and the main button, or the list alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<ModelCatalogTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Choosing which models to try for a job.",
      "Checking what a model costs before using it for more.",
      "A few words on what each model is good at, in the team's own terms.",
    ],
    avoid: [
      "Deciding on price alone. Try the picked ones on your own data first.",
      "Listing models people may not use. Leave them out.",
      "Prices typed in by hand. They change, so load them.",
    ],
    accessibility: [
      "Pick and Take out are toggle buttons that name their model.",
      "It is a real table: headings say how they are sorted.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on Pick changes the height of its row.",
    ],
  },
  features: [
    { title: "Lists what there is", items: ["What each model is good at", "Price, speed and how much it reads", "Search, and sorting on every column"] },
    { title: "Compares a few", items: ["Up to three at a time", "Picked rows stand out", "One button for what comes next"] },
    { title: "Says what is in use", items: ["The model you have now, in its row", "What a change would cost", "No name to look up"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Two models picked", hold: 1500 },
      { action: "click", target: (root) => root.querySelector('.fdmc-row[data-model="plume"] .fdmc-btn'), label: "Add a third", hold: 1500 },
      { action: "click", target: byText(".fdmc-table th button", "Price in"), label: "Sort by price", hold: 1700 },
      { action: "click", target: byText(".fdmc-head button", "Compare"), label: "Compare them", hold: 1500 },
    ],
  },
});
