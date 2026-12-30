"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { ACCESS_LEVELS, ACCESS_MEMBERS, ACCESS_ROLES, SECURITY_NOW, SECURITY_RULES } from "@/lib/security-samples";
import { SECURITY_ACCESS_BASE_TOKENS, SECURITY_ACCESS_SIZES, SECURITY_ACCESS_VARIANTS, SecurityAccess, resolveSecurityAccessTokens, securityAccessTokensToStyle } from "./security-access";
import type { AccessMember, SecurityAccessStatus, SecurityAccessVariant } from "./types";

type Note = { text: string; undo?: () => void };
const OPENS_ON = "tl";
const fixed = (m: AccessMember): AccessMember =>
  m.kind === "key" ? { ...m, problem: undefined, fix: undefined, signsInWith: "Key from 28 Dec", about: "Reads counts for the weekly report. Ends in e7d0." } : { ...m, fix: undefined, problem: `${m.name.split(" ")[0]} got a reminder just now.` };
const membersFor = (state: string): AccessMember[] =>
  state === "empty" ? [] : state === "safe" ? ACCESS_MEMBERS.map((m) => (m.problem ? { ...fixed(m), problem: undefined, ...(m.kind === "person" && { signsInWith: "Password and code" }) } : m)) : ACCESS_MEMBERS;

