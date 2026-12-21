"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { CreditCard, UserMinus, Users } from "lucide-react";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { chartGeometry, resolveChartTokens } from "../chart/chart";
import {
  METRIC_CARD_BASE_TOKENS,
  METRIC_CARD_SIZES,
  METRIC_CARD_VARIANTS,
  MetricCard,
  metricCardTokensToStyle,
  resolveMetricCardTokens,
} from "./metric-card";
import type { MetricCardSize, MetricCardTokens, MetricCardVariant, MetricDelta } from "./types";

type MetricId = "revenue" | "customers" | "churn";

export type MetricCardConfig = {
  variant: MetricCardVariant;
  size: MetricCardSize;
  state: string;
  metric: MetricId;
  chart: "line" | "area" | "bar";
  showIcon: boolean;
  showCaption: boolean;
  clickable: boolean;
} & { [K in keyof MetricCardTokens]: MetricCardTokens[K] };

const TOKEN_KEYS = Object.keys(METRIC_CARD_BASE_TOKENS) as (keyof MetricCardTokens)[];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const METRICS: Record<MetricId, { label: string; value: string; delta: MetricDelta; caption: string; trend: number[]; icon: string }> = {
  revenue: {
    label: "Monthly revenue",
    value: "$48,290",
    delta: { value: "+17.5%", trend: "up" },
    caption: "vs last month",
    trend: [18.4, 21.9, 20.6, 26.8, 25.1, 31.2, 34.9, 33.1, 38.7, 42.3, 41.1, 48.3],
    icon: "CreditCard",
  },
  customers: {
    label: "Active customers",
    value: "2,184",
    delta: { value: "+86", trend: "up" },
    caption: "this month",
    trend: [1610, 1655, 1702, 1748, 1790, 1851, 1902, 1958, 2011, 2064, 2098, 2184],
    icon: "Users",
  },
  churn: {
    label: "Churn rate",
    value: "2.4%",
    delta: { value: "+0.6 pt", trend: "up", goodDirection: "down" },
    caption: "vs last month",
    trend: [2.1, 1.9, 2.0, 1.8, 1.7, 1.9, 1.6, 1.8, 1.7, 1.9, 1.8, 2.4],
    icon: "UserMinus",
  },
};
const ICONS = { CreditCard, Users, UserMinus };

export const METRIC_CARD_DEFAULTS: MetricCardConfig = {
  variant: "inline",
  size: "md",
  state: "",
  metric: "revenue",
  chart: "line",
  showIcon: false,
  showCaption: true,
  clickable: false,
  ...resolveMetricCardTokens("md"),
};

function tokensOf(c: MetricCardConfig): MetricCardTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as MetricCardTokens;
}
export const metricCardOverrides = (c: MetricCardConfig) => diff(tokensOf(c), resolveMetricCardTokens(c.size), TOKEN_KEYS);

function MetricCardPreview({ config: c, infoSlot }: { config: MetricCardConfig; infoSlot?: HTMLElement | null }) {
  const m = METRICS[c.metric];
  const Icon = ICONS[m.icon as keyof typeof ICONS];
  const [clicks, setClicks] = useState(0);
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const info = (
    <p aria-live="polite" className="text-[12.5px] text-subtle">
      {c.clickable ? (clicks ? `Opened ${m.label.toLowerCase()} ${clicks}×` : "The card is a button: click it or press Enter.") : "Hover the sparkline for monthly values."}
    </p>
  );
  return (
    <div className={`grid min-h-[200px] place-items-center ${stateClass}`}>
      <div style={{ width: c.size === "lg" ? 380 : c.size === "sm" ? 260 : 320 }}>
        <MetricCard
          label={m.label}
          value={m.value}
          delta={m.delta}
          caption={c.showCaption ? m.caption : undefined}
          trend={m.trend}
          trendLabels={MONTHS}
          chart={c.chart}
          icon={c.showIcon ? <Icon /> : undefined}
          variant={c.variant}
          size={c.size}
          loading={has(c.state, "loading")}
          onClick={c.clickable || has(c.state, "hover") || has(c.state, "focus") ? () => setClicks((n) => n + 1) : undefined}
          tokens={metricCardOverrides(c)}
        />
      </div>
      {infoSlot && createPortal(info, infoSlot)}
    </div>
  );
}

