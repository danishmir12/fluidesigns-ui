"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { ALERTS, CHANNELS, FORECAST, LIMIT, POINTS, SPENT } from "@/lib/usage-samples";
import { SPEND_ALERTS_BASE_TOKENS, SPEND_ALERTS_SIZES, SPEND_ALERTS_VARIANTS, SpendAlerts, spendAlertsTokensToStyle, resolveSpendAlertsTokens } from "./spend-alerts";
import type { SpendAlertsStatus, SpendAlertsVariant } from "./types";

const alertsFor = (status: string) => (status === "clear" || status === "unset" ? [] : ALERTS);
const pointsFor = (status: string) => (status === "unset" ? [] : POINTS);

export const spendAlertsDefinition = kitDefinition({
  slug: "spend-alerts",
  name: "Spend alerts",
  description:
    "Alert points on the budget itself. Drag a bell to where you want to hear about it, pick who hears, and see the day it should ring. What has already fired sits underneath with its cause.",
  file: "spend-alerts",
  component: "SpendAlerts",
  selector: ".fdual",
  resolve: resolveSpendAlertsTokens,
  toStyle: spendAlertsTokensToStyle,
  baseTokens: SPEND_ALERTS_BASE_TOKENS,
  sizes: SPEND_ALERTS_SIZES,
  variants: SPEND_ALERTS_VARIANTS,
  defaultVariant: "rail",
  readyLabel: "Two open",
  states: [
    { value: "clear", label: "All clear", description: "Nothing has fired" },
    { value: "unset", label: "No alerts set", description: "No alert points yet" },
    { value: "loading", label: "Loading", description: "Skeleton while alerts are fetched" },
  ],
  stateToProp: (s) => (s === "loading" ? s : "ready"),
  options: {},
  contentControls: [],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3b5bd9", "#0f766e", "#7048c8", "#1a1d2b"] },
        { type: "color", key: "watchColor", label: "Worth watching", swatches: ["#a85a08", "#a16207", "#7048c8"] },
        { type: "color", key: "urgentColor", label: "Urgent", swatches: ["#bb3a34", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Soft fill", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ width: "100%", maxWidth: c.variant === "banner" ? 860 : 440, margin: "0 auto" }}>
        <SpendAlerts
          key={status}
          spent={SPENT}
          limit={LIMIT}
          points={pointsFor(status)}
          channels={CHANNELS}
          alerts={alertsFor(status)}
          forecast={FORECAST}
          variant={c.variant as SpendAlertsVariant}
          size={c.size}
          status={(status === "loading" ? "loading" : "ready") as SpendAlertsStatus}
          tokens={tokens}
        />
      </div>
      {c.variant === "rail" && info(<p>Drag a bell, or focus it and use the arrow keys. Delete removes it.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: c.variant === "rail" ? ["AlertChannel", "AlertPoint", "SpendAlert"] : ["SpendAlert"],
    data: `const alerts: SpendAlert[] = ${ts(alertsFor(status))};${c.variant === "rail" ? `

const points: AlertPoint[] = ${ts(pointsFor(status))};

const channels: AlertChannel[] = ${ts(CHANNELS)};

// Expected running total for the days still to come.
const forecast = ${ts(FORECAST.map(({ date, total }) => ({ date, total })))};` : ""}`,
    props: {
      spent: SPENT,
      limit: LIMIT,
      alerts: raw("alerts"),
      points: c.variant === "rail" ? raw("points") : undefined,
      channels: c.variant === "rail" ? raw("channels") : undefined,
      forecast: c.variant === "rail" ? raw("forecast") : undefined,
    },
  }),
  reactNote: "Client component. It starts from points and keeps changes itself; save them from onPointsChange.",
  props: [
    { name: "spent / limit", type: "number", description: "Spend so far and the limit the points are a share of." },
    { name: "points / onPointsChange", type: "AlertPoint[] / (points) => void", description: "Starting alert points, and every change to them." },
    { name: "channels", type: "AlertChannel[]", description: "Where an alert can be sent." },
    { name: "alerts", type: "SpendAlert[]", description: "Alerts that have fired, with a cause and an optional button." },
    { name: "onResolve", type: "(alert) => void", description: "Called when an alert is marked as done." },
    { name: "onAction", type: "(alert) => void", description: "Called by the alert's own button." },
    { name: "forecast", type: "{ date, total }[]", description: "Expected running total per day, used to say when a point will be reached." },
    { name: "title", type: "string", default: '"Alerts"', description: "Heading." },
    { name: "currency", type: "string", default: '"USD"', description: "ISO currency code." },
    { name: "variant", type: '"rail" | "inbox" | "banner"', default: '"rail"', description: "Points and fired alerts, fired alerts only, or the most urgent one." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while alerts are fetched." },
    { name: "tokens", type: "Partial<SpendAlertsTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Name the cause in the alert, and link to it.", "Set two or three points. The last one should leave time to act.", "Send only the last point to whoever is on call."],
    avoid: ["An alert for every percent. People stop reading them.", "Alerts that can only be dismissed."],
    accessibility: ["Each bell is a slider named with its share, amount and expected day.", "Urgent and worth watching are named to screen readers, not only coloured.", "The banner announces a new top alert."],
  },
  features: [{ title: "Alerts where the money is", items: ["Drag bells along the budget", "See the day each should ring", "Fired alerts come with a cause"] }],
  demo: {
    steps: [
      { action: "wait", label: "Three bells on the budget", hold: 1200 },
      { action: "click", target: nth(".fdual-point", 2), label: "When it should ring, and for whom", hold: 1600 },
      { action: "click", target: byText(".fdual-add", "Add"), label: "Add one more", hold: 1500 },
      { action: "click", target: nth(".fdual-done", 0), label: "Mark an alert as done", hold: 1500 },
    ],
  },
});
