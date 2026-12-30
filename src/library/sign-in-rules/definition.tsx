"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { SIGN_IN_RULES } from "@/lib/access-samples";
import { SIGN_IN_RULES_BASE_TOKENS, SIGN_IN_RULES_SIZES, SIGN_IN_RULES_VARIANTS, SignInRules, resolveSignInRulesTokens, signInRulesTokensToStyle } from "./sign-in-rules";
import type { RuleValue, SignInRule, SignInRulesStatus, SignInRulesVariant } from "./types";

const OPENS_ON = "two-step";
/** The page opens on a change that isn't saved, so it is clear what saving does. */
const DRAFT: Record<string, RuleValue> = { "sign-out": "After a week" };
const rulesFor = (state: string): SignInRule[] => (state === "empty" ? [] : state === "all" ? SIGN_IN_RULES.map((r) => ({ ...r, missing: undefined })) : SIGN_IN_RULES);

/** The rules with working buttons: what a page around them would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string) => void } & Pick<React.ComponentProps<typeof SignInRules>, "variant" | "size" | "tokens">) {
  const [rules, setRules] = useState(() => rulesFor(state));
  const [status, setStatus] = useState<SignInRulesStatus>(state === "loading" || state === "error" ? state : "ready");
  return (
    <SignInRules
      {...props}
      rules={rules}
      status={status}
      defaultDraft={state === "ready" ? DRAFT : undefined}
      defaultOpenId={OPENS_ON}
      onSave={(changes) => {
        setRules((l) => l.map((r) => (r.id in changes ? { ...r, value: changes[r.id] } : r)));
        onDone("Saved. This is where your server would apply the new rules.");
      }}
      onFix={(rule, who) => {
        const key = who.kind === "key";
        setRules((l) =>
          l.map((r) => {
            if (r.id === rule.id && key) return { ...r, missing: r.missing?.filter((m) => m.id !== who.id) };
            return { ...r, missing: r.missing?.map((m) => (m.id === who.id ? { ...m, done: "Reminded" } : m)) };
          }),
        );
        onDone(key ? `${who.name} has a new key. This is where you would copy it.` : `This is where ${who.name} would get an email.`);
      }}
      onReload={() => setStatus("ready")}
    />
  );
}

export const signInRulesDefinition = kitDefinition({
  slug: "sign-in-rules",
  name: "Sign-in rules",
  description: "How people have to sign in, and who doesn't yet. A change says what it does before it is saved.",
  file: "sign-in-rules",
  component: "SignInRules",
  selector: ".fdsr",
  resolve: resolveSignInRulesTokens,
  toStyle: signInRulesTokensToStyle,
  baseTokens: SIGN_IN_RULES_BASE_TOKENS,
  sizes: SIGN_IN_RULES_SIZES,
  variants: SIGN_IN_RULES_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "all", label: "Everyone follows", description: "Nobody left to remind" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No rules yet", description: "Before any rule is made" },
    { value: "error", label: "Didn't load", description: "The rules couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" || s === "all" ? "ready" : s),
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
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "problemColor", label: "Problem", swatches: ["#c8321f", "#be185d", "#7a3b00"] },
        { type: "color", key: "attentionColor", label: "What a change does", swatches: ["#a94a14", "#7a3b00", "#1d4ed8"] },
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
        <Example key={status} state={status} variant={c.variant as SignInRulesVariant} size={c.size} tokens={tokens} onDone={setNote} />
        {info(<p>{note ?? "Change a rule to see what it does before you save it. Press one that not everyone follows to see who. The people are made up."}</p>)}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["SignInRule"],
    data: `const rules: SignInRule[] = ${ts(rulesFor(status))};`,
    props: {
      rules: raw("rules"),
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      onSave: raw("(changes) => console.log(changes)"),
      onFix: raw("(rule, who) => console.log(rule.id, who.id)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. It keeps changes until they are saved; applying them stays on your server.",
  installNotes: ["The people and rules are made up. Pass in your own."],
  props: [
    { name: "rules", type: "SignInRule[]", description: "Name, a few words, its setting, how many it is for, who doesn't follow it yet and what each new setting would do." },
    { name: "onSave", type: "(changes: Record<string, RuleValue>) => void", description: "Gets the changed rules only, by id. Without it the rules can be read, not changed." },
    { name: "defaultDraft", type: "Record<string, RuleValue>", description: "Changes that aren't saved yet to start with." },
    { name: "onFix", type: "(rule, who) => void", description: "Adds a button beside everyone who doesn't follow a rule, named by their fix." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the rules didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "Every rule and who doesn't follow it yet, or the rules and settings only." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<SignInRulesTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Deciding how a whole team signs in.",
      "Saying what a change does to people, in one short sentence.",
      "Beside an Access table, which shows one person at a time.",
    ],
    avoid: [
      "Applying a rule the moment it is switched. People can be signed out by it.",
      "Rules nobody can turn off. Leave them out, or mark them as locked.",
      "More than about eight rules in one list.",
    ],
    accessibility: [
      "Switches and menus are named by their rule, and work from the keyboard.",
      "What is left to save is read out when it changes.",
      "Problems and effects are written out, so colour is never the only cue.",
      "The edge between two headings takes focus, and the left and right arrows move it. Shift with up and down on a rule changes the height of its row.",
    ],
  },
  features: [
    { title: "Sets how people sign in", items: ["A switch or a menu for each rule", "How many follow it", "Locked rules stay readable"] },
    { title: "Nothing by accident", items: ["Changes wait until they are saved", "What each one does, before you save", "Cancel puts everything back"] },
    { title: "Gets everyone there", items: ["Who doesn't follow a rule, and why", "Send a reminder", "Replace a key that is too old"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "A change that isn't saved yet", hold: 1700 },
      { action: "click", target: (root) => root.querySelector('.fdsr-row[data-rule="new-place"] .fdsr-switch'), label: "Turn on another rule", hold: 1700 },
      { action: "click", target: byText(".fdsr-head button", "Save changes"), label: "Save both", hold: 1600 },
      { action: "click", target: byText(".fdsr-inside button", "Send reminder"), label: "Remind who is left", hold: 1600 },
    ],
  },
});
