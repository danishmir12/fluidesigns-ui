"use client";

import { useEffect, useRef, useState } from "react";
import { kitDefinition, SWATCH } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { AGENT_DRAFT, AGENT_NAME, AGENT_PLAN, AGENT_TOOLS, AGENT_TRIGGERS, trialOf } from "@/lib/agent-samples";
import { AGENT_BUILDER_BASE_TOKENS, AGENT_BUILDER_SIZES, AGENT_BUILDER_VARIANTS, AgentBuilder, agentBuilderTokensToStyle, resolveAgentBuilderTokens } from "./agent-builder";
import type { AgentBuilderStatus, AgentBuilderVariant, AgentPlan, AgentTrial } from "./types";

const NOTHING: AgentPlan = { trigger: "email", steps: [] };
const planFor = (state: string) => (state === "empty" ? NOTHING : AGENT_PLAN);
/** The changes that wait to be published. */
const draftFor = (state: string): AgentPlan | undefined => (state === "ready" ? AGENT_DRAFT : state === "unfinished" ? { ...AGENT_DRAFT, steps: [...AGENT_DRAFT.steps, { id: "note", text: "Tell the team about it", tool: null }] } : undefined);
const pickedFor = (state: string) => (state === "empty" ? "trigger" : state === "unfinished" ? "note" : "refund");

/** The builder with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string) => void } & Pick<React.ComponentProps<typeof AgentBuilder>, "variant" | "size" | "tokens">) {
  const [plan, setPlan] = useState(planFor(state));
  const [trial, setTrial] = useState<Record<string, AgentTrial>>({});
  const [status, setStatus] = useState<AgentBuilderStatus>(state === "loading" || state === "error" ? state : "ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** One step after the other, as a real try would answer. */
  const run = (steps: AgentPlan["steps"], i = 0) => {
    if (i >= steps.length) return onDone("Trying it out changes nothing for real. No email was sent and no money was moved.");
    setTrial((t) => ({ ...t, [steps[i].id]: { status: "running", text: "Working" } }));
    timer.current = setTimeout(() => {
      setTrial((t) => ({ ...t, [steps[i].id]: trialOf(steps[i].id) }));
      run(steps, i + 1);
    }, 900);
  };
  const clear = () => {
    clearTimeout(timer.current);
    setTrial({});
  };

  return (
    <AgentBuilder
      {...props}
      name={AGENT_NAME}
      plan={plan}
      defaultDraft={draftFor(state)}
      tools={AGENT_TOOLS}
      triggers={AGENT_TRIGGERS}
      defaultPicked={pickedFor(state)}
      status={status}
      trial={trial}
      onDraftChange={clear}
      onTry={(p) => {
        clear();
        run(p.steps);
      }}
      onStopTrying={clear}
      onPublish={(p) => {
        setPlan(p);
        onDone("Published. The next refund email is handled this way.");
      }}
      onReload={() => setStatus("ready")}
    />
  );
}