/** The page with working buttons: what a product around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof SecurityAccess>, "variant" | "size" | "tokens">) {
  const [members, setMembers] = useState(() => membersFor(state));
  const [rules, setRules] = useState(SECURITY_RULES);
  const [status, setStatus] = useState<SecurityAccessStatus>(state === "loading" || state === "error" ? state : "ready");
  const patch = (id: string, change: (m: AccessMember) => AccessMember) => setMembers((l) => l.map((m) => (m.id === id ? change(m) : m)));
  return (
    <SecurityAccess
      {...props}
      members={members}
      rules={rules}
      roles={ACCESS_ROLES}
      levels={ACCESS_LEVELS}
      now={SECURITY_NOW}
      status={status}
      defaultOpenId={OPENS_ON}
      onRuleChange={(rule, value) => {
        setRules((l) => l.map((r) => (r.id === rule.id ? (typeof value === "string" ? { ...r, value } : { ...r, on: value }) : r)));
        // Without company sign-on, people are back to a password, and a code if that is asked for.
        if (rule.id === "sso") setMembers((l) => l.map((m) => (m.signsInWith === "Company sign-on" && !value ? { ...m, signsInWith: "Password and code" } : m.signsInWith === "Password and code" && value ? { ...m, signsInWith: "Company sign-on" } : m)));
      }}
      onRoleChange={(m, role) => patch(m.id, (x) => ({ ...x, role }))}
      onGrantChange={(m, grant, level) => patch(m.id, (x) => ({ ...x, grants: x.grants?.map((g) => (g.id === grant.id ? { ...g, level } : g)) }))}
      onFix={(m) => {
        patch(m.id, fixed);
        onDone(m.kind === "key" ? `${m.name} has a new key. This is where you would copy it.` : `This is where ${m.name} would get an email.`);
      }}
      onSignOut={(m, device) => {
        patch(m.id, (x) => ({ ...x, devices: x.devices?.filter((d) => d.id !== device.id) }));
        onDone(`${m.name} was signed out on ${device.name}.`);
      }}
      onRemove={(m) => {
        const before = members;
        setMembers((l) => l.filter((x) => x.id !== m.id));
        onDone(`${m.name} can’t get in any more.`, () => setMembers(before));
      }}
      onInvite={(email, role) => {
        const name = email.split("@")[0];
        setMembers((l) => [{ id: `new_${l.length}_${email}`, name: name[0].toUpperCase() + name.slice(1), kind: "person", about: `${email}, invited today.`, role, signsInWith: "Invited" }, ...l]);
        onDone(`This is where ${email} would get an invite.`);
      }}
      onReload={() => setStatus("ready")}
    />
  );
}

export const securityAccessDefinition = kitDefinition({
  slug: "security-access",
  name: "Security and access",
  description: "Who can get in, how they sign in and what they can open, for people and keys alike. What isn't safe is written in red, with a button that fixes it.",
  file: "security-access",
  component: "SecurityAccess",
  selector: ".fdsa",
  resolve: resolveSecurityAccessTokens,
  toStyle: securityAccessTokensToStyle,
  baseTokens: SECURITY_ACCESS_BASE_TOKENS,
  sizes: SECURITY_ACCESS_SIZES,
  variants: SECURITY_ACCESS_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "safe", label: "Everyone is safe", description: "Nothing left to fix" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No one yet", description: "Before anyone has access" },
    { value: "error", label: "Didn't load", description: "The page couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" || s === "safe" ? "ready" : s),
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
        <Example key={status} state={status} variant={c.variant as SecurityAccessVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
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
            <p>Press a person or a key to see what they can open and where they are signed in. The people are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["AccessMember", "SecurityRule"],
    data: `const members: AccessMember[] = ${ts(membersFor(status))};\n\nconst rules: SecurityRule[] = ${ts(SECURITY_RULES)};`,
    props: {
      members: raw("members"),
      rules: raw("rules"),
      roles: raw(JSON.stringify(ACCESS_ROLES)),
      levels: raw(JSON.stringify(ACCESS_LEVELS)),
      now: SECURITY_NOW,
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      onRuleChange: raw("(rule, value) => console.log(rule.id, value)"),
      onRoleChange: raw("(member, role) => console.log(member.id, role)"),
      onGrantChange: raw("(member, grant, level) => console.log(member.id, grant.id, level)"),
      onFix: raw("(member) => console.log(\"fix\", member.id)"),
      onSignOut: raw("(member, device) => console.log(\"sign out\", member.id, device.id)"),
      onRemove: raw("(member) => console.log(\"remove\", member.id)"),
      onInvite: raw("(email, role) => console.log(\"invite\", email, role)"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. It shows and asks; checking who may do what stays on your server.",
  installNotes: ["The sample faces are from Unsplash. Swap in your own."],
  props: [
    { name: "members", type: "AccessMember[]", description: "People and keys: role, how they sign in, what is wrong with that, when they were last here, what they can open and where they are signed in." },
    { name: "rules / onRuleChange", type: "SecurityRule[] / (rule, value) => void", description: "Rules for signing in. A switch, or a menu when the rule has options." },
    { name: "roles / onRoleChange", type: "string[] / (member, role) => void", description: "The roles there are, from most to least, and a menu to change one." },
    { name: "levels / onGrantChange", type: "string[] / (member, grant, level) => void", description: "What people can do with something, starting with nothing at all." },
    { name: "onFix", type: "(member) => void", description: "Adds the button that fixes a problem, named by the member's fix." },
    { name: "onSignOut", type: "(member, device) => void", description: "Adds Sign out beside each device but the current one." },
    { name: "onRemove", type: "(member) => void", description: "Adds Remove access. Not for a locked member." },
    { name: "onInvite", type: "(email, role) => void", description: "Adds Invite someone, with a field for the address and one for the role." },
    { name: "now", type: "string", description: "What time it is, as an ISO date. Writes Today and Yesterday." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the page didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading and the rules for signing in, or who can get in alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<SecurityAccessTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page an admin opens when someone joins, leaves or loses a laptop.",
      "Keeping keys in the same list as people, because both can open your data.",
      "One plain sentence for a problem, and one button that fixes it.",
    ],
    avoid: [
      "Showing a whole key. The last four letters are enough to tell it apart.",
      "Removing someone without a way back. The button calls you straight away, so ask first or offer Undo.",
      "Letting the last admin be removed. Mark that member as locked.",
    ],
    accessibility: [
      "Switches and menus are named by their rule, and work from the keyboard.",
      "Problems are written out, so colour is never the only cue.",
      "Invite someone puts the focus in the address, and Escape goes back to the button.",
      "It is a real table: headings say how they are sorted, and each name is a button that says whether its row is open.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a name changes the height of its row.",
    ],
  },
  features: [
    { title: "Says who can get in", items: ["People and keys in one list", "How each one signs in", "When they were last here"] },
    { title: "Fixes what isn't safe", items: ["What is wrong, in a sentence", "Send a reminder or replace a key", "Sign out a lost device"] },
    { title: "Changes access in place", items: ["Role, from the row", "Each dataset by itself", "Invite someone without leaving the page"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Someone without two-step sign-in", hold: 1700 },
      { action: "click", target: byText(".fdsa-about button", "Send reminder"), label: "Send a reminder", hold: 1600 },
      { action: "click", target: byText(".fdsa-row button", "Sales dashboard"), label: "A key that is too old", hold: 1600 },
      { action: "click", target: byText(".fdsa-about button", "Replace key"), label: "Replace it", hold: 1700 },
    ],
  },
});
