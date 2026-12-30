"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { AUDIT_EVENTS, AUDIT_NOW, EARLIER_AUDIT_EVENTS } from "@/lib/audit-samples";
import { AUDIT_LOG_BASE_TOKENS, AUDIT_LOG_SIZES, AUDIT_LOG_VARIANTS, AuditLog, auditLogTokensToStyle, resolveAuditLogTokens } from "./audit-log";
import type { AuditEvent, AuditLogStatus, AuditLogVariant } from "./types";

type Note = { text: string; undo?: () => void };
const OPENS_ON = "ev_9114";
const eventsFor = (state: string): AuditEvent[] =>
  state === "empty" ? [] : state === "clear" ? AUDIT_EVENTS.map((e) => (e.check && !e.checked ? { ...e, checked: { result: "fine", by: "Amara", at: "2026-12-28T16:55:00Z" } } : e)) : AUDIT_EVENTS;

/** The log with working buttons: what a page around it would do. */
function Example({ state, onDone, ...props }: { state: string; onDone: (text: string, undo?: () => void) => void } & Pick<React.ComponentProps<typeof AuditLog>, "variant" | "size" | "tokens">) {
  const [events, setEvents] = useState(() => eventsFor(state));
  const [more, setMore] = useState(true);
  const [status, setStatus] = useState<AuditLogStatus>(state === "loading" || state === "error" ? state : "ready");
  return (
    <AuditLog
      {...props}
      events={events}
      now={AUDIT_NOW}
      status={status}
      defaultOpenId={OPENS_ON}
      onCheck={(event, result) =>
        setEvents((list) => {
          // Putting something back is a change too, so the log says so.
          const back = `${event.id}_back`;
          const next = list.filter((e) => e.id !== back).map((e) => (e.id === event.id ? { ...e, checked: result ? { result, by: "You", at: AUDIT_NOW } : undefined } : e));
          if (result !== "undone") return next;
          const undo: AuditEvent = {
            id: back,
            at: AUDIT_NOW,
            by: { id: "you", name: "You" },
            did: "Put back",
            to: event.to,
            area: event.area,
            changes: event.changes?.map((c) => ({ what: c.what, before: c.after, after: c.before })),
          };
          return [undo, ...next];
        })
      }
      onDownload={(list) => onDone(`This is where a file with ${list.length} ${list.length === 1 ? "change" : "changes"} would download.`)}
      onMore={
        more
          ? () => {
              setEvents((list) => [...list, ...EARLIER_AUDIT_EVENTS]);
              setMore(false);
            }
          : undefined
      }
      onReload={() => setStatus("ready")}
    />
  );
}