export const agentBuilderDefinition = kitDefinition({
  slug: "agent-builder",
  name: "Agent builder",
  description: "What an agent does, as a list of plain sentences. Pick one to change it, choose where it asks someone first, and try it before it goes live.",
  file: "agent-builder",
  component: "AgentBuilder",
  selector: ".fdab",
  resolve: resolveAgentBuilderTokens,
  toStyle: agentBuilderTokensToStyle,
  baseTokens: AGENT_BUILDER_BASE_TOKENS,
  sizes: AGENT_BUILDER_SIZES,
  variants: AGENT_BUILDER_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Changed",
  states: [
    { value: "live", label: "Live", description: "Nothing left to publish" },
    { value: "unfinished", label: "Not finished", description: "A step still needs a tool" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No steps yet", description: "A new agent" },
    { value: "error", label: "Didn't load", description: "The agent couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "error" ? s : "ready"),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 14, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 34, max: 88, unit: "px" },
        { type: "slider", key: "settingsWidth", label: "Settings width", min: 34, max: 60, unit: "%" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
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
    const [note, setNote] = useState<string | null>(null);
    return (
      <>
        <Example key={status} state={status} variant={c.variant as AgentBuilderVariant} size={c.size} tokens={tokens} onDone={setNote} />
        {info(<p>{note ?? "Pick a step to change it, drag it to another place, or press Try it. The answers of a try are made up."}</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => {
    const draft = draftFor(status);
    return {
      types: ["AgentPlan", "AgentTool", "AgentTrigger"],
      data: `const tools: AgentTool[] = [\n${AGENT_TOOLS.map(({ id, name }) => `  ${JSON.stringify({ id, name })},\n`).join("")}];\n\nconst triggers: AgentTrigger[] = ${JSON.stringify(AGENT_TRIGGERS, null, 2)};\n\nconst plan: AgentPlan = ${JSON.stringify(planFor(status), null, 2)};${draft ? `\n\n/** Changed, but not live yet. */\nconst draft: AgentPlan = ${JSON.stringify(draft, null, 2)};` : ""}`,
      props: {
        name: AGENT_NAME,
        plan: raw("plan"),
        defaultDraft: draft ? raw("draft") : undefined,
        tools: raw("tools"),
        triggers: raw("triggers"),
        defaultPicked: pickedFor(status),
        onPublish: raw("(plan) => console.log(\"publish\", plan)"),
        onTry: raw("(plan) => console.log(\"try\", plan)"),
        onReload: raw("() => console.log(\"reload\")"),
      },
    };
  },
  dependencies: ["radix-ui", "lucide-react"],
  reactNote: "Interactive client component. It keeps the changes until someone publishes them. It doesn't run the agent: start it in onTry and pass what each step did as `trial`.",
  props: [
    { name: "name", type: "string", description: "What the agent is called." },
    { name: "plan", type: "AgentPlan", description: "What is live: what starts it, and its steps in order." },
    { name: "defaultDraft", type: "AgentPlan", description: "Changes from an earlier visit that aren't live yet." },
    { name: "tools / triggers", type: "AgentTool[] / AgentTrigger[]", description: "What a step can use, and what can start the agent." },
    { name: "onPublish", type: "(plan: AgentPlan) => void", description: "Gets the changed plan. Pass it back as `plan` once it is live." },
    { name: "onTry / onStopTrying", type: "(plan) => void / () => void", description: "Adds Try it, which turns into Stop while a step is running." },
    { name: "trial", type: "Record<string, AgentTrial>", description: "By step id: running, done, skipped or error, and what it did in one line." },
    { name: "onDraftChange", type: "(plan: AgentPlan) => void", description: "Called on every change. Save the draft here, and clear an old trial." },
    { name: "defaultPicked", type: "string", default: '"trigger"', description: "The step whose settings show first." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the agent didn't load." },
    { name: "variant", type: '"full" | "steps"', default: '"full"', description: "With the settings of the picked step, or the steps alone to read." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<AgentBuilderTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Letting the people who know the work set up the agent that does it.",
      "Steps that follow each other. Say when one is skipped with Only if.",
      "Ask someone first on anything that can't be taken back, such as money or an email.",
    ],
    avoid: [
      "Long prompts in one step. Two short steps are easier to try and to fix.",
      "Publishing by itself. Changes wait until someone presses Publish.",
      "Plans that branch many ways. This is a list, not a canvas.",
    ],
    accessibility: [
      "Each step is a button that says whether it is picked.",
      "The handle of a step moves it with the up and down arrows, no dragging needed.",
      "What still has to be filled in is written under the step, not only shown in red.",
    ],
  },
  features: [
    { title: "Reads like a to-do list", items: ["What starts it, then what it does", "Each step in your own words", "Drag to reorder, or add one in between"] },
    { title: "Keeps you in charge", items: ["Choose where it asks someone first", "Skip a step unless something is so", "Undo everything that isn't live yet"] },
    { title: "Try it, then publish", items: ["What each step would do, right under it", "Says what is still missing", "Says how many changes aren't live"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "It asks before it pays", hold: 1700 },
      { action: "click", target: byText(".fdab-head button", "Try it"), label: "Try it out", hold: 4600 },
      { action: "click", target: byText(".fdab-head button", "Publish"), label: "Make it live", hold: 1900 },
    ],
  },
});
