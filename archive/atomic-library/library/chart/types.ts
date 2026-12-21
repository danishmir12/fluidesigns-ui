/** How the series are drawn. Independent of size and state. */
export type ChartVariant = "line" | "area" | "bar";

/** "spark" is an inline trend with no axes; the others are full charts. */
export type ChartSize = "spark" | "sm" | "md" | "lg";

export type ChartStatus = "ready" | "loading" | "empty";

export type ChartCurve = "smooth" | "linear";

/** One row of data: a label for the x axis plus one number per series key. */
export type ChartDatum = { label: string } & Record<string, string | number>;

export interface ChartSeries {
  /** Key of the value in each datum. */
  key: string;
  label: string;
  /** Overrides the palette colour for this series. */
  color?: string;
  /** Draws the line dashed, e.g. for a comparison period. */
  dashed?: boolean;
}

export interface ChartTokens {
  /** Height in px. */
  height: number;
  strokeWidth: number;
  /** Area fill opacity at the top of the gradient, 0–1. */
  fillOpacity: number;
  barRadius: number;
  /** Space between bar groups, as a share of each slot (0–0.8). */
  barGap: number;
  /** Series colours, in order. */
  color1: string;
  color2: string;
  color3: string;
  gridColor: string;
  axisColor: string;
  fontSize: number;
  tooltipBackground: string;
  tooltipText: string;
}

export interface ChartProps {
  data: ChartDatum[];
  series: ChartSeries[];
  variant?: ChartVariant;
  size?: ChartSize;
  status?: ChartStatus;
  curve?: ChartCurve;
  /** Horizontal grid lines. Default true except for spark. */
  showGrid?: boolean;
  /** Axis labels. Default true except for spark. */
  showAxis?: boolean;
  /** Hover / keyboard tooltip. Default true. */
  showTooltip?: boolean;
  /** Formats values on the axis and in the tooltip. */
  formatValue?: (value: number) => string;
  /** Highlights a point as if hovered (controlled). */
  activeIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Accessible summary, e.g. "Revenue by month, Jan to Dec 2026". */
  title: string;
  emptyLabel?: string;
  tokens?: Partial<ChartTokens>;
  className?: string;
}
