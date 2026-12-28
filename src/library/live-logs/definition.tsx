"use client";

import { useRef } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { logsFor, nextLines } from "@/lib/deployment-samples";
import { LIVE_LOGS_BASE_TOKENS, LIVE_LOGS_SIZES, LIVE_LOGS_VARIANTS, LiveLogs, liveLogsTokensToStyle, resolveLiveLogsTokens } from "./live-logs";
import type { LiveLogsStatus, LiveLogsVariant, LogEntry } from "./types";

const SURFACES = ["#f5f7fd", "#f6f8f7", "#faf7f2"];
const BORDERS = ["#e2e6f3", "#dfe8e4", "#ebe5da"];

const entriesFor = (status: string): LogEntry[] => (status === "empty" ? [] : logsFor(status === "quiet" ? "triage" : "ward-notes"));

export const liveLogsDefinition = kitDefinition({
  slug: "live-logs",
  name: "Live logs",
  description:
    "What the model is doing, line by line, with errors easy to find. Press Follow to watch new lines arrive, pick a bar to jump to that moment, or gather the same error into one row.",
  file: "live-logs",
  component: "LiveLogs",
  selector: ".fdll",
  resolve: resolveLiveLogsTokens,
  toStyle: liveLogsTokensToStyle,
  baseTokens: LIVE_LOGS_BASE_TOKENS,
  sizes: LIVE_LOGS_SIZES,
  variants: LIVE_LOGS_VARIANTS,
  defaultVariant: "console",
  readyLabel: "Receiving",
  states: [
    { value: "quiet", label: "No errors", description: "Only information lines" },
    { value: "disconnected", label: "Connection lost", description: "New lines are not arriving" },
    { value: "empty", label: "No lines yet", description: "Before the first request" },
    { value: "loading", label: "Loading", description: "Skeleton while lines are fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "disconnected" ? s : "ready"),
  options: { showChart: true, showFilters: true, showFollow: true },
  contentControls: [
    { type: "toggle", key: "showFollow", label: "Follow button" },
    { type: "toggle", key: "showChart", label: "Lines over time", when: (c) => c.variant !== "tail" },
    { type: "toggle", key: "showFilters", label: "Search and levels", when: (c) => c.variant !== "tail" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "height", label: "Height", min: 160, max: 560, step: 10, unit: "px", when: (c) => c.variant === "console" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#0f766e", "#6d4bb0", "#161d38"] },
        { type: "color", key: "errorColor", label: "Errors", swatches: ["#c4343c", "#be185d", "#9a3412"] },
        { type: "color", key: "warningColor", label: "Warnings", swatches: ["#a96400", "#a16207", "#7048e8"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and quiet areas", swatches: SURFACES },
        { type: "color", key: "borderColor", label: "Border", swatches: BORDERS },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function LogsPreview({ config: c, setConfig, tokens, status, info }) {
    const step = useRef(0);
    return (
      <>
        <div style={{ maxWidth: c.variant === "tail" ? 460 : c.variant === "errors" ? 680 : undefined }}>
          <LiveLogs
            key={status}
            entries={entriesFor(status)}
            onPoll={
              c.showFollow
                ? () => {
                    step.current += 1;
                    return nextLines(status === "quiet" ? "triage" : "ward-notes", step.current);
                  }
                : undefined
            }
            showChart={c.showChart}
            showFilters={c.showFilters}
            onReconnect={() => setConfig({ state: "" })}
            variant={c.variant as LiveLogsVariant}
            size={c.size}
            status={(status === "loading" || status === "disconnected" ? status : "ready") as LiveLogsStatus}
            tokens={tokens}
          />
        </div>
        {info(<p>Nothing moves until you press Follow. Scroll up while following and it stops chasing the newest line. Open a red line for what happened.</p>)}
      </>
    );
  },
  usage: (c, _tok, status) => ({
    types: ["LogEntry"],
    data: `const entries: LogEntry[] = ${ts(entriesFor(status).slice(-16))};`,
    props: {
      entries: raw("entries"),
      onPoll: c.showFollow ? raw(`async () => (await fetch("/api/logs/new")).json()`) : undefined,
      showChart: c.showChart ? undefined : false,
      showFilters: c.showFilters ? undefined : false,
      onReconnect: status === "disconnected" ? raw("() => window.location.reload()") : undefined,
    },
  }),
  reactNote: "Client component. onPoll is called on a timer only while following. For a socket, collect lines and return them from onPoll.",
  props: [
    { name: "entries", type: 'LogEntry[]', description: "Time, level, source, message and optional fields. Shown oldest first." },
    { name: "onPoll", type: '() => LogEntry[] | Promise<LogEntry[]>', description: "Lines since the last call. Shows the Follow button." },
    { name: "pollMs", type: 'number', default: '1200', description: "Time between calls while following." },
    { name: "showChart / showFilters", type: 'boolean', default: 'true', description: "Lines over time; search and level filters." },
    { name: "tailCount", type: 'number', default: '6', description: "Lines the tail variant keeps." },
    { name: "onReconnect", type: '() => void', description: "Shows a Reconnect button when disconnected." },
    { name: "variant", type: '"console" | "errors" | "tail"', default: '"console"', description: "Every line, gathered errors, or the last few." },
    { name: "status", type: '"ready" | "disconnected" | "loading"', default: '"ready"', description: "Disconnected keeps the lines already here." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<LiveLogsTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Write errors as what happened, with the numbers in the fields.", "Name the version on every line, so a bad release shows itself.", "Keep prompts and answers out of the log if they hold personal data."],
    avoid: ["Starting to follow without being asked.", "Stack traces as the message. Put them in a field."],
    accessibility: ["Levels are read out in words before the message.", "The line area can be focused and scrolled by keyboard.", "Each bar is a button named with its time and counts."],
  },
  features: [{ title: "Find the error", items: ["Folds repeats into one line with a count", "Pick a moment on the chart", "Follow holds still while you read"] }],
  demo: {
    steps: [
      { action: "wait", label: "Half an hour of lines", hold: 1200 },
      { action: "click", target: byText(".fdll-levels button", "Errors"), label: "Only the errors", hold: 1400 },
      { action: "click", target: nth("button.fdll-line", 0), label: "What happened, in numbers", hold: 1900 },
      { action: "click", target: byText(".fdll-filtered button", "Clear"), label: "Everything again", hold: 1000 },
      { action: "click", target: byText(".fdll-follow", "Follow"), label: "Watch new lines arrive", hold: 3200 },
      { action: "click", target: byText(".fdll-follow", "Pause"), label: "And stop", hold: 900 },
    ],
  },
});
