"use client";

import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { Chart } from "../chart/chart";
import type { MetricCardProps, MetricCardSize, MetricCardTokens, MetricCardVariant } from "./types";
import "./metric-card.css";

export const METRIC_CARD_BASE_TOKENS: MetricCardTokens = {
  padding: 18,
  radius: 12,
  valueSize: 26,
  background: "#ffffff",
  borderColor: "#e9e9eb",
  labelColor: "#535862",
  valueColor: "#181d27",
  captionColor: "#8a8f99",
  accent: "#2a4bd7",
  positive: "#157f3d",
  negative: "#c4302b",
};

export const METRIC_CARD_SIZES: Record<MetricCardSize, Partial<MetricCardTokens>> = {
  sm: { padding: 14, valueSize: 20 },
  md: { padding: 18, valueSize: 26 },
  lg: { padding: 22, valueSize: 32 },
};

export const METRIC_CARD_VARIANTS: Record<MetricCardVariant, { label: string; description: string }> = {
  inline: { label: "Inline", description: "Sparkline beside the value" },
  stacked: { label: "Stacked", description: "Chart across the bottom" },
  minimal: { label: "Minimal", description: "Number and change only" },
};

export function resolveMetricCardTokens(size: MetricCardSize = "md", overrides?: Partial<MetricCardTokens>): MetricCardTokens {
  return { ...METRIC_CARD_BASE_TOKENS, ...METRIC_CARD_SIZES[size], ...overrides };
}

export function metricCardTokensToStyle(t: Partial<MetricCardTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdmc-pad": px(t.padding),
    "--fdmc-radius": px(t.radius),
    "--fdmc-value-size": px(t.valueSize),
    "--fdmc-bg": t.background,
    "--fdmc-border": t.borderColor,
    "--fdmc-label": t.labelColor,
    "--fdmc-value": t.valueColor,
    "--fdmc-caption": t.captionColor,
    "--fdmc-accent": t.accent,
    "--fdmc-positive": t.positive,
    "--fdmc-negative": t.negative,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function MetricCard({
  label,
  value,
  delta,
  caption,
  trend,
  trendLabels,
  chart = "line",
  formatValue,
  icon,
  variant = "inline",
  size = "md",
  loading = false,
  onClick,
  tokens,
  className,
}: MetricCardProps) {
  const t = resolveMetricCardTokens(size, tokens);
  const good = delta && delta.trend !== "flat" ? delta.trend === (delta.goodDirection ?? "up") : null;
  const tone = good === null ? "neutral" : good ? "positive" : "negative";
  const chartColor = tone === "negative" ? t.negative : t.accent;
  const data = (trend ?? []).map((v, i) => ({ label: trendLabels?.[i] ?? `${i + 1}`, value: v }));
  const showChart = variant !== "minimal" && data.length > 1;
  const Icon = delta?.trend === "up" ? ArrowUpRight : delta?.trend === "down" ? ArrowDownRight : ArrowRight;
  // Typed as "button" so both elements accept the same props; `type` is ignored on <article>.
  const Root = (onClick ? "button" : "article") as "button";

  const chartEl = showChart && (
    <div className="fdmc-chart">
      <Chart
        data={data}
        series={[{ key: "value", label: typeof label === "string" ? label : "Value", color: chartColor }]}
        variant={variant === "stacked" && chart === "line" ? "area" : chart}
        size="spark"
        status={loading ? "loading" : "ready"}
        formatValue={formatValue}
        title={typeof label === "string" ? `${label} trend` : "Trend"}
        tokens={variant === "stacked" ? { height: size === "lg" ? 72 : size === "sm" ? 44 : 56, fillOpacity: 0.16 } : { height: size === "lg" ? 44 : size === "sm" ? 30 : 36 }}
      />
    </div>
  );

  return (
    <Root
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={className ? `fdmc ${className}` : "fdmc"}
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      style={metricCardTokensToStyle(t)}
    >
      <div className="fdmc-head">
        {icon && <span className="fdmc-icon">{icon}</span>}
        <span className="fdmc-label">{label}</span>
      </div>
      <div className="fdmc-body">
        <div className="fdmc-figures">
          <div className="fdmc-value">{loading ? <span className="fdmc-skeleton" /> : value}</div>
          {(delta || caption) && (
            <div className="fdmc-meta">
              {delta && !loading && (
                <span className="fdmc-delta" data-tone={tone}>
                  <Icon aria-hidden />
                  {delta.value}
                </span>
              )}
              {caption && !loading && <span className="fdmc-caption">{caption}</span>}
              {loading && <span className="fdmc-skeleton fdmc-skeleton--meta" />}
            </div>
          )}
        </div>
        {variant === "inline" && chartEl}
      </div>
      {variant === "stacked" && chartEl}
    </Root>
  );
}
