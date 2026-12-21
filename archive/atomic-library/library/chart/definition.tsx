"use client";

import { createPortal } from "react-dom";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { CHART_BASE_TOKENS, CHART_SIZES, CHART_VARIANTS, Chart, chartGeometry, chartTokensToStyle, compactNumber, resolveChartTokens } from "./chart";
import type { ChartCurve, ChartDatum, ChartSeries, ChartSize, ChartTokens, ChartVariant } from "./types";

export type ChartConfig = {
  variant: ChartVariant;
  size: ChartSize;
  state: string;
  compare: boolean;
  curve: ChartCurve;
  showGrid: boolean;
  showAxis: boolean;
} & { [K in keyof ChartTokens]: ChartTokens[K] };

const TOKEN_KEYS = Object.keys(CHART_BASE_TOKENS) as (keyof ChartTokens)[];

/** Monthly recurring revenue, this year and last. */
export const CHART_SAMPLE: ChartDatum[] = [
  { label: "Jan", revenue: 18400, previous: 14200 },
  { label: "Feb", revenue: 21900, previous: 15100 },
  { label: "Mar", revenue: 20600, previous: 16900 },
  { label: "Apr", revenue: 26800, previous: 17400 },
  { label: "May", revenue: 25100, previous: 19800 },
  { label: "Jun", revenue: 31200, previous: 21300 },
  { label: "Jul", revenue: 34900, previous: 20700 },
  { label: "Aug", revenue: 33100, previous: 23900 },
  { label: "Sep", revenue: 38700, previous: 25100 },
  { label: "Oct", revenue: 42300, previous: 27600 },
  { label: "Nov", revenue: 41100, previous: 29400 },
  { label: "Dec", revenue: 48300, previous: 31800 },
];

function seriesFor(c: ChartConfig): ChartSeries[] {
  const s: ChartSeries[] = [{ key: "revenue", label: "This year" }];
  if (c.compare) s.push({ key: "previous", label: "Last year", dashed: c.variant === "line" });
  return s;
}

export const CHART_DEFAULTS: ChartConfig = {
  variant: "area",
  size: "md",
  state: "",
  compare: true,
  curve: "smooth",
  showGrid: true,
  showAxis: true,
  ...resolveChartTokens("md"),
};

function tokensOf(c: ChartConfig): ChartTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as ChartTokens;
}
export const chartOverrides = (c: ChartConfig) => diff(tokensOf(c), resolveChartTokens(c.size), TOKEN_KEYS);
const money = (v: number) => `$${compactNumber(v)}`;

function ChartPreview({ config: c, infoSlot }: { config: ChartConfig; infoSlot?: HTMLElement | null }) {
  const spark = c.size === "spark";
  const info = (
    <p className="text-[12.5px] text-subtle">Hover the chart, or focus it and use ← → to step through the months.</p>
  );
  return (
    <div className="grid min-h-[180px] place-items-center">
      <div style={{ width: spark ? 160 : "100%", maxWidth: 760 }}>
        <Chart
          data={c.state.includes("empty") ? [] : CHART_SAMPLE}
          series={seriesFor(c)}
          variant={c.variant}
          size={c.size}
          curve={c.curve}
          status={has(c.state, "loading") ? "loading" : has(c.state, "empty") ? "empty" : "ready"}
          showGrid={spark ? undefined : c.showGrid}
          showAxis={spark ? undefined : c.showAxis}
          activeIndex={has(c.state, "hover") ? 8 : undefined}
          formatValue={money}
          title="Monthly recurring revenue, January to December"
          tokens={chartOverrides(c)}
        />
      </div>
      {infoSlot && createPortal(info, infoSlot)}
    </div>
  );
}

/* ---------------------------------- Code ---------------------------------- */

