"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { MODELS, MODEL_QUESTIONS, MODEL_SETTINGS, answerFacts, sampleAnswer } from "@/lib/model-samples";
import { MODEL_CATALOG_BASE_TOKENS, MODEL_CATALOG_SIZES, MODEL_CATALOG_VARIANTS, ModelCatalog, modelCatalogTokensToStyle, resolveModelCatalogTokens } from "./model-catalog";
import type { CatalogModel, ModelAnswer, ModelCatalogStatus, ModelCatalogVariant } from "./types";

type Note = { text: string; undo?: () => void };
const STARTS_WITH = ["harbour-large", "harbour-small"];
const QUESTION = MODEL_QUESTIONS[0].text;
const IN_USE = "harbour-small";
const answered = (m: CatalogModel): ModelAnswer => {
  const text = sampleAnswer(m.id, QUESTION)!;
  return { status: "done", text, ...answerFacts(m, QUESTION, text) };
};
const ANSWERED = Object.fromEntries(MODELS.filter((m) => STARTS_WITH.includes(m.id)).map((m) => [m.id, answered(m)]));

/** The catalog with sample answers that are written out at each model's own speed: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof ModelCatalog>, "variant" | "size" | "tokens">) {
  const [answers, setAnswers] = useState<Record<string, ModelAnswer>>(state === "ready" ? ANSWERED : {});
  const [used, setUsed] = useState(IN_USE);
  const [status, setStatus] = useState<ModelCatalogStatus>(state === "loading" || state === "error" ? state : "ready");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <ModelCatalog
      {...props}
      models={state === "empty" ? [] : MODELS}
      status={status}
      defaultPicked={state === "none" && props.variant !== "playground" ? [] : STARTS_WITH}
      defaultQuestion={QUESTION}
      examples={MODEL_QUESTIONS}
      settings={MODEL_SETTINGS}
      answers={answers}
      usedId={used}
      onRun={({ question, models }) => {
        clearInterval(timer.current);
        const full = Object.fromEntries(models.map((m) => [m.id, sampleAnswer(m.id, question)]));
        if (Object.values(full).some((a) => a === null)) {
          onDone("Your own question would go to the models here. The sample answers only cover the ones under Examples.");
          return;
        }
        const from = Date.now();
        const at = (): Record<string, ModelAnswer> =>
          Object.fromEntries(
            models.map((m) => {
              const text = full[m.id]!;
              // Each one thinks for 0.4 seconds, then writes about four letters a token.
              const letters = Math.max(0, Math.floor(((Date.now() - from) / 1000 - 0.4) * m.speed * 4));
              return [m.id, letters >= text.length ? { status: "done", text, ...answerFacts(m, question, text) } : { status: "writing", text: text.slice(0, letters) }];
            }),
          );
        setAnswers(at());
        timer.current = setInterval(() => {
          const next = at();
          setAnswers((a) => ({ ...a, ...next }));
          if (Object.values(next).every((a) => a.status === "done")) clearInterval(timer.current);
        }, 50);
      }}
      onStop={() => {
        clearInterval(timer.current);
        setAnswers((a) => Object.fromEntries(Object.entries(a).filter(([, x]) => x.status === "done")));
      }}
      onUse={(m) => {
        const before = used;
        setUsed(m.id);
        onDone(`${m.name} is in use from now on.`, () => setUsed(before));
      }}
      onReload={() => setStatus("ready")}
    />
  );
}

export const modelCatalogDefinition = kitDefinition({
  slug: "model-catalog",
  name: "Model catalog and playground",
  description: "Every model a team can use, with its price and speed. Pick up to three, ask them the same question and use the one that answers best.",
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
    { value: "none", label: "Not asked yet", description: "Before a question is sent" },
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
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "logoSize", label: "Logo", min: 16, max: 40, unit: "px" },
        { type: "slider", key: "answerHeight", label: "Room for an answer", min: 60, max: 260, unit: "px", when: (c) => c.variant !== "catalog" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [note, setNote] = useState<Note | null>(null);
    return (
      <>
        <Example key={status} state={status} variant={c.variant as ModelCatalogVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
        {info(
          note ? (
            <p>
              {note.text}{" "}
              {note.undo && (
                <button
                  type="button"
                  className="cursor-pointer underline underline-offset-2"
                  onClick={() => {
                    note.undo?.();
                    setNote(null);
                  }}
                >
                  Undo
                </button>
              )}
            </p>
          ) : (
            <p>Pick models from the list, choose a question under Examples and ask them all. The models, prices and answers are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (c, _tok, status) => ({
    types: ["CatalogModel"],
    data: `const models: CatalogModel[] = ${ts(status === "empty" ? [] : MODELS)};`,
    props: {
      models: raw("models"),
      defaultPicked: status === "empty" || (status === "none" && c.variant !== "playground") ? undefined : raw(JSON.stringify(STARTS_WITH)),
      defaultQuestion: raw(JSON.stringify(QUESTION)),
      examples: raw(JSON.stringify(MODEL_QUESTIONS)),
      settings: raw(JSON.stringify(MODEL_SETTINGS)),
      answers: status === "ready" ? raw(JSON.stringify(ANSWERED)) : undefined,
      usedId: IN_USE,
      onRun: raw("({ question, models, settings }) => console.log(question, models.length, settings)"),
      onStop: raw("() => console.log(\"stop\")"),
      onUse: raw("(model) => console.log(\"use\", model.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. It doesn't call any model itself: onRun hands you the question, and you pass the answers back as they are written.",
  installNotes: ["The models, prices and answers are made up. Pass in the ones your team can use."],
  props: [
    { name: "models", type: "CatalogModel[]", description: "Name, maker, logo, what it is good at, how much it reads at once, prices per million tokens and speed." },
    { name: "picked / defaultPicked / onPickedChange", type: "string[] / (ids: string[]) => void", description: "The models to ask, in the order they were picked." },
    { name: "max", type: "number", default: "3", description: "How many can be asked at once." },
    { name: "defaultQuestion / examples", type: "string / ModelQuestion[]", description: "What the question starts with, and ready questions in a menu." },
    { name: "settings", type: "ModelSetting[]", description: "Menus beside the question. What is chosen comes with onRun." },
    { name: "onRun", type: "({ question, models, settings }) => void", description: "Adds the main button. Also runs with Ctrl or Cmd and Enter in the question." },
    { name: "answers", type: "Record<string, ModelAnswer>", description: "By model id: writing, done or error, the text so far, and the seconds and dollars it took." },
    { name: "onStop", type: "() => void", description: "Turns the main button into Stop while answers are being written." },
    { name: "usedId / onUse", type: "string | null / (model) => void", description: "The model your product uses now, and Use this model under each answer." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the models didn't load." },
    { name: "variant", type: '"full" | "catalog" | "playground"', default: '"full"', description: "The models with a place to ask the picked ones, or either of the two alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<ModelCatalogTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Choosing a model for a job, with a question from your own data.",
      "Asking again after a new model comes out, to see if it is worth changing.",
      "A few words on what each model is good at, in the team's own terms.",
    ],
    avoid: [
      "Deciding on one question. Try a few, then measure on a labelled dataset.",
      "Listing models people may not use. Leave them out.",
      "Prices typed in by hand. They change, so load them.",
    ],
    accessibility: [
      "Try and Take out are toggle buttons that name their model.",
      "Each answer is a region with the name of its model, marked as busy while it is written.",
      "Menus open and move with the keyboard, and Ctrl or Cmd with Enter asks.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on Try changes the height of its row.",
    ],
  },
  features: [
    { title: "Lists what there is", items: ["What each model is good at", "Price, speed and how much it reads", "Search, and sorting on every column"] },
    { title: "Asks them the same thing", items: ["Up to three, side by side", "Answers appear as they are written", "Ready questions, length and creativity"] },
    { title: "Helps to choose", items: ["The seconds each one took", "What 1,000 answers like it cost", "Use this model, right under its answer"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "The same question, two models", hold: 1700 },
      { action: "click", target: (root) => root.querySelector('.fdmc-row[data-model="plume"] .fdmc-btn'), label: "Add a third", hold: 1300 },
      { action: "click", target: byText(".fdmc-head button", "Ask"), label: "Ask all of them", hold: 2800 },
      { action: "click", target: (root) => root.querySelector('.fdmc-answer[aria-label="Plume"] footer button'), label: "Use the best one", hold: 1500 },
    ],
  },
});
