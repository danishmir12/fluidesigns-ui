"use client";

import { useEffect, useState } from "react";
import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { RUN, RUN_STEPS } from "@/lib/agent-samples";
import { AGENT_RUN_BASE_TOKENS, AGENT_RUN_SIZES, AGENT_RUN_VARIANTS, AgentRun, agentRunTokensToStyle, resolveAgentRunTokens } from "./agent-run";
import type { AgentRunData, AgentRunStatus, AgentRunVariant, RunStep } from "./types";

/* ------------------------------ A made-up run ------------------------------ */

const PLAN: Record<string, { seconds: number; cost: number; why: string; calls: NonNullable<RunStep["calls"]> }> = {
  refund: { seconds: 6, cost: 0.006, why: "The policy allows it: the kettle arrived broken, 12 days ago.", calls: [{ tool: "Payments", asked: "Refund order 84120", got: "Paid back to the card ending in 4417", seconds: 6 }] },
  reply: { seconds: 13, cost: 0.013, why: "It said sorry, what happens with the money, and when.", calls: [{ tool: "Mailbox", asked: "Send the reply to Hannah", got: "Sent", seconds: 13 }] },
};
const planned = (s: RunStep) => PLAN[s.id] ?? { seconds: RUN_STEPS.find((r) => r.id === s.id)!.seconds!, cost: RUN_STEPS.find((r) => r.id === s.id)!.cost!, why: RUN_STEPS.find((r) => r.id === s.id)!.why!, calls: RUN_STEPS.find((r) => r.id === s.id)!.calls! };
const ended = (steps: RunStep[]) => Math.max(0, ...steps.filter((s) => s.status === "done").map((s) => (s.start ?? 0) + (s.seconds ?? 0)));

/** On to the next step that is still to do, or to the end. */
function goOn(run: AgentRunData): AgentRunData {
  const next = run.steps.find((s) => s.status === "todo");
  if (!next) return { ...run, status: "done" };
  const asks = next.ask && !next.answer;
  const now: RunStep = asks ? { ...next, status: "waiting" } : { ...next, status: "running", start: ended(run.steps), seconds: 0, cost: 0, calls: undefined };
  return { ...run, status: asks ? "waiting" : "working", steps: run.steps.map((s) => (s === next ? now : s)) };
}
/** One second of work. */
function tick(run: AgentRunData): AgentRunData {
  const now = run.steps.find((s) => s.status === "running");
  if (run.status !== "working") return run;
  if (!now) return goOn(run);
  const plan = planned(now);
  const seconds = Math.min(plan.seconds, now.seconds! + 1);
  const over = seconds === plan.seconds;
  const next: RunStep = { ...now, seconds, cost: (plan.cost * seconds) / plan.seconds, why: plan.why, ...(over ? { status: "done", calls: plan.calls } : {}) };
  const after = { ...run, steps: run.steps.map((s) => (s === now ? next : s)) };
  return over ? goOn(after) : after;
}
const put = (run: AgentRunData, id: string, change: Partial<RunStep>) => run.steps.map((s) => (s.id === id ? { ...s, ...change } : s));