/* ---------------------------------- Code ---------------------------------- */

function usageProps(c: MetricCardConfig): Record<string, PropValue> {
  const m = METRICS[c.metric];
  const tok = objectLiteral(metricCardOverrides(c) as Record<string, unknown>);
  return {
    label: m.label,
    value: m.value,
    delta: raw(`{ value: ${JSON.stringify(m.delta.value)}, trend: "${m.delta.trend}"${m.delta.goodDirection ? `, goodDirection: "${m.delta.goodDirection}"` : ""} }`),
    caption: c.showCaption ? m.caption : undefined,
    trend: c.variant === "minimal" ? undefined : raw(`[${m.trend.join(", ")}]`),
    trendLabels: c.variant === "minimal" ? undefined : raw("MONTHS"),
    chart: c.variant !== "minimal" && c.chart !== "line" ? c.chart : undefined,
    icon: c.showIcon ? raw(`<${m.icon} />`) : undefined,
    variant: c.variant !== "inline" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    loading: has(c.state, "loading") || undefined,
    onClick: c.clickable ? raw(`() => console.log("open ${c.metric}")`) : undefined,
    tokens: tok ? raw(tok) : undefined,
  };
}

const ARROW_SVG: Record<MetricDelta["trend"], string> = {
  up: `<path d="M7 7h10v10"/><path d="M7 17 17 7"/>`,
  down: `<path d="m7 7 10 10"/><path d="M17 7v10H7"/>`,
  flat: `<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
};

function sparkSvg(c: MetricCardConfig, jsx: boolean) {
  const m = METRICS[c.metric];
  const t = tokensOf(c);
  const good = m.delta.trend !== "flat" && m.delta.trend === (m.delta.goodDirection ?? "up");
  const color = good ? t.accent : t.negative;
  const stacked = c.variant === "stacked";
  const height = stacked ? (c.size === "lg" ? 72 : c.size === "sm" ? 44 : 56) : c.size === "lg" ? 44 : c.size === "sm" ? 30 : 36;
  const width = stacked ? 320 : 120;
  const variant = stacked && c.chart === "line" ? "area" : c.chart;
  const g = chartGeometry({
    data: m.trend.map((v, i) => ({ label: MONTHS[i], value: v })),
    series: [{ key: "value", label: m.label, color }],
    variant,
    width,
    tokens: resolveChartTokens("spark", { height, fillOpacity: 0.16 }),
    showAxis: false,
  });
  const s = g.series[0];
  const a = (n: string) => (jsx ? n.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase()) : n);
  const body =
    variant === "bar"
      ? s.bars.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${Math.min(2, b.w / 2)}" fill="${color}" />`).join("")
      : `${variant === "area" ? `<path d="${s.area}" fill="${color}" ${a("fill-opacity")}="0.12" />` : ""}<path d="${s.line}" fill="none" stroke="${color}" ${a("stroke-width")}="1.75" ${a("stroke-linecap")}="round" ${a("stroke-linejoin")}="round" />`;
  return `<svg viewBox="0 0 ${width} ${height}" ${jsx ? "className" : "class"}="${jsx ? "block h-auto w-full overflow-visible" : "fdchart-svg"}" role="img" aria-label="${m.label} trend">${body}</svg>`;
}

function htmlMarkup(c: MetricCardConfig) {
  const m = METRICS[c.metric];
  const good = m.delta.trend !== "flat" && m.delta.trend === (m.delta.goodDirection ?? "up");
  const chart = c.variant === "minimal" ? "" : `<div class="fdmc-chart"><div class="fdchart" data-size="spark" style="height: auto">${sparkSvg(c, false)}</div></div>`;
  return `<article class="fdmc" data-variant="${c.variant}" data-size="${c.size}">
  <div class="fdmc-head"><span class="fdmc-label">${escapeHtml(m.label)}</span></div>
  <div class="fdmc-body">
    <div class="fdmc-figures">
      <div class="fdmc-value">${escapeHtml(m.value)}</div>
      <div class="fdmc-meta">
        <span class="fdmc-delta" data-tone="${good ? "positive" : "negative"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ARROW_SVG[m.delta.trend]}</svg>${escapeHtml(m.delta.value)}</span>${c.showCaption ? `\n        <span class="fdmc-caption">${escapeHtml(m.caption)}</span>` : ""}
      </div>
    </div>${c.variant === "inline" ? `\n    ${chart}` : ""}
  </div>${c.variant === "stacked" ? `\n  ${chart}` : ""}
</article>`;
}

