"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { DATASETS, DATASET_ACTIONS, DATASET_PEOPLE } from "@/lib/dataset-samples";
import {
  DATASET_TABLE_BASE_TOKENS,
  DATASET_TABLE_SIZES,
  DATASET_TABLE_VARIANTS,
  DatasetTable,
  datasetTasks,
  datasetTableTokensToStyle,
  resolveDatasetTableTokens,
} from "./dataset-table";
import type { Dataset, DatasetTableStatus, DatasetTableVariant } from "./types";

/** Exported examples point at the hosted sample, so they run anywhere. */
const HOST = "https://fluidesigns-ui.vercel.app";
const OPENS_ON = "ds_home_kitchens";
const datasetsFor = (state: string) => (state === "empty" ? [] : DATASETS);
const hosted = (list: Dataset[]): Dataset[] =>
  list.map((d) => (d.preview?.type === "picture" && d.preview.src.startsWith("/") ? { ...d, preview: { ...d.preview, src: HOST + d.preview.src } } : d));

/** The table with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof DatasetTable>, "variant" | "size" | "tokens" | "actions">) {
  const [list, setList] = useState(() => datasetsFor(state));
  const [status, setStatus] = useState<DatasetTableStatus>(state === "loading" || state === "error" ? state : "ready");
  const made = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const retry = (d: Dataset) => {
    clearInterval(timer.current);
    let done = 0;
    const patch = (p: Partial<Dataset>) => setList((l) => l.map((x) => (x.id === d.id ? { ...x, ...p } : x)));
    patch({ problem: undefined, importing: 0 });
    timer.current = setInterval(() => {
      done += 0.04;
      if (done >= 1) clearInterval(timer.current);
      patch({ importing: done >= 1 ? undefined : done });
    }, 120);
  };

  return (
    <DatasetTable
      {...props}
      datasets={list}
      status={status}
      defaultOpenId={OPENS_ON}
      people={DATASET_PEOPLE}
      onAssign={(task, personId, d) => {
        const tasks = datasetTasks(d).map((t) => (t.id === task.id ? { ...t, assigneeId: personId ?? undefined } : t));
        setList((l) => l.map((x) => (x.id === d.id ? { ...x, tasks } : x)));
      }}
      onStart={(task, d) => onDone(`“${task.action}” is where you would open the ${d.unit?.[1] ?? "items"} in ${d.name}.`)}
      onDownload={(d) => onDone(`This is where the labels of ${d.name} would download.`)}
      onOpenDataset={(d) => onDone(`This is where ${d.name} would open.`)}
      onCreate={() => {
        const n = ++made.current;
        setList((l) => [{ id: `ds_new_${n}`, name: n === 1 ? "Untitled dataset" : `Untitled dataset ${n}`, kind: "Tables", count: 0, labelled: 0, updatedAt: new Date().toISOString() }, ...l]);
      }}
      onRetry={retry}
      onReload={() => setStatus("ready")}
      onAction={(id, d) => {
        const before = list;
        if (id === "delete") {
          setList((l) => l.filter((x) => x.id !== d.id));
          onDone(`${d.name} was deleted.`, () => setList(before));
        }
        if (id === "duplicate") {
          const n = ++made.current;
          setList((l) => [{ ...d, id: `${d.id}_copy_${n}`, name: `${d.name} copy`, updatedAt: new Date().toISOString() }, ...l]);
          onDone(`${d.name} was duplicated.`, () => setList(before));
        }
      }}
    />
  );
}

export const datasetTableDefinition = kitDefinition({
  slug: "dataset-table",
  name: "Dataset table",
  description: "Every dataset a team has, how far the labelling is and what is left to do. Open one to assign the work to someone, start on it, or download the labels.",
  file: "dataset-table",
  component: "DatasetTable",
  selector: ".fdds",
  resolve: resolveDatasetTableTokens,
  toStyle: datasetTableTokensToStyle,
  baseTokens: DATASET_TABLE_BASE_TOKENS,
  sizes: DATASET_TABLE_SIZES,
  variants: DATASET_TABLE_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No datasets yet", description: "Before the first one is brought in" },
    { value: "error", label: "Didn't load", description: "The list itself couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: { showActions: true },
  contentControls: [{ type: "toggle", key: "showActions", label: "Row menu" }],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 40, max: 88, unit: "px" },
        { type: "slider", key: "rowRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "thumbWidth", label: "Picture width", min: 32, max: 80, unit: "px", when: (c) => c.variant === "full" },
        { type: "slider", key: "barHeight", label: "Label bars", min: 8, max: 36, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "labelledColor", label: "Labelled", swatches: ["#a5d8b0", "#b9ccf4", "#17181c"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    const [note, setNote] = useState<{ text: string; undo?: () => void } | null>(null);
    return (
      <>
        <Example
          key={status}
          state={status}
          variant={c.variant as DatasetTableVariant}
          size={c.size}
          tokens={tokens}
          actions={c.showActions ? DATASET_ACTIONS : undefined}
          onDone={(text, undo) => setNote({ text, undo })}
        />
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
            <p>
              Press a row to see what is left to do. Drag the edge of a column or a row to resize it. Photos: Unsplash. Warehouse footage: Intel IoT DevKit sample videos,{" "}
              <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>
              , trimmed.
            </p>
          ),
        )}
      </>
    );
  },
  usage: (c, _tok, status) => ({
    types: ["Dataset"],
    data: `const datasets: Dataset[] = ${ts(hosted(datasetsFor(status)))};`,
    props: {
      datasets: raw("datasets"),
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      actions: c.showActions ? raw(JSON.stringify(DATASET_ACTIONS)) : undefined,
      onAction: c.showActions ? raw("(action, dataset) => console.log(action, dataset.id)") : undefined,
      people: raw(JSON.stringify(DATASET_PEOPLE)),
      onAssign: raw("(task, personId, dataset) => console.log(task.id, personId, dataset.id)"),
      onStart: raw("(task, dataset) => console.log(task.id, dataset.id)"),
      onDownload: raw("(dataset) => console.log(\"download\", dataset.id)"),
      onOpenDataset: raw("(dataset) => console.log(\"open\", dataset.id)"),
      onCreate: raw("() => console.log(\"new dataset\")"),
      onRetry: raw("(dataset) => console.log(\"try again\", dataset.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. Search and sorting run in the browser on the datasets you pass.",
  installNotes: ["The sample photos are from Unsplash, and the warehouse frames from Intel IoT DevKit sample videos, CC BY 4.0, trimmed. Swap in your own."],
  props: [
    { name: "datasets", type: "Dataset[]", description: "Name, kind, how many items, how many have a label, when it changed and by whom, a small picture, what is left to do and how often each label was used." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "defaultSort", type: "{ key, direction }", default: "newest first", description: "Which column it starts sorted by." },
    { name: "people / onAssign", type: "DatasetPerson[] / (task, personId | null, dataset) => void", description: "Lets you give a task to someone, or to nobody. You keep who has it, as assigneeId on the task." },
    { name: "onStart", type: "(task, dataset) => void", description: "Adds a button to each task, named by its action." },
    { name: "onDownload", type: "(dataset) => void", description: "Adds Download labels to a dataset that has some." },
    { name: "onOpenDataset", type: "(dataset) => void", description: "Adds an Open dataset button to the open row." },
    { name: "onCreate", type: "() => void", description: "Adds a New dataset button." },
    { name: "onRetry", type: "(dataset) => void", description: "Adds Try again to a dataset that couldn't be copied in." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the list didn't load." },
    { name: "actions / onAction", type: "DatasetAction[] / (actionId, dataset) => void", description: "The menu at the end of each row. Without actions there is no menu." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading, search and pictures, or the rows alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row height and picture." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<DatasetTableTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page where a team decides what to label next, and who does it.",
      "Tasks that end: a count that goes down to nothing, and a button that takes you there.",
      "A small picture that is typical of the dataset, so it can be told apart before you read the name.",
    ],
    avoid: [
      "Hundreds of datasets at once. Every row is on the page, so load a part of them.",
      "Showing people's faces or real messages in the picture to anyone who may not open the dataset.",
      "Deleting without a way back. The menu calls you straight away, so ask first or offer Undo.",
    ],
    accessibility: [
      "It is a real table: headings say how they are sorted, and each name is a button that says whether its row is open.",
      "Progress and label counts are written as numbers with their blocks, and problems are written out, so colour is never the only cue.",
      "How many datasets were found is announced while searching.",
      "The row menu and the list of people open and move with the keyboard.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a name changes the height of its row.",
    ],
  },
  features: [
    { title: "Says what is left to do", items: ["How many items need a label or a decision", "Ready to use, once nothing is left", "What went wrong if it couldn't be copied in, with Try again"] },
    { title: "Lets you act on it", items: ["Assign a task to someone in place", "Start it from the same line", "Drag columns and rows to the size you want, double-click to put them back", "Download the labels"] },
    { title: "Shows if the labels are any good", items: ["How often each label was used", "Points out a label with too few examples", "Search, and sorting on every column"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "What is left to do, dataset by dataset", hold: 1500 },
      { action: "click", target: byText(".fdds-row button", "Support calls"), label: "Open one to see the work and who has it", hold: 1900 },
      { action: "click", target: byText(".fdds-row button", "Warehouse floor"), label: "Nothing left: download the labels", hold: 1900 },
      { action: "click", target: nth(".fdds thead button", 3), label: "Most left to do first", hold: 1500 },
    ],
  },
});