const FRESH: AgentRunData = { ...RUN, status: "working", steps: RUN_STEPS.map(({ id, title, todo, ask }) => ({ id, title, todo, ask, status: "todo" })) };
const runFor = (state: string): AgentRunData => {
  const steps = RUN_STEPS.map((s) => (s.id === "refund" ? { ...s, start: undefined, seconds: undefined, cost: undefined } : s));
  const run = { ...RUN, steps };
  if (state === "failed")
    return {
      ...run,
      status: "failed",
      steps: [
        steps[0],
        {
          ...steps[1],
          status: "failed",
          seconds: 30,
          cost: 0.031,
          why: "The refund policy didn’t answer, three times in a row. It may be down.",
          calls: [1, 2, 3].map((n) => ({ tool: "Refund policy", asked: n === 1 ? "The rules for broken goods" : "The same again", got: "No answer after 10 seconds", seconds: 10, failed: true })),
        },
        { ...steps[2], status: "todo", why: undefined },
        steps[3],
      ],
    };
  if (state === "working") return { ...run, status: "working", steps: [steps[0], { ...steps[1], status: "running", seconds: 9, cost: 0.01, calls: undefined, why: undefined }, { ...steps[2], status: "todo", why: undefined }, steps[3]] };
  if (state === "done")
    return {
      ...run,
      status: "done",
      steps: [
        steps[0],
        steps[1],
        { ...steps[2], ...PLAN.refund, status: "done", start: 36, answer: "You approved it." },
        { ...steps[3], ...PLAN.reply, status: "done", start: 42 },
      ],
    };
  return run;
};

/** The run with working buttons: what the agent behind it would do. */
function Example({ state, ...props }: { state: string } & Pick<React.ComponentProps<typeof AgentRun>, "variant" | "size" | "tokens">) {
  const [run, setRun] = useState(() => runFor(state));
  const [status, setStatus] = useState<AgentRunStatus>(state === "loading" || state === "error" ? state : "ready");
  const works = run.status === "working";
  useEffect(() => {
    if (!works) return;
    // Faster than real, so nobody has to wait a minute.
    const timer = setInterval(() => setRun(tick), 260);
    return () => clearInterval(timer);
  }, [works]);
  const answer = (id: string, change: Partial<RunStep>) => setRun((r) => goOn({ ...r, steps: put(r, id, change) }));

  return (
    <AgentRun
      {...props}
      run={run}
      status={status}
      onApprove={(step, facts) => {
        const asked = step.ask!.facts[0].value;
        answer(step.id, { status: "todo", answer: facts.amount === asked ? "You approved it." : `You approved ${facts.amount}. It asked for ${asked}.` });
      }}
      onDecline={(step) => answer(step.id, { status: "skipped", answer: "You declined it." })}
      onPause={() => setRun((r) => ({ ...r, status: "paused" }))}
      onResume={() => setRun((r) => ({ ...r, status: "working" }))}
      onStop={() => setRun((r) => ({ ...r, status: "stopped" }))}
      onRetry={(step) => answer(step.id, { status: "todo", why: undefined })}
      onTakeOver={(step) => setRun((r) => ({ ...r, status: "yours", steps: put(r, step.id, { status: "yours" }) }))}
      onHandBack={(step, done) => (done ? answer(step.id, { status: "done", answer: "You did this one.", start: undefined, seconds: undefined, cost: undefined }) : answer(step.id, { status: "todo" }))}
      onAgain={() => setRun(goOn(FRESH))}
      onReload={() => setStatus("ready")}
    />
  );
}

