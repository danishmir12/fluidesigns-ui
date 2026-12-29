"use client";

import { useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { dataSets, FIXED_SUPPLIERS, withMore } from "@/lib/data-samples";
import { DATA_TABLE_BASE_TOKENS, DATA_TABLE_SIZES, DATA_TABLE_VARIANTS, DataTable, dataTableTokensToStyle, resolveDataTableTokens } from "./data-table";
import type { DataSet, DataTableProps, DataTableStatus, DataTableVariant } from "./types";

/** The table with working buttons: what a page around it would do. */
function Example({ state, onNote, ...props }: { state: string; onNote: (text: string) => void } & Pick<DataTableProps, "variant" | "size" | "tokens">) {
  const [list, setList] = useState<DataSet[]>(() => (state === "empty" ? [] : dataSets()));
  const [status, setStatus] = useState<DataTableStatus>(state === "loading" || state === "error" ? state : "ready");
  const added = useRef(0);
  const patch = (id: string, change: (d: DataSet) => DataSet) => setList((l) => l.map((d) => (d.id === id ? change(d) : d)));
  return (
    <DataTable
      {...props}
      datasets={list}
      status={status}
      onDownload={(d) => onNote(`This is where ${d.name} would download.`)}
      onLoadMore={(d) => patch(d.id, withMore)}
      onAdd={() => {
        const n = ++added.current;
        setList((l) => [{ id: `set_new_${n}`, name: n === 1 ? "New dataset" : `New dataset ${n}`, format: "CSV", columns: [{ key: "a", name: "First column", type: "text" }], rows: [], count: 0, bytes: 0, addedAt: new Date().toISOString() }, ...l]);
      }}
      onRetry={(d) => patch(d.id, (x) => ({ ...x, ...FIXED_SUPPLIERS }))}
      onReload={() => setStatus("ready")}
    />
  );
}

export const dataTableDefinition = kitDefinition({
  slug: "data-table",
  name: "Data table",
  description: "Plain data, such as orders, customers and tickets. Press a dataset and its rows open right there. Drag any column or row to the size you want.",
  file: "data-table",
  component: "DataTable",
  selector: ".fddt",
  resolve: resolveDataTableTokens,
  toStyle: dataTableTokensToStyle,
  baseTokens: DATA_TABLE_BASE_TOKENS,
  sizes: DATA_TABLE_SIZES,
  variants: DATA_TABLE_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No datasets yet", description: "Before the first one is added" },
    { value: "error", label: "Didn't load", description: "The data couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Dataset height", min: 40, max: 84, unit: "px", when: (c) => c.variant === "full" },
        { type: "slider", key: "cellHeight", label: "Row height", min: 26, max: 60, unit: "px" },
        { type: "slider", key: "rowRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "gridHeight", label: "Tallest", min: 200, max: 800, step: 10, unit: "px" },
        { type: "slider", key: "detailWidth", label: "Details width", min: 200, max: 380, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "pickedColor", label: "Picked row", swatches: ["#eef1fc", "#f1f1f1", "#e9f5e7"] },
        { type: "color", key: "matchColor", label: "Search match", swatches: ["#fae08a", "#c1e7bb", "#d8cbfb"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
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
      <Example key={`${status}-${c.variant}`} state={status} variant={c.variant as DataTableVariant} size={c.size} tokens={tokens} onNote={setNote} />
      {info(<p>{note && `${note} `}{c.variant === "full" ? "Press a dataset to open its rows, then a row to read all of it. Drag the edge of a column or a row to resize it." : "Press a row to read all of it. Drag the edge of a column or a row to resize it."}</p>)}
    </>
    );
  },
  usage: (c, _tok, status) => {
    const sets = status === "empty" ? [] : dataSets(8);
    return {
      types: ["DataSet"],
      data: `/** The first rows of each. Pass more as people ask for them, with onLoadMore. */\nconst datasets: DataSet[] = ${ts(c.variant === "rows" ? sets.slice(0, 1) : sets)};`,
      props: {
        datasets: raw("datasets"),
        onLoadMore: raw("(dataset) => console.log(\"more rows\", dataset.id)"),
        onDownload: raw("(dataset) => console.log(\"download\", dataset.id)"),
        onAdd: c.variant === "full" ? raw("() => console.log(\"add\")") : undefined,
        onRetry: c.variant === "full" ? raw("(dataset) => console.log(\"try again\", dataset.id)") : undefined,
        onReload: raw("() => console.log(\"reload\")"),
      },
    };
  },
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. Search and sorting look at the rows you pass, not at the ones still on your server.",
  props: [
    { name: "datasets", type: "DataSet[]", description: "Name, format, columns, rows, how many rows there are altogether, size, and who added it when." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The dataset that is open in the list. One at a time; starts closed." },
    { name: "onLoadMore", type: "(dataset) => void", description: "Adds Show more rows while count is higher than the rows you passed." },
    { name: "onDownload", type: "(dataset) => void", description: "Adds a Download link above the rows of a dataset." },
    { name: "onAdd", type: "() => void", description: "Adds an Add dataset button." },
    { name: "onRetry", type: "(dataset) => void", description: "Adds Try again to a dataset with a problem." },
    { name: "onReload", type: "() => void", description: "Adds Try again when nothing loaded." },
    { name: "variant", type: '"full" | "rows"', default: '"full"', description: "The list, with rows that open in place, or the rows of one dataset." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row heights and details width." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<DataTableTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Files and database tables people need to look into before they use them.",
      "The rows alone on a page that is already about one dataset.",
    ],
    avoid: [
      "Video, photos and calls that are being labelled. The Dataset table shows those.",
      "Passing thousands of rows at once. Pass the first ones, and more when people ask.",
      "Column names from the database. “Hours to reply” says more than “ttfr_h”.",
    ],
    accessibility: [
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a row’s button changes its height.",
      "Both are real tables: headings say how they are sorted, and each name is a button that says whether its rows are open.",
      "Each row has a button that opens it. Escape closes it and goes back to that button.",
      "Missing values are written as Empty, not left blank.",
      "How many rows match is announced while searching.",
    ],
  },
  features: [
    { title: "Fits what you read", items: ["Drag a column wider, or a row taller to read long text", "Double-click an edge to put it back", "Empty values written out"] },
    { title: "Rows you can read", items: ["They open in the list, so you keep your place", "Press one to see all of it", "Step to the next without closing", "Nested values written as words, not code"] },
    { title: "Finds things", items: ["Search names, columns and rows", "Matches are marked", "Sort any column, empty ones last"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Every dataset in one list", hold: 1500 },
      { action: "click", target: byText(".fddt-list button", "Orders"), label: "Its rows open right there", hold: 1800 },
      { action: "click", target: nth(".fddt-grid tbody button", 2), label: "Press a row to read all of it", hold: 1900 },
      { action: "click", target: nth(".fddt-detail button", 1), label: "And on to the next", hold: 1300 },
      { action: "click", target: byText(".fddt-grid th button", "Total"), label: "Sort by any column", hold: 1700 },
    ],
  },
});
