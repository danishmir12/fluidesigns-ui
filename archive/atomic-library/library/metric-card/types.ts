import type { ReactNode } from "react";

/**
 * "inline": sparkline beside the value.
 * "stacked": chart across the bottom of the card.
 * "minimal": number and change only.
 */
export type MetricCardVariant = "inline" | "stacked" | "minimal";

export type MetricCardSize = "sm" | "md" | "lg";

export interface MetricDelta {
  /** Display value, e.g. "+12.4%". */
  value: string;
  /** Direction of the change. */
  trend: "up" | "down" | "flat";
  /** Which direction is good for this metric (churn: "down"). Default "up". */
  goodDirection?: "up" | "down";
}

export interface MetricCardTokens {
  padding: number;
  radius: number;
  /** Value size in px. */
  valueSize: number;
  background: string;
  borderColor: string;
  labelColor: string;
  valueColor: string;
  captionColor: string;
  /** Chart colour and focus ring. */
  accent: string;
  positive: string;
  negative: string;
}

export interface MetricCardProps {
  label: ReactNode;
  value: ReactNode;
  delta?: MetricDelta;
  /** Small text after the change, e.g. "vs last month". */
  caption?: ReactNode;
  /** Values for the chart, oldest first. */
  trend?: number[];
  /** Labels for the chart's tooltip, one per trend value. */
  trendLabels?: string[];
  chart?: "line" | "area" | "bar";
  /** Formats chart tooltip values. */
  formatValue?: (value: number) => string;
  icon?: ReactNode;
  variant?: MetricCardVariant;
  size?: MetricCardSize;
  loading?: boolean;
  /** Makes the whole card a button. */
  onClick?: () => void;
  tokens?: Partial<MetricCardTokens>;
  className?: string;
}