/** Static SVG for the HTML and Tailwind exports, drawn by the same geometry as the component. */
function staticSvg(c: ChartConfig, jsx: boolean) {
  const t = tokensOf(c);
  const spark = c.size === "spark";
  const axis = spark ? false : c.showAxis;
  const grid = spark ? false : c.showGrid;
  const width = spark ? 160 : 640;
  const g = chartGeometry({ data: CHART_SAMPLE, series: seriesFor(c), variant: c.variant, width, tokens: t, showAxis: axis, curve: c.curve, formatValue: money });
  const a = (name: string) => (jsx ? name.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase()) : name);
  const lines: string[] = [];
  lines.push(`<svg ${jsx ? "className" : "class"}="${jsx ? "block h-auto w-full overflow-visible" : "fdchart-svg"}" viewBox="0 0 ${width} ${g.height}" role="img" aria-label="Monthly recurring revenue">`);
  if (c.variant === "area") {
    lines.push("  <defs>");
    for (const s of g.series)
      lines.push(`    <linearGradient id="fill-${s.key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" ${a("stop-color")}="${s.color}" ${a("stop-opacity")}="${t.fillOpacity}" /><stop offset="100%" ${a("stop-color")}="${s.color}" ${a("stop-opacity")}="0" /></linearGradient>`);
    lines.push("  </defs>");
  }
  if (grid) for (const tk of g.ticks) lines.push(`  <line x1="${g.plot.x}" x2="${g.plot.x + g.plot.w}" y1="${tk.y}" y2="${tk.y}" stroke="${t.gridColor}" ${a("shape-rendering")}="crispEdges" />`);
  const font = `fill="${t.axisColor}" ${a("font-size")}="${t.fontSize}"`;
  if (axis) {
    for (const tk of g.ticks) lines.push(`  <text x="${g.plot.x - 8}" y="${tk.y}" ${a("text-anchor")}="end" ${a("dominant-baseline")}="middle" ${font}>${tk.label}</text>`);
    for (const l of g.xLabels) lines.push(`  <text x="${l.x}" y="${g.height - 2}" ${a("text-anchor")}="${l.anchor}" ${font}>${l.label}</text>`);
  }
  for (const s of g.series) {
    if (c.variant === "bar") {
      for (const b of s.bars) lines.push(`  <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${Math.min(t.barRadius, b.w / 2, b.h)}" fill="${s.color}" />`);
    } else {
      if (c.variant === "area") lines.push(`  <path d="${s.area}" fill="url(#fill-${s.key})" />`);
      lines.push(`  <path d="${s.line}" fill="none" stroke="${s.color}" ${a("stroke-width")}="${t.strokeWidth}" ${a("stroke-linecap")}="round" ${a("stroke-linejoin")}="round"${s.dashed ? ` ${a("stroke-dasharray")}="${t.strokeWidth * 2} ${t.strokeWidth * 2.5}"` : ""} />`);
    }
  }
  lines.push("</svg>");
  return lines.join("\n");
}

function usageProps(c: ChartConfig): Record<string, PropValue> {
  const tok = objectLiteral(chartOverrides(c) as Record<string, unknown>);
  const spark = c.size === "spark";
  const status = has(c.state, "loading") ? "loading" : has(c.state, "empty") ? "empty" : undefined;
  return {
    data: raw(status === "empty" ? "[]" : "revenue"),
    series: raw("series"),
    variant: c.variant !== "line" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    status,
    curve: c.curve !== "smooth" ? c.curve : undefined,
    showGrid: !spark && !c.showGrid ? false : undefined,
    showAxis: !spark && !c.showAxis ? false : undefined,
    formatValue: raw("(v) => `$${(v / 1000).toFixed(1)}k`"),
    title: "Monthly recurring revenue, January to December",
    tokens: tok ? raw(tok) : undefined,
  };
}