function tailwind(c: MetricCardConfig) {
  const m = METRICS[c.metric];
  const t = tokensOf(c);
  const good = m.delta.trend !== "flat" && m.delta.trend === (m.delta.goodDirection ?? "up");
  const tone = good ? t.positive : t.negative;
  const chart = c.variant === "minimal" ? "" : sparkSvg(c, true);
  return `<article className="flex w-full flex-col gap-2.5 overflow-hidden rounded-[${t.radius}px] border border-[${t.borderColor}] bg-[${t.background}] p-[${t.padding}px]${c.variant === "stacked" ? " pb-0" : ""}">
  <div className="text-[13px] leading-[18px] font-medium text-[${t.labelColor}]">${escapeHtml(m.label)}</div>
  <div className="flex items-end justify-between gap-4">
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="text-[${t.valueSize}px] leading-[1.15] font-semibold tracking-[-0.02em] text-[${t.valueColor}] tabular-nums">${escapeHtml(m.value)}</div>
      <div className="flex items-center gap-1.5 text-[12px]">
        <span className="inline-flex h-5 items-center rounded-full border border-[${tone}]/20 bg-[${tone}]/[0.07] px-1.5 font-semibold text-[${tone}] tabular-nums">${escapeHtml(m.delta.value)}</span>${c.showCaption ? `\n        <span className="text-[${t.captionColor}]">${escapeHtml(m.caption)}</span>` : ""}
      </div>
    </div>${c.variant === "inline" ? `\n    <div className="w-[42%] max-w-[140px] flex-none">\n      ${chart}\n    </div>` : ""}
  </div>${c.variant === "stacked" ? `\n  <div className="-mx-[${t.padding}px]">\n    ${chart}\n  </div>` : ""}
</article>`;
}

