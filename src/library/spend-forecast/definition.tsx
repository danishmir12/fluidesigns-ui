"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { DAYS, LIMIT, NOVEMBER, PERIOD_END } from "@/lib/usage-samples";
import { SPEND_FORECAST_BASE_TOKENS, SPEND_FORECAST_SIZES, SPEND_FORECAST_VARIANTS, SpendForecast, spendForecastTokensToStyle, resolveSpendForecastTokens } from "./spend-forecast";
import type { SpendForecastStatus, SpendForecastVariant, SpendForecastView } from "./types";

const daysFor = (status: string) => (status === "empty" ? [] : status === "early" ? DAYS.slice(0, 4) : DAYS);

export const spendForecastDefinition = kitDefinition({
  slug: "spend-forecast",
  name: "Spend forecast",
  description:
    "The month so far and where it is heading, against the limit and last month. Point at any day to read it, switch between the running total and spend per day, and see why the marked day stood out.",
  file: "spend-forecast",
  component: "SpendForecast",
  selector: ".fdusf",
  resolve: resolveSpendForecastTokens,
  toStyle: spendForecastTokensToStyle,
  baseTokens: SPEND_FORECAST_BASE_TOKENS,
  sizes: SPEND_FORECAST_SIZES,
  variants: SPEND_FORECAST_VARIANTS,
  defaultVariant: "chart",
  readyLabel: "Ready",
  states: [
    { value: "early", label: "Early in the month", description: "Four days in, so the range is wide open" },
    { value: "empty", label: "Nothing spent", description: "No days yet" },
    { value: "loading", label: "Loading", description: "Skeleton while days are fetched" },
  ],
  stateToProp: (s) => (s === "loading" ? s : "ready"),
  options: { view: "total", showLimit: true, showPrevious: true },
  contentControls: [
    {
      type: "segmented",
      key: "view",
      label: "Opens on",
      options: [
        { value: "total", label: "Total" },
        { value: "daily", label: "Per day" },
      ],
      when: (c) => c.variant === "chart",
    },
    { type: "toggle", key: "showLimit", label: "Limit" },
    { type: "toggle", key: "showPrevious", label: "Last month", when: (c) => c.variant === "chart" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "chartHeight", label: "Chart height", min: 110, max: 360, unit: "px", when: (c) => c.variant !== "inline" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3b5bd9", "#0f766e", "#7048c8", "#1a1d2b"] },
        { type: "color", key: "overColor", label: "Over the limit", swatches: ["#bb3a34", "#be185d", "#9a3412"] },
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
      <div style={{ width: "100%", maxWidth: c.variant === "tile" ? 300 : 760, margin: "0 auto", textAlign: c.variant === "inline" ? "center" : undefined }}>
        <SpendForecast
          key={`${c.view}-${status}`}
          title="All spend"
          days={daysFor(status)}
          end={PERIOD_END}
          previous={c.showPrevious ? NOVEMBER : undefined}
          previousLabel="November"
          limit={c.showLimit ? LIMIT : null}
          defaultView={c.view as SpendForecastView}
          variant={c.variant as SpendForecastVariant}
          size={c.size}
          status={(status === "loading" ? "loading" : "ready") as SpendForecastStatus}
          tokens={tokens}
        />
      </div>
      {c.variant === "chart" && info(<p>Point at a day to read it and click to keep it. With the chart focused, the arrow keys move a day at a time.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["SpendDay"],
    data: `const days: SpendDay[] = ${ts(daysFor(status))};${c.showPrevious && c.variant === "chart" ? `

/** Last month, day by day. */
const previous = ${JSON.stringify(NOVEMBER)};` : ""}`,
    props: {
      title: "All spend",
      days: raw("days"),
      end: PERIOD_END,
      previous: c.showPrevious && c.variant === "chart" ? raw("previous") : undefined,
      previousLabel: c.showPrevious && c.variant === "chart" ? "November" : undefined,
      limit: c.showLimit ? LIMIT : undefined,
      defaultView: c.view !== "total" ? c.view : undefined,
    },
  }),
  reactNote: "Client component. The built-in forecast is exported as forecastSpend(days, end), so other parts of the page can use the same numbers. Pass forecast to use your own.",
  props: [
    { name: "days", type: "SpendDay[]", description: "One entry per day from the start of the period to today. A note marks the day." },
    { name: "end", type: "string", description: "Last day of the period, as an ISO date." },
    { name: "forecast", type: "ForecastDay[]", description: "Your own forecast. Left out, it uses the middle weekday and weekend day of the last two weeks." },
    { name: "previous / previousLabel", type: "number[] / string", description: "Spend per day last period, and its name." },
    { name: "limit", type: "number | null", description: "Drawn as a dashed line and used in the summary." },
    { name: "title", type: "string", description: "Heading." },
    { name: "defaultView", type: '"total" | "daily"', default: '"total"', description: "Running total or spend per day." },
    { name: "onPickDay", type: "(date | null) => void", description: "Called when a day is picked or let go." },
    { name: "currency", type: "string", default: '"USD"', description: "ISO currency code." },
    { name: "variant", type: '"chart" | "tile" | "inline"', default: '"chart"', description: "Full chart, a figure with a small line, or one line." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, chart height and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while days are fetched." },
    { name: "tokens", type: "Partial<SpendForecastTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Lead with the expected total. It is the number people came for.", "Write a note on any day that stands out, in words a manager would use.", "Show the range, and let it narrow as the month goes on."],
    avoid: ["Letting one bad day bend the forecast.", "A second scale on the right for requests. Use a second chart."],
    accessibility: ["The chart is a slider over the days: arrow keys move, and each day is read out with its amount, total and note.", "Expected days are dotted or striped, so they differ from spent ones without colour.", "Over the limit is written in the summary."],
  },
  features: [{ title: "Past and future on one line", items: ["Expected total with its range", "Running total or per day", "Unusual days explained"] }],
  demo: {
    steps: [
      { action: "wait", label: "Heading $912 over", hold: 1500 },
      { action: "click", target: byText(".fdusf-views button", "Per day"), label: "Spend per day", hold: 1600 },
      { action: "click", target: byText(".fdusf-views button", "Total"), label: "Back to the running total", hold: 1500 },
    ],
  },
});
