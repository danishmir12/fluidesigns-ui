"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { DEPLOYMENTS, DEPLOY_NOW } from "@/lib/deployment-samples";
import {
  DEPLOYMENT_CONSOLE_BASE_TOKENS,
  DEPLOYMENT_CONSOLE_SIZES,
  DEPLOYMENT_CONSOLE_VARIANTS,
  DeploymentConsole,
  deploymentConsoleTokensToStyle,
  resolveDeploymentConsoleTokens,
} from "./deployment-console";
import type { Deployment, DeploymentConsoleStatus, DeploymentConsoleVariant, DeploymentVersion } from "./types";

type Note = { text: string; undo?: () => void };
const OPENS_ON = "dep_call_notes";

/** What each version does once it gets traffic. */
const KNOWN: Record<string, Pick<DeploymentVersion, "errors" | "seconds">> = {
  ...Object.fromEntries(DEPLOYMENTS.flatMap((d) => d.versions.filter((v) => v.errors !== undefined).map((v) => [v.id, { errors: v.errors, seconds: v.seconds }]))),
  cn22: { errors: 0.6, seconds: 1.4 },
  es30: { errors: 0.2, seconds: 0.31 },
  fw17: { errors: 0.7, seconds: 0.11 },
  hs49: { errors: 0.1, seconds: 0.08 },
};
/** The same deployment after its traffic moved: this hour, the note and the log follow. */
function moveTraffic(d: Deployment, shares: Record<string, number>): Deployment {
  const versions = d.versions.map((v) => ({ ...v, share: shares[v.id] ?? 0, ...((shares[v.id] ?? 0) > 0 ? KNOWN[v.id] : { errors: undefined, seconds: undefined }) }));
  const live = versions.filter((v) => v.share > 0);
  const now = Math.round(live.reduce((n, v) => n + v.share * (v.errors ?? 0), 0)) / 100;
  const at = new Date(Date.parse(d.log?.[0]?.at ?? DEPLOY_NOW) + 5000).toISOString();
  return {
    ...d,
    versions,
    note: d.id === OPENS_ON && !shares.cn24 ? "Writes notes from support calls." : d.id === OPENS_ON ? DEPLOYMENTS[0].note : d.note,
    hours: [...d.hours.slice(0, -1), now],
    log: [{ at, text: live.length === 1 ? "Takes all traffic" : `Traffic is split, ${live.map((v) => `${v.name} ${v.share}%`).join(", ")}`, version: live[0].name }, ...(d.log ?? [])].slice(0, 4),
  };
}
const listFor = (state: string) => (state === "empty" ? [] : state === "well" ? DEPLOYMENTS.filter((d) => !d.problem).map((d) => (d.id === OPENS_ON ? { ...moveTraffic(d, { cn23: 100 }), hours: d.hours.map((h, i) => (i > 19 ? d.hours[i - 8] : h)) } : d)) : DEPLOYMENTS);

