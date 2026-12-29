"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { DATASETS, DATASET_ACTIONS } from "@/lib/dataset-samples";
import {
  DATASET_TABLE_BASE_TOKENS,
  DATASET_TABLE_SIZES,
  DATASET_TABLE_VARIANTS,
  DatasetTable,
  datasetTableTokensToStyle,
  resolveDatasetTableTokens,
} from "./dataset-table";
import type { Dataset, DatasetTableStatus, DatasetTableVariant } from "./types";

/** Exported examples point at the hosted sample, so they run anywhere. */
const HOST = "https://fluidesigns-ui.vercel.app";
const OPENS_ON = "ds_home_kitchens";
const datasetsFor = (state: string) => (state === "empty" ? [] : DATASETS);
const hosted = (list: Dataset[]): Dataset[] =>
  list.map((d) => (d.sample?.type === "pictures" ? { ...d, sample: { ...d.sample, items: d.sample.items.map((p) => ({ ...p, src: p.src.startsWith("/") ? HOST + p.src : p.src })) } } : d));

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
  description: "Every dataset a team has, how much is in it and how far the labelling is. Each row shows a bit of the data itself, and opens to show more.",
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
        { type: "slider", key: "rowHeight", label: "Row height", min: 44, max: 88, unit: "px" },
        { type: "slider", key: "rowRadius", label: "Row radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "thumbWidth", label: "Picture width", min: 40, max: 96, unit: "px", when: (c) => c.variant === "full" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "labelledColor", label: "Labelled", swatches: ["#7fc993", "#7db4ec", "#17181c"] },
        { type: "color", key: "soundColor", label: "Calls", swatches: ["#d3ebf9", "#e4dbfb", "#fbe9b0"] },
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
              Press a row to look inside. Photos: Unsplash. Warehouse footage: Intel IoT DevKit sample videos,{" "}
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
      onOpenDataset: raw("(dataset) => console.log(\"open\", dataset.id)"),
      onCreate: raw("() => console.log(\"new dataset\")"),
      onRetry: raw("(dataset) => console.log(\"try again\", dataset.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. Search, filters and sorting run in the browser on the datasets you pass.",
  installNotes: ["The sample photos are from Unsplash, and the warehouse frames from Intel IoT DevKit sample videos, CC BY 4.0, trimmed. Swap in your own."],
  props: [
    { name: "datasets", type: "Dataset[]", description: "Name, kind, how many items, how many have a label, when it changed and by whom, and a sample of pictures, sound or rows." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "defaultSort", type: "{ key, direction }", default: "newest first", description: "Which column it starts sorted by." },
    { name: "onOpenDataset", type: "(dataset) => void", description: "Adds an Open dataset button to the open row." },
    { name: "onCreate", type: "() => void", description: "Adds a New dataset button." },
    { name: "onRetry", type: "(dataset) => void", description: "Adds Try again to a dataset that couldn't be copied in." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the list didn't load." },
    { name: "actions / onAction", type: "DatasetAction[] / (actionId, dataset) => void", description: "The menu at the end of each row. Without actions there is no menu." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With search, filters and pictures, or the rows alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row height and picture." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<DatasetTableTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page where a team finds a dataset and sees what still needs labelling.",
      "Datasets of different kinds side by side: the small picture tells them apart before the name does.",
      "Samples that are typical of the dataset, not the best-looking ones.",
    ],
    avoid: [
      "Hundreds of datasets at once. Every row is on the page, so load a part of them.",
      "Showing people's faces or real messages in a sample to anyone who may not open the dataset.",
      "Deleting without a way back. The menu calls you straight away, so ask first or offer Undo.",
    ],
    accessibility: [
      "It is a real table: headings say how they are sorted, and each name is a button that says whether its row is open.",
      "Progress is written as a number beside the bar, and problems are written out, so colour is never the only cue.",
      "How many datasets were found is announced while searching.",
      "The row menu opens and moves with the keyboard.",
    ],
  },
  features: [
    { title: "Shows the data itself", items: ["A frame, a waveform or the first words in every row", "Opens to a few real items with their labels", "Video, photos, calls, text and tables"] },
    { title: "Says what needs doing", items: ["How much is labelled, and how many are left", "Copying in, and what went wrong if it stopped", "Try again right where the problem is"] },
    { title: "Quick to look through", items: ["Search that also counts each kind", "Sort by any column", "Columns stay put while you search"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Every row shows a bit of its data", hold: 1500 },
      { action: "click", target: byText(".fdds-row button", "Support calls"), label: "Open one to look inside", hold: 1900 },
      { action: "click", target: byText(".fdds-row button", "Refund emails"), label: "Words for text", hold: 1700 },
      { action: "click", target: nth(".fdds thead button", 2), label: "Most labelled first", hold: 1500 },
      { action: "click", target: byText(".fdds-kinds button", "Video"), label: "Only the videos", hold: 1600 },
    ],
  },
});
