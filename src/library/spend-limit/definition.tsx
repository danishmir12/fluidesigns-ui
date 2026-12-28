"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { FORECAST, LIMIT, SPENT, TEAM_LIMITS } from "@/lib/usage-samples";
import { SPEND_LIMIT_BASE_TOKENS, SPEND_LIMIT_SIZES, SPEND_LIMIT_VARIANTS, SpendLimit, spendLimitTokensToStyle, resolveSpendLimitTokens } from "./spend-limit";
import type { SpendLimitStatus, SpendLimitVariant } from "./types";

const limitFor = (status: string) => (status === "unset" ? null : status === "ontrack" ? 24000 : status === "over" ? 13500 : LIMIT);

export const spendLimitDefinition = kitDefinition({
  slug: "spend-limit",
  name: "Spend limit",
  description:
    "Spend against a limit, with the rest of the month sketched in. Drag the limit and the day you will reach it changes with it. Pick what happens when it is reached, and open a team to change its own limit.",
  file: "spend-limit",
  component: "SpendLimit",
  selector: ".fdul",
  resolve: resolveSpendLimitTokens,
  toStyle: spendLimitTokensToStyle,
  baseTokens: SPEND_LIMIT_BASE_TOKENS,
  sizes: SPEND_LIMIT_SIZES,
  variants: SPEND_LIMIT_VARIANTS,
  defaultVariant: "meter",
  readyLabel: "Heading over",
  states: [
    { value: "ontrack", label: "On track", description: "The month should end under the limit" },
    { value: "over", label: "Over the limit", description: "More has been spent than allowed" },
    { value: "unset", label: "No limit set", description: "Nobody has chosen a limit yet" },
    { value: "loading", label: "Loading", description: "Skeleton while spend is fetched" },
  ],
  stateToProp: (s) => (s === "loading" ? s : "ready"),
  options: { showTeams: true, showAction: true },
  contentControls: [
    { type: "toggle", key: "showTeams", label: "Team limits", when: (c) => c.variant !== "strip" },
    { type: "toggle", key: "showAction", label: "What happens at the limit", when: (c) => c.variant === "meter" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "trackHeight", label: "Track height", min: 6, max: 28, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3b5bd9", "#0f766e", "#7048c8", "#1a1d2b"] },
        { type: "color", key: "warnColor", label: "Heading over", swatches: ["#a85a08", "#a16207", "#7048c8"] },
        { type: "color", key: "overColor", label: "Over", swatches: ["#bb3a34", "#be185d", "#9a3412"] },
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
      <div style={{ width: "100%", maxWidth: c.variant === "strip" ? 860 : c.variant === "dial" ? 340 : 420, margin: "0 auto" }}>
        <SpendLimit
          key={status}
          title="December limit"
          spent={SPENT}
          limit={limitFor(status)}
          forecast={FORECAST}
          groups={c.showTeams ? TEAM_LIMITS : undefined}
          whenReached={c.showAction ? "slow" : undefined}
          variant={c.variant as SpendLimitVariant}
          size={c.size}
          status={(status === "loading" ? "loading" : "ready") as SpendLimitStatus}
          tokens={tokens}
        />
      </div>
      {c.variant === "meter" && info(<p>Drag the black pin, or focus it and use the arrow keys. The striped part is what the rest of the month should add.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: c.showTeams && c.variant !== "strip" ? ["SpendGroup", "SpendTotal"] : ["SpendTotal"],
    data: `// Expected running total for the days still to come.
const forecast: SpendTotal[] = ${ts(FORECAST.map(({ date, total }) => ({ date, total })))};${c.showTeams && c.variant !== "strip" ? `

const teams: SpendGroup[] = ${ts(TEAM_LIMITS)};` : ""}`,
    props: {
      title: "December limit",
      spent: SPENT,
      limit: raw(String(limitFor(status))),
      forecast: raw("forecast"),
      groups: c.showTeams && c.variant !== "strip" ? raw("teams") : undefined,
      whenReached: c.showAction && c.variant === "meter" ? "slow" : undefined,
    },
  }),
  reactNote: "Client component. It keeps the limit itself; save it from onLimitChange, or pass a new limit to change it from outside.",
  props: [
    { name: "spent", type: "number", description: "Money spent so far in the period." },
    { name: "limit", type: "number | null", description: "The limit, or null when none is set." },
    { name: "onLimitChange", type: "(limit: number) => void", description: "Called while the limit is dragged and on every step." },
    { name: "forecast", type: "SpendTotal[]", description: "Expected running total per day. forecastSpend() from Spend forecast returns this." },
    { name: "groups / onGroupLimitChange", type: "SpendGroup[] / (id, limit) => void", description: "Teams or projects with their own limit." },
    { name: "whenReached / onWhenReachedChange", type: '"notify" | "slow" | "stop"', description: "What happens at the limit. Leave out to hide the choice." },
    { name: "title", type: "string", description: "Heading." },
    { name: "currency", type: "string", default: '"USD"', description: "ISO currency code." },
    { name: "step", type: "number", default: "500", description: "How far one step moves a limit." },
    { name: "variant", type: '"meter" | "dial" | "strip"', default: '"meter"', description: "Full card, half circle or one line." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, track height and type size." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while spend is fetched." },
    { name: "tokens", type: "Partial<SpendLimitTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Say the day the limit will be reached. People act on a date sooner than on a percentage.", "Put it beside the forecast, so both answer to the same limit.", "Spell out what happens at the limit before someone picks it."],
    avoid: ["Stopping live traffic by default. Start with a message or a queue.", "A limit nobody can change from here."],
    accessibility: ["The limit is a slider: arrow keys move it one step, Page Up and Page Down five.", "The sentence under the track is announced when the limit changes.", "Over the limit is written out, not only coloured."],
  },
  features: [{ title: "A limit you can try out", items: ["Drag it and see the date move", "Spent and expected on one track", "Teams with limits of their own"] }],
  demo: {
    steps: [
      { action: "wait", label: "The limit goes on 30 December", hold: 1500 },
      { action: "click", target: byText(".fdul-options button", "Stop"), label: "Stop at the limit instead", hold: 1500 },
      { action: "click", target: nth(".fdul-group", 0), label: "A team close to its own limit", hold: 1300 },
      { action: "click", target: nth(".fdul-stepper button", 1), label: "Give it a little more", hold: 1600 },
    ],
  },
});