/** The console with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof DeploymentConsole>, "variant" | "size" | "tokens">) {
  const [list, setList] = useState(() => listFor(state));
  const [status, setStatus] = useState<DeploymentConsoleStatus>(state === "loading" || state === "error" ? state : "ready");
  const made = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearInterval);
  }, []);

  const patch = (id: string, p: Partial<Deployment>) => setList((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const start = (id: string) => {
    let done = 0;
    const timer = setInterval(() => {
      done += 0.04;
      if (done < 1) return patch(id, { starting: done });
      clearInterval(timer);
      timers.current.delete(timer);
      setList((l) =>
        l.map((x) => (x.id === id ? { ...x, starting: undefined, note: x.note ?? "Just started.", where: x.where ?? "Frankfurt, 1 copy", hours: [...x.hours.slice(0, -1), 0.1], versions: x.versions.map((v, i) => (i ? v : { ...v, share: 100, errors: 0.1, seconds: 0.4 })) } : x)),
      );
    }, 120);
    timers.current.add(timer);
  };

  return (
    <DeploymentConsole
      {...props}
      deployments={list}
      now={DEPLOY_NOW}
      status={status}
      defaultOpenId={OPENS_ON}
      onTraffic={(d, shares) => {
        setList((l) => l.map((x) => (x.id === d.id ? moveTraffic(x, shares) : x)));
        const on = d.versions.filter((v) => shares[v.id] > 0);
        onDone(on.length === 1 ? `${on[0].name} takes all traffic of ${d.name}.` : `The traffic of ${d.name} is split.`, () => setList((l) => l.map((x) => (x.id === d.id ? d : x))));
      }}
      onCreate={() => {
        const n = ++made.current;
        const id = `dep_new_${n}`;
        setList((l) => [{ id, name: n === 1 ? "Untitled model" : `Untitled model ${n}`, versions: [{ id: `${id}_v1`, name: "v1.0", share: 0 }], hours: Array.from({ length: 24 }, () => null), starting: 0, deployedBy: { name: "You" }, deployedAt: DEPLOY_NOW }, ...l]);
        start(id);
      }}
      onRetry={(d) => {
        patch(d.id, { problem: undefined, starting: 0 });
        start(d.id);
      }}
      onOpenModel={(d) => onDone(`This is where ${d.name} would open.`)}
      onOpenLog={(d) => onDone(`This is where the whole log of ${d.name} would open.`)}
      onReload={() => setStatus("ready")}
    />
  );
}

export const deploymentConsoleDefinition = kitDefinition({
  slug: "deployment-console",
  name: "Deployment console",
  description: "Every model that is running, how the last day went and which version gets the traffic. Open one to move traffic between versions or go back to the one before.",
  file: "deployment-console",
  component: "DeploymentConsole",
  selector: ".fddc",
  resolve: resolveDeploymentConsoleTokens,
  toStyle: deploymentConsoleTokensToStyle,
  baseTokens: DEPLOYMENT_CONSOLE_BASE_TOKENS,
  sizes: DEPLOYMENT_CONSOLE_SIZES,
  variants: DEPLOYMENT_CONSOLE_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "well", label: "All running well", description: "No errors and nothing that couldn't start" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "Nothing deployed yet", description: "Before the first model" },
    { value: "error", label: "Didn't load", description: "The list itself couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" || s === "well" ? "ready" : s),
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
        { type: "slider", key: "barHeight", label: "Traffic bar", min: 20, max: 60, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "goodColor", label: "Went well", swatches: ["#a5d8b0", "#b9ccf4", "#c9cbd1"] },
        { type: "color", key: "badColor", label: "Errors", swatches: ["#f6a273", "#f4a8a0", "#fae08a"] },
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
        <Example key={status} state={status} variant={c.variant as DeploymentConsoleVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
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
            <p>Drag the handle on the traffic bar to split it, or send all of it to one version. The models and figures are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["Deployment"],
    data: `const deployments: Deployment[] = ${ts(listFor(status))};`,
    props: {
      deployments: raw("deployments"),
      now: DEPLOY_NOW,
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      onTraffic: raw("(deployment, shares) => console.log(deployment.id, shares)"),
      onCreate: raw("() => console.log(\"new deployment\")"),
      onRetry: raw("(deployment) => console.log(\"try again\", deployment.id)"),
      onOpenModel: raw("(deployment) => console.log(\"open\", deployment.id)"),
      onOpenLog: raw("(deployment) => console.log(\"log\", deployment.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. Search and sorting run in the browser on the deployments you pass.",
  installNotes: ["The sample faces are from Unsplash. Swap in your own."],
  props: [
    { name: "deployments", type: "Deployment[]", description: "Name, where it runs, its versions with their share of the traffic, errors hour by hour, the last lines of its log, and who deployed it." },
    { name: "errorLimit", type: "number", default: "1", description: "More percent of failed answers than this is too many: the hour turns orange and the figure red." },
    { name: "now", type: "string", description: "What time it is, as an ISO date. Writes Today and Yesterday." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "onTraffic", type: "(deployment, shares) => void", description: "Lets people move traffic. Shares are percent by version id and add up to 100. A dragged split is only sent after Apply." },
    { name: "onCreate", type: "() => void", description: "Adds a New deployment button." },
    { name: "onRetry", type: "(deployment) => void", description: "Adds Try again to one that couldn't start." },
    { name: "onOpenModel / onOpenLog", type: "(deployment) => void", description: "Adds links to the model and to its whole log." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the list didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading, search and the main button, or the rows alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<DeploymentConsoleTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page a team opens when answers get slow or wrong, and after every new version.",
      "Trying a new version on a little of the traffic before it gets all of it.",
      "One plain sentence on what is wrong, such as: runs out of memory on calls over an hour.",
    ],
    avoid: [
      "Three or more live versions at once if people should drag the split. The handle works between two.",
      "Showing what customers wrote in the log to anyone who may not read it.",
      "Moving traffic without a way back. Send all traffic calls you straight away, so offer Undo.",
    ],
    accessibility: [
      "The handle is a slider: arrow keys move it five percent, and it says both shares.",
      "The day in blocks is read out as a number of hours with too many errors, and errors are written in the next column.",
      "It is a real table: headings say how they are sorted, and each name is a button that says whether its row is open.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a name changes the height of its row.",
    ],
  },
  features: [
    { title: "Says what is running", items: ["The versions that get traffic", "The last 24 hours, a block an hour", "Errors and speed as people get them"] },
    { title: "Moves traffic safely", items: ["Drag to split between two versions", "Nothing changes until you apply it", "All of it to any version in one press"] },
    { title: "Says what went wrong", items: ["The version that fails, in red", "The last lines of the log", "Why a model couldn't start, with Try again"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "The new version fails on long calls", hold: 1900 },
      { action: "click", target: (root) => root.querySelector('.fddc-versions button[aria-label="Send all traffic to v2.3"]'), label: "Send everything back to the one before", hold: 2000 },
      { action: "click", target: byText(".fddc-row button", "Shelf count"), label: "This one couldn't start, and why", hold: 1700 },
      { action: "click", target: byText(".fddc-about button", "Try again"), label: "Try again", hold: 2200 },
    ],
  },
});