function getCode(c: MetricCardConfig) {
  const m = METRICS[c.metric];
  return buildSimpleCode({
    file: "metric-card-example",
    component: "MetricCardExample",
    libFiles: ["metric-card/metric-card.tsx", "metric-card/types.ts", "metric-card/metric-card.css", "chart/chart.tsx", "chart/types.ts", "chart/chart.css"],
    imports: `${c.showIcon ? `import { ${m.icon} } from "lucide-react";\n` : ""}import { MetricCard } from "{lib}/metric-card/metric-card";${c.variant === "minimal" ? "" : `\n\nconst MONTHS = [${MONTHS.map((x) => `"${x}"`).join(", ")}];`}`,
    jsx: `<div style={{ width: 320 }}>\n  <MetricCard\n${jsxProps(usageProps(c), "    ")}\n  />\n</div>`,
    html: htmlMarkup(c),
    htmlNote: "Static card with an inline SVG sparkline drawn by the same geometry as the Chart. Needs metric-card.css and chart.css.",
    theme: themeSheet("Metric card", ".fdmc", metricCardTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { MetricCardProps, MetricCardTokens } from "{lib}/metric-card/types";

/** Metric card configuration generated from the Fluidesigns playground. */
export const metricCardTokens: Partial<MetricCardTokens> = ${objectLiteral(metricCardOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const metricCardConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  chart: ${JSON.stringify(c.chart)},
  tokens: metricCardTokens,
} satisfies Partial<MetricCardProps>;
`,
    dependencies: ["lucide-react"],
    reactNote: "A molecule: it imports the Chart atom from ../chart, so copy both folders. Works in React 18/19 projects whose bundler supports CSS imports.",
  });
}

export const metricCardDefinition: ComponentDefinition<MetricCardConfig> = {
  slug: "metric-cards",
  name: "Metric card",
  description:
    "One number that matters, with its change and its trend. Built from the Text, Chart and badge atoms; the change is coloured by whether it's good news, so a rising churn rate turns red.",
  defaults: METRIC_CARD_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(METRIC_CARD_VARIANTS) as MetricCardVariant[]).map((v) => ({ value: v, ...METRIC_CARD_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "Dense dashboards" },
        { value: "md", label: "Medium", description: "The default" },
        { value: "lg", label: "Large", description: "Hero metrics" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "interaction", label: "Interaction", mode: "multi", hint: "Makes the card clickable" },
        { id: "system", label: "System", mode: "single" },
      ],
      options: [
        { value: "hover", label: "Hover", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "loading", label: "Loading", group: "system" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (METRIC_CARD_SIZES[value as MetricCardSize] as Partial<MetricCardConfig>) : {}),
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State" },
      ],
    },
    {
      title: "Content",
      controls: [
        {
          type: "select",
          key: "metric",
          label: "Example metric",
          options: [
            { value: "revenue", label: "Monthly revenue (up is good)" },
            { value: "customers", label: "Active customers" },
            { value: "churn", label: "Churn rate (down is good)" },
          ],
        },
        { type: "segmented", key: "chart", label: "Chart", options: [{ value: "line", label: "Line" }, { value: "area", label: "Area" }, { value: "bar", label: "Bar" }], when: (c) => c.variant !== "minimal" },
        { type: "toggle", key: "showIcon", label: "Icon" },
        { type: "toggle", key: "showCaption", label: "Caption" },
        { type: "toggle", key: "clickable", label: "Clickable card", hint: "Renders a button that opens the metric" },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "padding", label: "Padding", min: 10, max: 32, unit: "px" },
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "valueSize", label: "Value size", min: 16, max: 44, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "background", label: "Background", swatches: ["#ffffff", "#fafafa", "#f5f6fb"] },
        { type: "color", key: "borderColor", label: "Border", swatches: ["#e9e9eb", "#e4e4e7", "transparent"] },
        { type: "color", key: "labelColor", label: "Label", swatches: ["#535862", "#717680"] },
        { type: "color", key: "valueColor", label: "Value", swatches: ["#181d27", "#111318"] },
        { type: "color", key: "accent", label: "Chart", swatches: ["#2a4bd7", "#14a38b", "#6941c6"] },
        { type: "color", key: "positive", label: "Good change", swatches: ["#157f3d", "#067647"] },
        { type: "color", key: "negative", label: "Bad change", swatches: ["#c4302b", "#b42318"] },
      ],
    },
  ],
  Preview: MetricCardPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["metric-card/metric-card.tsx", "metric-card/types.ts", "metric-card/metric-card.css", "chart/chart.tsx", "chart/types.ts", "chart/chart.css"],
    notes: [
      "A molecule: metric-card.tsx imports the Chart atom from ../chart. Keep both folders side by side.",
      "Set goodDirection: \"down\" for metrics where falling is good (churn, response time); the badge colours follow.",
    ],
  },
  props: [
    { name: "label", type: "ReactNode", description: "What's measured." },
    { name: "value", type: "ReactNode", description: "The formatted number." },
    { name: "delta", type: "{ value: string; trend: \"up\" | \"down\" | \"flat\"; goodDirection?: \"up\" | \"down\" }", description: "Change badge, coloured by good or bad." },
    { name: "caption", type: "ReactNode", description: "Context after the change, e.g. “vs last month”." },
    { name: "trend / trendLabels", type: "number[] / string[]", description: "Sparkline values and their tooltip labels." },
    { name: "chart", type: '"line" | "area" | "bar"', default: '"line"', description: "Sparkline style." },
    { name: "variant", type: '"inline" | "stacked" | "minimal"', default: '"inline"', description: "Where the chart sits." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and value size." },
    { name: "loading", type: "boolean", default: "false", description: "Skeletons for value, change and chart." },
    { name: "onClick", type: "() => void", description: "Makes the card a button." },
    { name: "tokens", type: "Partial<MetricCardTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Three to five cards in a row at the top of a dashboard.", "Always say what the change is compared with."],
    avoid: ["A chart without a time frame.", "Red for a change that's actually good news; set goodDirection."],
    accessibility: [
      "The sparkline has its own label and hidden data table.",
      "Clickable cards are real buttons with a focus ring.",
    ],
  },
};