export const agentRunDefinition = kitDefinition({
  slug: "agent-run",
  name: "Agent run",
  description: "What an agent did, how long each step took, and why. When it needs a yes, the question is the heading and the facts are one glance below.",
  file: "agent-run",
  component: "AgentRun",
  selector: ".fdar",
  resolve: resolveAgentRunTokens,
  toStyle: agentRunTokensToStyle,
  baseTokens: AGENT_RUN_BASE_TOKENS,
  sizes: AGENT_RUN_SIZES,
  variants: AGENT_RUN_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Needs an answer",
  states: [
    { value: "working", label: "Working", description: "Halfway through its steps" },
    { value: "failed", label: "Got stuck", description: "A step didn't work" },
    { value: "done", label: "Done", description: "All steps are over" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "error", label: "Didn't load", description: "The run couldn't be fetched" },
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
        { type: "slider", key: "rowHeight", label: "Row height", min: 34, max: 88, unit: "px" },
        { type: "slider", key: "blockHeight", label: "Block height", min: 6, max: 30, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "doneColor", label: "Worked", swatches: ["#a5d8b0", "#bce3f8", "#d8cbfb"] },
        { type: "color", key: "failedColor", label: "Didn't work", swatches: ["#f6a273", "#fab9d3", "#fae08a"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, info }) {
    return (
      <>
        <Example key={status} state={status} variant={c.variant as AgentRunVariant} size={c.size} tokens={tokens} />
        {info(<p>Approve it, change the amount first, or do it yourself. The run is made up and goes faster than a real one.</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["AgentRunData"],
    data: `const run: AgentRunData = ${JSON.stringify(runFor(status), null, 2)};`,
    props: {
      run: raw("run"),
      onApprove: raw("(step, facts) => console.log(\"approve\", step.id, facts)"),
      onDecline: raw("(step) => console.log(\"decline\", step.id)"),
      onPause: raw("() => console.log(\"pause\")"),
      onResume: raw("() => console.log(\"resume\")"),
      onStop: raw("() => console.log(\"stop\")"),
      onRetry: raw("(step) => console.log(\"retry\", step.id)"),
      onTakeOver: raw("(step) => console.log(\"take over\", step.id)"),
      onHandBack: raw("(step, done) => console.log(\"hand back\", step.id, done)"),
      onAgain: raw("() => console.log(\"again\")"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react"],
  reactNote: "Interactive client component. It doesn't run the agent: pass the run again whenever a step changes, and answer the calls it makes.",
  props: [
    { name: "run", type: "AgentRunData", description: "The agent, what the run is about, where it stands, and its steps." },
    { name: "openId / onOpenChange", type: "string | null / (id) => void", description: "The open step. Left out, the step that needs someone opens by itself." },
    { name: "onApprove", type: "(step, facts) => void", description: "Someone says yes. The facts come by id, with anything they changed." },
    { name: "onDecline", type: "(step: RunStep) => void", description: "Someone says no. Mark the step as skipped, and say so in `answer`." },
    { name: "onPause / onResume / onStop", type: "() => void", description: "Buttons while it works, and once it is paused." },
    { name: "onRetry", type: "(step: RunStep) => void", description: "Adds Try again to a step that failed." },
    { name: "onTakeOver / onHandBack", type: "(step) => void / (step, done) => void", description: "Adds Do it myself. The agent waits until the step is done or given back." },
    { name: "onAgain", type: "() => void", description: "Adds Run again once it is done or stopped." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the run didn't load." },
    { name: "variant", type: '"full" | "steps"', default: '"full"', description: "With a heading and the buttons, or the steps alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, row and block height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<AgentRunTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Agents that do things for real, such as paying, sending or changing a record.",
      "Questions someone can answer at once: what, how much, to whom.",
      "One short sentence on why a step was done, in plain words.",
    ],
    avoid: [
      "Asking before every step. People stop reading and press yes.",
      "Raw logs in a row. Say what was asked for and what came back.",
      "Hiding what the agent wanted once someone changes it. Keep it in the answer.",
    ],
    accessibility: [
      "It is a real table, and the step it is on is marked as the current one.",
      "A new question is read out, since the heading is a live region.",
      "Times are written beside the blocks, so nothing depends on their colour or length.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a step changes the height of its row.",
    ],
  },
  features: [
    { title: "Asks a clear question", items: ["The question is the heading", "Change the amount before you say yes", "Or do the step yourself, and hand it back"] },
    { title: "Shows its work", items: ["When each step ran, and for how long", "What it asked for and what it got", "Tries that didn't work stay visible"] },
    { title: "Always yours to stop", items: ["Pause, resume or stop", "Try a step again when it got stuck", "Your answers stay with the step"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "It needs a yes", hold: 1700 },
      { action: "click", target: byText(".fdar-head button", "Approve"), label: "Approve the refund", hold: 6400 },
      { action: "click", target: byText(".fdar-name", "Checked"), label: "See what it checked", hold: 2400 },
    ],
  },
});