export const auditLogDefinition = kitDefinition({
  slug: "audit-log",
  name: "Audit log",
  description: "Who changed what, and when. The few changes that look unusual are pointed out, so someone can say they are fine or undo them.",
  file: "audit-log",
  component: "AuditLog",
  selector: ".fdal",
  resolve: resolveAuditLogTokens,
  toStyle: auditLogTokensToStyle,
  baseTokens: AUDIT_LOG_BASE_TOKENS,
  sizes: AUDIT_LOG_SIZES,
  variants: AUDIT_LOG_VARIANTS,
  defaultVariant: "full",
  readyLabel: "Ready",
  states: [
    { value: "clear", label: "Nothing to check", description: "Everything unusual was looked at" },
    { value: "loading", label: "Loading", description: "Still placeholders" },
    { value: "empty", label: "No changes yet", description: "Before anything has happened" },
    { value: "error", label: "Didn't load", description: "The log couldn't be fetched" },
  ],
  stateToProp: (s) => (s === "empty" || s === "clear" ? "ready" : s),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 12, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 36, max: 88, unit: "px" },
        { type: "slider", key: "panelRadius", label: "Inner radius", min: 0, max: 16, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "attentionColor", label: "To check", swatches: ["#a94a14", "#c8321f", "#7a5b00"] },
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
        <Example key={status} state={status} variant={c.variant as AuditLogVariant} size={c.size} tokens={tokens} onDone={(text, undo) => setNote({ text, undo })} />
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
            <p>Press a change to see what is different now. By, Area and When filter the list. The people and places are made up.</p>
          ),
        )}
      </>
    );
  },
  usage: (_c, _tok, status) => ({
    types: ["AuditEvent"],
    data: `const events: AuditEvent[] = ${ts(eventsFor(status))};`,
    props: {
      events: raw("events"),
      now: AUDIT_NOW,
      defaultOpenId: status === "empty" ? undefined : OPENS_ON,
      onCheck: raw("(event, result) => console.log(event.id, result)"),
      onDownload: raw("(shown) => console.log(\"download\", shown.length)"),
      onMore: raw("() => console.log(\"earlier changes\")"),
      onReload: raw("() => console.log(\"reload\")"),
    },
  }),
  dependencies: ["lucide-react", "radix-ui"],
  reactNote: "Interactive client component. Search and filters run in the browser on the changes you pass.",
  installNotes: ["The sample faces are from Unsplash. Swap in your own."],
  props: [
    { name: "events", type: "AuditEvent[]", description: "Newest first. Who, when, what was done to what, the area, what is different now, where it came from, and why it should be checked, if it should." },
    { name: "now", type: "string", description: "What time it is, as an ISO date. Writes Today and Yesterday. Without it, dates are counted from the newest change." },
    { name: "openId / defaultOpenId / onOpenChange", type: "string | null / (id: string | null) => void", description: "The row that is open. One at a time; starts closed." },
    { name: "onCheck", type: '(event, "fine" | "undone" | null) => void', description: "Adds Check next, and the two answers under a change that should be checked. Null takes an answer back. You undo the change itself." },
    { name: "onDownload", type: "(events) => void", description: "Adds Download log. It gets the changes that are shown." },
    { name: "onMore", type: "() => void", description: "Adds Show earlier changes under the last row." },
    { name: "onReload", type: "() => void", description: "Adds Try again when the log didn't load." },
    { name: "variant", type: '"full" | "compact"', default: '"full"', description: "With a heading, search and the main button, or the rows alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "Loading shows still placeholders. Error says so and offers to try again." },
    { name: "tokens", type: "Partial<AuditLogTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "The page where a team looks up who changed something, and what it was before.",
      "Pointing out a few unusual changes, each with its reason in one sentence.",
      "A short verb and the name of the thing: Deleted Shop shelves.",
    ],
    avoid: [
      "Marking everything as to check. After a few false alarms nobody looks.",
      "Writing passwords, whole keys or customer data in before and after.",
      "Undo for something that can't be put back. Leave canUndo out.",
    ],
    accessibility: [
      "It is a real table. Each change is a button that says whether its row is open.",
      "A heading that filters says what it is set to, and its menu works from the keyboard.",
      "To check is written out, so colour is never the only cue.",
      "Check next moves the focus to the change it opens.",
      "Shift with the left and right arrows on a heading changes its width. Shift with up and down on a change changes the height of its row.",
    ],
  },
  features: [
    { title: "Says what happened", items: ["Who, what and when on one line", "Before and after, side by side", "The device, place and address it came from"] },
    { title: "Points out what is unusual", items: ["The reason in one sentence", "Looks right, or Undo change", "The answer stays, with who gave it"] },
    { title: "Finds it again", items: ["Filter from the headings: by whom, area, time", "Search through values too", "Download what is shown"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "A change that looks unusual, and why", hold: 1700 },
      { action: "click", target: byText(".fdal-ask button", "Undo change"), label: "Put it back as it was", hold: 1700 },
      { action: "click", target: byText(".fdal-head button", "Check next"), label: "On to the next one", hold: 1700 },
      { action: "click", target: byText(".fdal-ask button", "Looks right"), label: "This one is fine", hold: 1500 },
      { action: "click", target: nth(".fdal-row .fdal-name", 2), label: "Any change opens to before and after", hold: 1500 },
    ],
  },
});
