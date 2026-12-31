"use client";

import { useState } from "react";
import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { USAGE_DAYS, USAGE_GROUPS, USAGE_LIMIT, USAGE_START } from "@/lib/usage-samples";
import { USAGE_COST_BASE_TOKENS, USAGE_COST_SIZES, USAGE_COST_VARIANTS, UsageCost, resolveUsageCostTokens, usageCostTokensToStyle } from "./usage-cost";
import type { UsageCostStatus, UsageCostVariant, UsageGroup, UsageLimit, UsageRange } from "./types";

type Note = { text: string; undo?: () => void };
const OPENS_ON = "harbour-large";
const OVER: UsageLimit = { dollars: 900, stops: false };

const limitFor = (state: string) => (state === "over" ? OVER : state === "none" ? null : USAGE_LIMIT);
const groupsFor = (state: string): UsageGroup[] => (state === "empty" ? USAGE_GROUPS.map((g) => ({ ...g, entries: [] })) : USAGE_GROUPS);
const daysOf = ({ from, to }: UsageRange) => (from === to ? `${Number(from.slice(8))} December` : `${Number(from.slice(8))} to ${Number(to.slice(8))} December`);

/** The component with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof UsageCost>, "variant" | "size" | "tokens">) {
  const [limit, setLimit] = useState(() => limitFor(state));
  const [status, setStatus] = useState<UsageCostStatus>(state === "loading" || state === "error" ? state : "ready");
  return (
    <UsageCost
      {...props}
      groups={groupsFor(state)}
      start={USAGE_START}
      days={USAGE_DAYS}
      period="December"
      limit={limit}
      status={status}
      defaultOpenId={OPENS_ON}
      onLimitChange={(next) => {
        const before = limit;
        setLimit(next);
        onDone(`The limit is $${String(next.dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ",")} from now on.`, () => setLimit(before));
      }}
      onDownload={(range) => onDone(`This is where the costs of ${daysOf(range)} would download.`)}
      onReload={() => setStatus("ready")}
    />
  );
}

/** Sample data without a line for every number. */
const compact = (groups: UsageGroup[]) =>
  `[\n${groups.map((g) => `  {\n    id: ${JSON.stringify(g.id)},\n    label: ${JSON.stringify(g.label)},\n    partsLabel: ${JSON.stringify(g.partsLabel)},\n    entries: [\n${g.entries.map((e) => `      ${JSON.stringify(e)},\n`).join("")}    ],\n  },`).join("\n")}\n]`;

export const usageCostDefinition = kitDefinition({
  slug: "usage-cost",
  name: "Usage and cost",
  description: "What a month of requests costs, day by day, and what the money went to. Drag over some days to see only those, and set a limit that says when it will be reached.",
  file: "usage-cost",
  component: "UsageCost",
  selector: ".fduc",
  resolve: resolveUsageCostTokens,
  toStyle: usageCostTokensToStyle,
  baseTokens: USAGE_COST_BASE_TOKENS,
  sizes: USAGE_COST_SIZES,
  variants: USAGE_COST_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "over", label: "Over the limit", description: "It was reached earlier in the month" },
    { value: "none", label: "No limit", description: "Nothing set yet" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "Nothing spent yet", description: "Before the first request" },
    { value: "error", label: "Didn't load", description: "The costs couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "error" ? s : "ready"),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "chartHeight", label: "Height of the days", min: 60, max: 280, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 40, max: 88, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "barColor", label: "A day", swatches: ["#bce3f8", "#c1e7bb", "#d8cbfb"] },
        { type: "color", key: "restColor", label: "Still to come", swatches: ["#ececef", "#f1efe9"] },
        { type: "color", key: "attentionColor", label: "To look at", swatches: ["#a94a14", "#8a5a00"] },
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
        <Example key={status} state={status} variant={c.variant as UsageCostVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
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
            <p>Drag over some days, open a row to see its part of every day, or press Model to divide the costs by team. The figures are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["UsageGroup"],
    data: `const groups: UsageGroup[] = ${compact(groupsFor(status))};`,
    props: {
      groups: raw("groups"),
      start: USAGE_START,
      days: USAGE_DAYS,
      period: "December",
      limit: limitFor(status) ? raw(JSON.stringify(limitFor(status))) : undefined,
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      onLimitChange: raw("(limit) => console.log(\"limit\", limit.dollars, limit.stops)"),
      onDownload: raw("(range) => console.log(\"download\", range.from, range.to)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. Adding up, sorting and picking days happen in the browser on the numbers you pass.",
  props: [
    { name: "groups", type: "UsageGroup[]", description: "The same costs, divided by model, by team or in any other way. Each entry has dollars and requests for every day, and the parts it is made of." },
    { name: "start / days / period", type: "string / number / string", description: "The first day, how many there are, and what to call them, such as December." },
    { name: "limit", type: "UsageLimit | null", default: "null", description: "The most it may cost, and whether requests stop when it is reached." },
    { name: "onLimitChange", type: "(limit: UsageLimit) => void", description: "Adds a button to set or change the limit. Called after Save limit." },
    { name: "groupId / defaultGroupId / onGroupChange", type: "string / (id: string) => void", description: "Which way the costs are divided. Starts with the first." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "onRangeChange", type: "(range: UsageRange | null) => void", description: "The picked days, or null for all of them." },
    { name: "onDownload", type: "(range: UsageRange) => void", description: "Adds a Download costs link. Gets the days that are shown." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the costs didn't load." },
    { name: "variant", type: '"full" | "days"', default: '"full"', description: "With the list of what the money went to, or the days alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row height and the height of the days." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<UsageCostTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page a team opens to see what AI costs them and where to save.",
      "Finding out what happened on a day that cost more than the others.",
      "Setting a limit before a big job starts.",
    ],
    avoid: [
      "Dividing by more than about twelve things. Put the smallest together as Other.",
      "Stopping requests at the limit without telling the people whose product stops.",
      "Showing the expected amount as if it were a bill. It is the last seven days, carried on.",
    ],
    accessibility: [
      "The days are a slider: arrow keys go from day to day and read out what each one cost, Shift picks more than one, and Escape shows all of them.",
      "Everything in the bars is also written in the table.",
      "What a new limit does is read out as you type.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a name changes the height of its row.",
    ],
  },
  features: [
    { title: "Says where it is going", items: ["Spent so far, and by the end of the month", "The day the limit is reached", "Grey bars for the days to come"] },
    { title: "Follows the days you pick", items: ["Press a day or drag over a week", "The list adds up only those", "Download just that part"] },
    { title: "Shows what costs the most", items: ["By model, team or job", "An open row fills its part of every day", "What it was used for, underneath"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "December so far, a bar a day", hold: 1700 },
      { action: "click", target: byText(".fduc-row button", "Fern 2"), label: "Its part of every day", hold: 2000 },
      { action: "click", target: byText(".fduc-head button", "Change limit"), label: "Set another limit", hold: 1400 },
      { action: "type", target: ".fduc-amount input", text: "1,200", label: "It says when that is reached", hold: 2000 },
      { action: "click", target: byText(".fduc-head button", "Save limit"), label: "Save it", hold: 1700 },
    ],
  },
});