function getCode(c: ChartConfig) {
  const data = `const revenue: ChartDatum[] = [\n${CHART_SAMPLE.map((d) => `  { label: "${d.label}", revenue: ${d.revenue}, previous: ${d.previous} },`).join("\n")}\n];`;
  const series = `const series: ChartSeries[] = [\n${seriesFor(c)
    .map((s) => `  { key: "${s.key}", label: "${s.label}"${s.dashed ? ", dashed: true" : ""} },`)
    .join("\n")}\n];`;
  const svgHtml = staticSvg(c, false);
  return buildSimpleCode({
    file: "chart-example",
    component: "ChartExample",
    libFiles: ["chart/chart.tsx", "chart/types.ts", "chart/chart.css"],
    imports: `import { Chart } from "{lib}/chart/chart";\nimport type { ChartDatum, ChartSeries } from "{lib}/chart/types";\n\n${data}\n\n${series}`,
    jsx: `<div style={{ width: ${c.size === "spark" ? 160 : '"100%"'} }}>\n  <Chart\n${jsxProps(usageProps(c), "    ")}\n  />\n</div>`,
    html: `<div class="fdchart" data-variant="${c.variant}" data-size="${c.size}" style="max-width: ${c.size === "spark" ? 160 : 640}px">\n${svgHtml}\n</div>`,
    htmlNote: "A static SVG drawn with the same geometry as the component (exported as chartGeometry). Tooltips and resizing need the React component.",
    theme: themeSheet("Chart", ".fdchart", chartTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: `<div className="w-full max-w-[${c.size === "spark" ? 160 : 640}px]">\n${staticSvg(c, true)
      .split("\n")
      .map((l) => "  " + l)
      .join("\n")}\n</div>`,
    typed: `import type { ChartProps, ChartTokens } from "{lib}/chart/types";

/** Chart configuration generated from the Fluidesigns playground. */
export const chartTokens: Partial<ChartTokens> = ${objectLiteral(chartOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const chartConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  curve: ${JSON.stringify(c.curve)},
  tokens: chartTokens,
} satisfies Partial<ChartProps>;
`,
    dependencies: ["react"],
    reactNote: "No chart library: plain SVG plus a ResizeObserver, so it fits any React 18/19 project. Hover or focus and use the arrow keys for the tooltip.",
  });
}

export const chartDefinition: ComponentDefinition<ChartConfig> = {
  slug: "charts",
  name: "Chart",
  description:
    "Line, area and bar charts in plain SVG, from an inline sparkline to a full-width trend. Smooth curves never overshoot the data, labels thin out instead of overlapping, and every chart carries a data table for screen readers.",
  defaults: CHART_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(CHART_VARIANTS) as ChartVariant[]).map((v) => ({ value: v, ...CHART_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "spark", label: "Sparkline", description: "36px, inline, no axes" },
        { value: "sm", label: "Small", description: "140px, cards" },
        { value: "md", label: "Medium", description: "220px, panels" },
        { value: "lg", label: "Large", description: "300px, full width" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "interaction", label: "Interaction", mode: "single" },
        { id: "data", label: "Data", mode: "single", hint: "One at a time" },
      ],
      options: [
        { value: "hover", label: "Hover", description: "Tooltip on September", group: "interaction" },
        { value: "loading", label: "Loading", group: "data" },
        { value: "empty", label: "Empty", group: "data" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (CHART_SIZES[value as ChartSize] as Partial<ChartConfig>) : {}),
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
        { type: "toggle", key: "compare", label: "Compare with last year" },
        { type: "segmented", key: "curve", label: "Curve", options: [{ value: "smooth", label: "Smooth" }, { value: "linear", label: "Linear" }], when: (c) => c.variant !== "bar" },
        { type: "toggle", key: "showGrid", label: "Grid lines", when: (c) => c.size !== "spark" },
        { type: "toggle", key: "showAxis", label: "Axis labels", when: (c) => c.size !== "spark" },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "height", label: "Height", min: 24, max: 420, step: 2, unit: "px" },
        { type: "slider", key: "strokeWidth", label: "Line width", min: 1, max: 4, step: 0.25, unit: "px", when: (c) => c.variant !== "bar" },
        { type: "slider", key: "fillOpacity", label: "Fill opacity", min: 0, max: 0.6, step: 0.02, when: (c) => c.variant === "area" },
        { type: "slider", key: "barRadius", label: "Bar radius", min: 0, max: 10, unit: "px", when: (c) => c.variant === "bar" },
        { type: "slider", key: "barGap", label: "Bar gap", min: 0.05, max: 0.8, step: 0.01, when: (c) => c.variant === "bar" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "color1", label: "Series 1", swatches: ["#2a4bd7", "#111318", "#6941c6", "#14a38b"] },
        { type: "color", key: "color2", label: "Series 2", swatches: ["#14a38b", "#a4b4f5", "#c3c7cf", "#e0922f"], when: (c) => c.compare },
        { type: "color", key: "gridColor", label: "Grid", swatches: ["#eef0f3", "#f2f2f5", "#e4e4e7"] },
        { type: "color", key: "axisColor", label: "Labels", swatches: ["#8a8f99", "#717680", "#a4a7ae"] },
        { type: "color", key: "tooltipBackground", label: "Tooltip", swatches: ["#111318", "#1d2445", "#ffffff"] },
        { type: "color", key: "tooltipText", label: "Tooltip text", swatches: ["#ffffff", "#111318"] },
      ],
    },
  ],
  Preview: ChartPreview,
  getCode,
  install: {
    dependencies: ["react"],
    files: ["chart/chart.tsx", "chart/types.ts", "chart/chart.css"],
    notes: [
      "No chart library: about 300 lines of SVG. chartGeometry() is exported for server rendering or static images.",
      "Width follows the container (ResizeObserver); height comes from the size or the height token.",
      "Metric cards and the Data Table's trend column use the sparkline size.",
    ],
  },
  props: [
    { name: "data", type: "ChartDatum[]", description: "Rows with a label and one number per series key." },
    { name: "series", type: "ChartSeries[]", description: "Which keys to draw, their labels, colours and dashes." },
    { name: "variant", type: '"line" | "area" | "bar"', default: '"line"', description: "How series are drawn." },
    { name: "size", type: '"spark" | "sm" | "md" | "lg"', default: '"md"', description: "Height preset; spark hides axes and grid." },
    { name: "status", type: '"ready" | "loading" | "empty"', default: '"ready"', description: "Skeleton or empty state." },
    { name: "curve", type: '"smooth" | "linear"', default: '"smooth"', description: "Monotone curve or straight segments." },
    { name: "formatValue", type: "(value: number) => string", description: "Axis and tooltip formatting." },
    { name: "title", type: "string", description: "Accessible summary; also the caption of the hidden data table." },
    { name: "activeIndex / onActiveIndexChange", type: "number | null", description: "Control the highlighted point, e.g. to sync two charts." },
    { name: "tokens", type: "Partial<ChartTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Line for trends, area when volume matters, bars for comparing periods or categories.", "Dash the comparison series so it reads as context."],
    avoid: ["More than three series in one chart.", "Axes that don't start at zero for bars."],
    accessibility: [
      "Each chart is role=\"img\" with a title, plus a visually hidden data table.",
      "Focus the chart and use ← → to move the tooltip; Escape hides it.",
      "Animations are skipped when reduced motion is on.",
    ],
  },
};
