"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { ChartCurve, ChartDatum, ChartProps, ChartSeries, ChartSize, ChartTokens, ChartVariant } from "./types";
import "./chart.css";

export const CHART_BASE_TOKENS: ChartTokens = {
  height: 220,
  strokeWidth: 2,
  fillOpacity: 0.18,
  barRadius: 4,
  barGap: 0.36,
  color1: "#2a4bd7",
  color2: "#14a38b",
  color3: "#e0922f",
  gridColor: "#eef0f3",
  axisColor: "#8a8f99",
  fontSize: 11.5,
  tooltipBackground: "#111318",
  tooltipText: "#ffffff",
};

export const CHART_SIZES: Record<ChartSize, Partial<ChartTokens>> = {
  spark: { height: 36, strokeWidth: 1.75 },
  sm: { height: 140, strokeWidth: 2 },
  md: { height: 220, strokeWidth: 2 },
  lg: { height: 300, strokeWidth: 2.25 },
};

export const CHART_VARIANTS: Record<ChartVariant, { label: string; description: string }> = {
  line: { label: "Line", description: "Trends over time" },
  area: { label: "Area", description: "Trends with volume" },
  bar: { label: "Bar", description: "Comparing categories or periods" },
};

export function resolveChartTokens(size: ChartSize = "md", overrides?: Partial<ChartTokens>): ChartTokens {
  return { ...CHART_BASE_TOKENS, ...CHART_SIZES[size], ...overrides };
}

