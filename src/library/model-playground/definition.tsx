"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { MODELS, MODEL_QUESTIONS, MODEL_SETTINGS, answerFacts, sampleAnswer } from "@/lib/model-samples";
import { MODEL_PLAYGROUND_BASE_TOKENS, MODEL_PLAYGROUND_SIZES, MODEL_PLAYGROUND_VARIANTS, ModelPlayground, modelPlaygroundTokensToStyle, resolveModelPlaygroundTokens } from "./model-playground";
import type { PlaygroundModel, ModelAnswer, ModelPlaygroundStatus, ModelPlaygroundVariant } from "./types";

type Note = { text: string; undo?: () => void };
const STARTS_WITH = ["harbour-large", "harbour-small"];
const QUESTION = MODEL_QUESTIONS[0].text;
const IN_USE = "harbour-small";
/** What the playground needs to know about a model. */
const CHOICES: PlaygroundModel[] = MODELS.map(({ id, name, maker, logoUrl }) => ({ id, name, maker, logoUrl }));
const full = (m: PlaygroundModel) => MODELS.find((x) => x.id === m.id)!;
const answered = (m: PlaygroundModel): ModelAnswer => {
  const text = sampleAnswer(m.id, QUESTION)!;
  return { status: "done", text, ...answerFacts(full(m), QUESTION, text) };
};
const ANSWERED = Object.fromEntries(CHOICES.filter((m) => STARTS_WITH.includes(m.id)).map((m) => [m.id, answered(m)]));

/** The playground with sample answers that are written out at each model's own speed: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof ModelPlayground>, "variant" | "size" | "tokens">) {
  const picks = state === "none" ? [] : STARTS_WITH;
  const [answers, setAnswers] = useState<Record<string, ModelAnswer>>(state === "ready" ? ANSWERED : {});
  const [used, setUsed] = useState(IN_USE);
  const [status, setStatus] = useState<ModelPlaygroundStatus>(state === "loading" || state === "error" ? state : "ready");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <ModelPlayground
      {...props}
      models={CHOICES}
      status={status}
      defaultPicked={picks}
      defaultQuestion={QUESTION}
      examples={MODEL_QUESTIONS}
      settings={MODEL_SETTINGS}
      answers={answers}
      usedId={used}
      onRun={({ question, models }) => {
        clearInterval(timer.current);
        const texts = Object.fromEntries(models.map((m) => [m.id, sampleAnswer(m.id, question)]));
        if (Object.values(texts).some((a) => a === null)) {
          onDone("Your own question would go to the models here. The sample answers only cover the ones under Examples.");
          return;
        }
        const from = Date.now();
        const at = (): Record<string, ModelAnswer> =>
          Object.fromEntries(
            models.map((m) => {
              const text = texts[m.id]!;
              // Each one thinks for 0.4 seconds, then writes about four letters a token.
              const letters = Math.max(0, Math.floor(((Date.now() - from) / 1000 - 0.4) * full(m).speed * 4));
              return [m.id, letters >= text.length ? { status: "done", text, ...answerFacts(full(m), question, text) } : { status: "writing", text: text.slice(0, letters) }];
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

export const modelPlaygroundDefinition = kitDefinition({
  slug: "model-playground",
  name: "Model playground",
  description: "Ask up to three models the same question, read the answers beside each other, and use the one that answers best.",
  file: "model-playground",
  component: "ModelPlayground",
  selector: ".fdmp",
  resolve: resolveModelPlaygroundTokens,
  toStyle: modelPlaygroundTokensToStyle,
  baseTokens: MODEL_PLAYGROUND_BASE_TOKENS,
  sizes: MODEL_PLAYGROUND_SIZES,
  variants: MODEL_PLAYGROUND_VARIANTS,
  defaultVariant: "columns",
  readyLabel: "Ready",
  states: [
    { value: "new", label: "Not asked yet", description: "Before a question is sent" },
    { value: "none", label: "No model picked", description: "Nothing to ask yet" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "error", label: "Didn't load", description: "The models couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "new" || s === "none" ? "ready" : s),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "logoSize", label: "Logo", min: 16, max: 40, unit: "px" },
        { type: "slider", key: "answerHeight", label: "Room for an answer", min: 60, max: 260, unit: "px" },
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
        <Example key={status} state={status} variant={c.variant as ModelPlaygroundVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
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
            <p>Choose a question under Examples and ask, or add another model. The models, prices and answers are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["PlaygroundModel"],
    data: `const models: PlaygroundModel[] = ${ts(CHOICES)};`,
    props: {
      models: raw("models"),
      defaultPicked: status === "none" ? undefined : raw(JSON.stringify(STARTS_WITH)),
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
    { name: "models", type: "PlaygroundModel[]", description: "The ones people can ask: name, maker and logo." },
    { name: "picked / defaultPicked / onPickedChange", type: "string[] / (ids: string[]) => void", description: "The models to ask, in the order they were picked." },
    { name: "max", type: "number", default: "3", description: "How many can be asked at once." },
    { name: "defaultQuestion / examples", type: "string / ModelQuestion[]", description: "What the question starts with, and ready questions in a menu." },
    { name: "settings", type: "ModelSetting[]", description: "Menus beside the question. What is chosen comes with onRun." },
    { name: "onRun", type: "({ question, models, settings }) => void", description: "Adds the main button. Also runs with Ctrl or Cmd and Enter in the question." },
    { name: "answers", type: "Record<string, ModelAnswer>", description: "By model id: writing, done or error, the text so far, and the seconds and dollars it took." },
    { name: "onStop", type: "() => void", description: "Turns the main button into Stop while answers are being written." },
    { name: "usedId / onUse", type: "string | null / (model) => void", description: "The model your product uses now, and Use this model under each answer." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the models didn't load." },
    { name: "variant", type: '"columns" | "rows"', default: '"columns"', description: "Answers side by side, or one under another." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and room for an answer." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<ModelPlaygroundTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Choosing a model for a job, with a question from your own data.",
      "Asking again after a new model comes out, to see if it is worth changing.",
      "After a Model catalog, with the models that were picked there.",
    ],
    avoid: [
      "Deciding on one question. Try a few, then measure on a labelled dataset.",
      "Showing which answer is best for them. People read, then choose.",
      "Four or more answers at once. Nobody reads them all.",
    ],
    accessibility: [
      "Every Take out button names its model.",
      "Each answer is a region with the name of its model, marked as busy while it is written.",
      "Menus open and move with the keyboard, and Ctrl or Cmd with Enter asks.",
    ],
  },
  features: [
    { title: "Asks them the same thing", items: ["Up to three, side by side", "Answers appear as they are written", "Ready questions, length and creativity"] },
    { title: "Fits the question", items: ["Side by side for short answers", "Stacked for long ones", "Add or take out a model any time"] },
    { title: "Helps to choose", items: ["The seconds each one took", "What 1,000 answers like it cost", "Use this model, right under its answer"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "The same question, two models", hold: 1700 },
      { action: "click", target: byText(".fdmp-head button", "Add model"), label: "Add a third", hold: 900 },
      { action: "click", target: byText('.fdmp-menu [role="menuitem"]', "Plume"), label: "Plume", hold: 1200 },
      { action: "click", target: byText(".fdmp-head button", "Ask"), label: "Ask all of them", hold: 2800 },
      { action: "click", target: (root) => root.querySelector('.fdmp-answer[aria-label="Plume"] footer button'), label: "Use the best one", hold: 1500 },
    ],
  },
});