export function chartTokensToStyle(t: Partial<ChartTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | number | undefined> = {
    "--fdchart-h": px(t.height),
    "--fdchart-grid": t.gridColor,
    "--fdchart-axis": t.axisColor,
    "--fdchart-fs": px(t.fontSize),
    "--fdchart-tip-bg": t.tooltipBackground,
    "--fdchart-tip-fg": t.tooltipText,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** 1234 → "1.2k", 2500000 → "2.5M". */
export function compactNumber(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${+(v / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${+(v / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${+(v / 1e3).toFixed(1)}k`;
  return `${+v.toFixed(2)}`;
}

function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}

/** Monotone cubic interpolation: smooth, but never overshoots the data. */
function smoothPath(pts: [number, number][]): string {
  if (pts.length < 3) return pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
  const n = pts.length;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  t[n - 1] = m[n - 2];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${pts[i][0] + h},${pts[i][1] + h * t[i]} ${pts[i + 1][0] - h},${pts[i + 1][1] - h * t[i + 1]} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export interface ChartGeometry {
  width: number;
  height: number;
  plot: { x: number; y: number; w: number; h: number };
  ticks: { y: number; label: string }[];
  xLabels: { x: number; label: string; anchor: "start" | "middle" | "end" }[];
  /** Centre x of each datum. */
  xs: number[];
  series: {
    key: string;
    label: string;
    color: string;
    dashed: boolean;
    line: string;
    area: string;
    ys: number[];
    bars: { x: number; y: number; w: number; h: number }[];
  }[];
}

/**
 * Pure layout: every coordinate the chart draws. Exported so static exports
 * (HTML, server rendering) draw exactly what the component draws.
 */
export function chartGeometry(opts: {
  data: ChartDatum[];
  series: ChartSeries[];
  variant: ChartVariant;
  width: number;
  tokens: ChartTokens;
  showAxis: boolean;
  curve?: ChartCurve;
  formatValue?: (v: number) => string;
}): ChartGeometry {
  const { data, series, variant, width, tokens: t, showAxis, curve = "smooth", formatValue = compactNumber } = opts;
  const height = t.height;
  const values = data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0));
  // Axis charts and bars start at zero. Axis-less lines (sparklines) fit the
  // data's own range, so small changes stay visible.
  const fit = !showAxis && variant !== "bar" && values.length > 0;
  const dataMax = Math.max(...values, fit ? -Infinity : 0);
  const dataMin = Math.min(...values, fit ? Infinity : 0);
  const pad = fit ? (dataMax - dataMin || Math.abs(dataMax) || 1) * 0.08 : 0;
  const max = dataMax + pad;
  const min = dataMin - pad;
  const step = niceStep((max - min) / 4 || 1);
  const top = fit ? max : Math.ceil(max / step) * step || step;
  const bottom = fit ? min : Math.floor(min / step) * step;
  const tickValues: number[] = [];
  for (let v = bottom; v <= top + step / 2; v += step) tickValues.push(v);
  const gutter = showAxis ? Math.max(...tickValues.map((v) => formatValue(v).length)) * t.fontSize * 0.62 + 10 : 0;
  const strokePad = variant === "bar" ? 0 : t.strokeWidth + 2;
  const plot = {
    x: gutter + (showAxis ? 0 : strokePad),
    y: showAxis ? 8 : strokePad,
    w: Math.max(10, width - gutter - (showAxis ? 4 : strokePad * 2)),
    h: Math.max(10, height - (showAxis ? 8 + t.fontSize + 12 : strokePad * 2)),
  };
  const yOf = (v: number) => r1(plot.y + plot.h - ((v - bottom) / (top - bottom)) * plot.h);
  const n = data.length;
  const slot = plot.w / Math.max(1, n);
  const xs = data.map((_, i) => r1(variant === "bar" ? plot.x + slot * (i + 0.5) : plot.x + (n === 1 ? plot.w / 2 : (plot.w * i) / (n - 1))));
  const palette = [t.color1, t.color2, t.color3];
  const groupW = slot * (1 - t.barGap);
  const barW = groupW / Math.max(1, series.length);
  const zeroY = yOf(Math.max(0, bottom));

  const out = series.map((s, si) => {
    const ys = data.map((d) => yOf(Number(d[s.key]) || 0));
    const pts = xs.map((x, i) => [x, ys[i]] as [number, number]);
    const line = curve === "smooth" ? smoothPath(pts) : pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
    const area = n ? `${line}L${xs[n - 1]},${zeroY}L${xs[0]},${zeroY}Z` : "";
    const bars = data.map((_, i) => {
      const x = r1(xs[i] - groupW / 2 + si * barW + (series.length > 1 ? 1 : 0));
      const y = Math.min(ys[i], zeroY);
      return { x, y, w: r1(Math.max(1, barW - (series.length > 1 ? 2 : 0))), h: r1(Math.max(1, Math.abs(zeroY - ys[i]))) };
    });
    return { key: s.key, label: s.label, color: s.color ?? palette[si % palette.length], dashed: !!s.dashed, line, area, ys, bars };
  });

  // Thin x labels so they never overlap.
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plot.w / 56))));
  const xLabels = showAxis
    ? data
        .map((d, i) => ({ i, label: String(d.label) }))
        .filter(({ i }) => i % every === 0 || (variant !== "bar" && i === n - 1 && (n - 1) % every >= every / 2))
        .map(({ i, label }) => ({
          x: xs[i],
          label,
          anchor: (variant === "bar" ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle") as "start" | "middle" | "end",
        }))
    : [];

  return {
    width,
    height,
    plot,
    ticks: showAxis ? tickValues.map((v) => ({ y: yOf(v), label: formatValue(v) })) : [],
    xLabels,
    xs,
    series: out,
  };
}

export function Chart({
  data,
  series,
  variant = "line",
  size = "md",
  status = "ready",
  curve = "smooth",
  showGrid,
  showAxis,
  showTooltip = true,
  formatValue = compactNumber,
  activeIndex,
  onActiveIndexChange,
  title,
  emptyLabel = "No data for this period yet",
  tokens,
  className,
}: ChartProps) {
  const t = resolveChartTokens(size, tokens);
  const spark = size === "spark";
  const axis = showAxis ?? !spark;
  const grid = showGrid ?? !spark;
  const uid = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(spark ? 120 : 560);
  const [hover, setHover] = useState<number | null>(null);
  const active = activeIndex !== undefined ? activeIndex : hover;
  const setActive = (i: number | null) => {
    setHover(i);
    onActiveIndexChange?.(i);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(40, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const g = chartGeometry({ data, series, variant, width, tokens: t, showAxis: axis, curve, formatValue });
  const ready = status === "ready" && data.length > 0;

  const indexAt = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return null;
    const x = clientX - box.left;
    let best = 0;
    for (let i = 1; i < g.xs.length; i++) if (Math.abs(g.xs[i] - x) < Math.abs(g.xs[best] - x)) best = i;
    return best;
  };
  const onKey = (e: KeyboardEvent) => {
    if (!data.length) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const cur = active ?? (e.key === "ArrowRight" ? -1 : data.length);
      setActive(Math.min(data.length - 1, Math.max(0, cur + (e.key === "ArrowRight" ? 1 : -1))));
    } else if (e.key === "Escape") setActive(null);
  };

  const tipLeft = active != null ? Math.min(Math.max(g.xs[active], 70), width - 70) : 0;
  const tipTop = active != null ? Math.max(0, Math.min(...g.series.map((s) => s.ys[active])) - 12) : 0;

  return (
    <div
      ref={ref}
      className={className ? `fdchart ${className}` : "fdchart"}
      data-variant={variant}
      data-size={size}
      data-status={ready ? "ready" : status === "loading" ? "loading" : "empty"}
      style={{ ...chartTokensToStyle(t) }}
    >
      {status === "loading" ? (
        <div className="fdchart-skeleton" role="status" aria-label={`Loading ${title}`} />
      ) : !ready ? (
        <div className="fdchart-empty" role="status">
          {!spark && <span>{emptyLabel}</span>}
        </div>
      ) : (
        <>
          <svg
            className="fdchart-svg"
            width={width}
            height={g.height}
            viewBox={`0 0 ${width} ${g.height}`}
            role="img"
            aria-label={title}
            tabIndex={showTooltip ? 0 : undefined}
            onKeyDown={showTooltip ? onKey : undefined}
            onPointerMove={showTooltip ? (e) => setActive(indexAt(e.clientX)) : undefined}
            onPointerLeave={showTooltip ? () => setActive(null) : undefined}
            onBlur={() => setActive(null)}
          >
            <defs>
              {g.series.map((s) => (
                <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={t.fillOpacity} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {grid &&
              (g.ticks.length ? g.ticks : [{ y: g.plot.y + g.plot.h, label: "" }]).map((tk) => (
                <line key={tk.y} className="fdchart-grid" x1={g.plot.x} x2={g.plot.x + g.plot.w} y1={tk.y} y2={tk.y} />
              ))}
            {axis &&
              g.ticks.map((tk) => (
                <text key={`t${tk.y}`} className="fdchart-tick" x={g.plot.x - 8} y={tk.y} textAnchor="end" dominantBaseline="middle">
                  {tk.label}
                </text>
              ))}
            {axis &&
              g.xLabels.map((l) => (
                <text key={`x${l.x}`} className="fdchart-tick" x={l.x} y={g.height - 2} textAnchor={l.anchor}>
                  {l.label}
                </text>
              ))}
            {active != null && variant !== "bar" && (
              <line className="fdchart-cursor" x1={g.xs[active]} x2={g.xs[active]} y1={g.plot.y} y2={g.plot.y + g.plot.h} />
            )}
            {active != null && variant === "bar" && (
              <rect
                className="fdchart-band"
                x={g.xs[active] - g.plot.w / data.length / 2}
                y={g.plot.y}
                width={g.plot.w / data.length}
                height={g.plot.h}
                rx={4}
              />
            )}
            {g.series.map((s) =>
              variant === "bar" ? (
                <g key={s.key} className="fdchart-bars" fill={s.color}>
                  {s.bars.map((b, i) => (
                    <rect
                      key={i}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={Math.min(t.barRadius, b.w / 2, b.h)}
                      opacity={active == null || active === i ? 1 : 0.45}
                    />
                  ))}
                </g>
              ) : (
                <g key={s.key}>
                  {variant === "area" && <path className="fdchart-area" d={s.area} fill={`url(#${uid}-${s.key})`} />}
                  <path
                    className="fdchart-line"
                    d={s.line}
                    pathLength={s.dashed ? undefined : 1}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={t.strokeWidth}
                    strokeDasharray={s.dashed ? `${t.strokeWidth * 2} ${t.strokeWidth * 2.5}` : undefined}
                    data-dashed={s.dashed || undefined}
                  />
                  {active != null && (
                    <circle className="fdchart-dot" cx={g.xs[active]} cy={s.ys[active]} r={spark ? 2.75 : 4} fill={s.color} />
                  )}
                </g>
              ),
            )}
          </svg>
          {showTooltip && active != null && (
            <div className="fdchart-tip" style={{ left: tipLeft, top: spark ? -8 : tipTop }} aria-hidden>
              <div className="fdchart-tip-label">{String(data[active].label)}</div>
              {g.series.map((s) => (
                <div key={s.key} className="fdchart-tip-row">
                  <span className="fdchart-tip-swatch" style={{ background: s.color }} />
                  <span className="fdchart-tip-name">{s.label}</span>
                  <span className="fdchart-tip-value">{formatValue(Number(data[active][s.key]) || 0)}</span>
                </div>
              ))}
            </div>
          )}
          <table className="fdchart-sr">
            <caption>{title}</caption>
            <thead>
              <tr>
                <th scope="col">Label</th>
                {series.map((s) => (
                  <th key={s.key} scope="col">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={i}>
                  <th scope="row">{String(d.label)}</th>
                  {series.map((s) => (
                    <td key={s.key}>{formatValue(Number(d[s.key]) || 0)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
