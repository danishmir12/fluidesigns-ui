"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { ForecastDay, SpendDay, SpendForecastProps, SpendForecastSize, SpendForecastTokens, SpendForecastVariant, SpendForecastView } from "./types";
import "./spend-forecast.css";

export const SPEND_FORECAST_BASE_TOKENS: SpendForecastTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  chartHeight: 210,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e5e7ef",
  textColor: "#1a1d2b",
  mutedColor: "#686e82",
  accent: "#3b5bd9",
  overColor: "#bb3a34",
};

export const SPEND_FORECAST_SIZES: Record<SpendForecastSize, Partial<SpendForecastTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, chartHeight: 160 },
  md: { fontSize: 13, padding: 18, radius: 14, chartHeight: 210 },
  lg: { fontSize: 14, padding: 24, radius: 16, chartHeight: 270 },
};

export const SPEND_FORECAST_VARIANTS: Record<SpendForecastVariant, { label: string; description: string }> = {
  chart: { label: "Chart", description: "The month so far and where it is heading" },
  tile: { label: "Tile", description: "A number and a small line, for a row of figures" },
  inline: { label: "Inline", description: "One line, for a list or a table cell" },
};

export function resolveSpendForecastTokens(size: SpendForecastSize = "md", overrides?: Partial<SpendForecastTokens>): SpendForecastTokens {
  return { ...SPEND_FORECAST_BASE_TOKENS, ...SPEND_FORECAST_SIZES[size], ...overrides };
}

export function spendForecastTokensToStyle(t: Partial<SpendForecastTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdusf-radius": px(t.radius),
    "--fdusf-pad": px(t.padding),
    "--fdusf-font": px(t.fontSize),
    "--fdusf-chart-h": px(t.chartHeight),
    "--fdusf-bg": t.background,
    "--fdusf-surface": t.surface,
    "--fdusf-border": t.borderColor,
    "--fdusf-text": t.textColor,
    "--fdusf-muted": t.mutedColor,
    "--fdusf-accent": t.accent,
    "--fdusf-over": t.overColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayText = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const isWeekend = (iso: string) => [0, 6].includes(new Date(iso).getUTCDay());
const median = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Expected spend for each day after the last one, up to `end`. Uses the middle
 * weekday and the middle weekend day of the last two weeks, so one bad day
 * does not bend the line. The range covers the usual spread between days and
 * how sure the middle itself is, so it starts wide and narrows as days come in.
 */
export function forecastSpend(days: SpendDay[], end: string): ForecastDay[] {
  if (!days.length) return [];
  const recent = days.slice(-14);
  const usual = (weekend: boolean) => {
    const same = recent.filter((d) => isWeekend(d.date) === weekend).map((d) => d.amount);
    const mid = median(same.length ? same : recent.map((d) => d.amount));
    // Never trust days to differ by less than a tenth; with none to go on, allow a third.
    const spread = same.length ? Math.max(1.4826 * median(same.map((a) => Math.abs(a - mid))), mid / 10) : mid / 3;
    return { mid, spread, unsure: spread / Math.sqrt(same.length || 1) };
  };
  const kinds = { week: usual(false), weekend: usual(true) };
  let total = days.reduce((a, d) => a + d.amount, 0);
  let variance = 0;
  const drift = { week: 0, weekend: 0 };
  const out: ForecastDay[] = [];
  for (let at = Date.parse(days[days.length - 1].date) + DAY; at <= Date.parse(end); at += DAY) {
    const date = new Date(at).toISOString().slice(0, 10);
    const kind = isWeekend(date) ? "weekend" : "week";
    const { mid, spread, unsure } = kinds[kind];
    total += mid;
    variance += spread ** 2;
    drift[kind] += unsure;
    const range = 1.96 * Math.sqrt(variance + drift.week ** 2 + drift.weekend ** 2);
    const spent = total - out.reduce((a, d) => a + d.amount, 0) - mid;
    out.push({ date, amount: Math.round(mid), total: Math.round(total), low: Math.round(Math.max(spent, total - range)), high: Math.round(total + range) });
  }
  return out;
}

/** Round axis steps from 0 to just past `n`, five at most. */
function axis(n: number) {
  const raw = Math.max(n, 1) / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.ceil(Math.max(n, 1) / step) + 1 }, (_, k) => k * step);
}

export function SpendForecast({
  days,
  end,
  forecast,
  previous,
  previousLabel = "Last month",
  limit,
  title = "This month",
  defaultView = "total",
  onPickDay,
  currency = "USD",
  variant = "chart",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SpendForecastProps) {
  const t = resolveSpendForecastTokens(size, tokens);
  const [view, setView] = useState<SpendForecastView>(defaultView);
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  // Written out by hand: browsers and Node disagree on compact currency, which breaks hydration.
  const compact = (n: number) => {
    const [by, unit] = n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
    return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(n / by) + unit;
  };
  const root = {
    className: className ? `fdusf ${className}` : "fdusf",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: spendForecastTokensToStyle(t),
  };

  if (status === "loading" || !days.length) {
    return (
      <div {...root} aria-busy={status === "loading"} aria-label={title}>
        {variant !== "inline" && <h3>{title}</h3>}
        {status === "loading" ? <div className="fdusf-skeleton" /> : <p className="fdusf-empty">Nothing spent yet. A forecast appears after the first few days.</p>}
      </div>
    );
  }

  const ahead = forecast ?? forecastSpend(days, end);
  const totals = days.map((_, i) => days.slice(0, i + 1).reduce((a, d) => a + d.amount, 0));
  const spent = totals[totals.length - 1];
  const last = ahead[ahead.length - 1];
  const expected = last ? last.total : spent;
  const n = days.length + ahead.length;
  const over = limit != null && expected > limit;
  const before = previous?.map((_, i) => previous.slice(0, i + 1).reduce((a, b) => a + b, 0)).slice(0, n);

  // One list for both halves: what happened, then what is expected.
  const all = [
    ...days.map((d, i) => ({ date: d.date, amount: d.amount, total: totals[i], note: d.note, expected: false })),
    ...ahead.map((d) => ({ date: d.date, amount: d.amount, total: d.total, note: undefined, expected: true })),
  ];
  const daily = view === "daily" && variant === "chart";
  const ticks = axis(daily ? Math.max(...all.map((d) => d.amount), ...(previous ?? [])) : Math.max(last?.high ?? spent, limit ?? 0, ...(before ?? [])));
  const max = ticks[ticks.length - 1];
  const x = (i: number) => (daily ? ((i + 0.5) / n) * 100 : n === 1 ? 0 : (i / (n - 1)) * 100);
  const y = (v: number) => 100 - (v / max) * 100;
  const line = (list: { i: number; v: number }[]) => list.map((p, k) => `${k ? "L" : "M"} ${x(p.i).toFixed(2)} ${y(p.v).toFixed(2)}`).join(" ");
  const now = days.length - 1;
  const actual = line(totals.map((v, i) => ({ i, v })));
  const next = line([{ i: now, v: spent }, ...ahead.map((d, k) => ({ i: now + 1 + k, v: d.total }))]);
  const fan = ahead.length
    ? `${line([{ i: now, v: spent }, ...ahead.map((d, k) => ({ i: now + 1 + k, v: d.high }))])} ${line([...ahead.map((d, k) => ({ i: now + 1 + k, v: d.low })).reverse(), { i: now, v: spent }]).replace("M", "L")} Z`
    : "";

  const plot = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path className="fdusf-area" d={`${actual} L ${x(now)} 100 L ${x(0)} 100 Z`} />
      {fan && <path className="fdusf-fan" d={fan} />}
      {before && variant === "chart" && <path className="fdusf-before" d={line(before.map((v, i) => ({ i, v })))} />}
      {ahead.length > 0 && <path className="fdusf-next" d={next} />}
      <path className="fdusf-line" d={actual} />
    </svg>
  );

  const summary = (
    <>
      {last ? `${money(last.low)} to ${money(last.high)}` : "Month closed"}
      {limit != null && (
        <>
          {", "}
          <span data-over={over || undefined}>
            {money(Math.abs(expected - limit))} {over ? "over" : "under"} the limit
          </span>
        </>
      )}
    </>
  );

  if (variant === "inline") {
    return (
      <span {...root} aria-label={title}>
        <span className="fdusf-spark">{plot}</span>
        <strong>{money(expected)}</strong>
        <span className="fdusf-note" data-over={over || undefined}>
          {limit == null ? `expected by ${dayText(end)}` : `${money(Math.abs(expected - limit))} ${over ? "over" : "under"}`}
        </span>
      </span>
    );
  }
  if (variant === "tile") {
    return (
      <section {...root} aria-label={title}>
        <h3>{title}</h3>
        <p className="fdusf-figure">
          <strong>{money(expected)}</strong>
          <span>by {dayText(end)}</span>
        </p>
        <p className="fdusf-sub">{summary}</p>
        <div className="fdusf-spark">{plot}</div>
      </section>
    );
  }

  const shown = hover ?? picked;
  const focus = shown === null ? null : all[shown];
  const pick = (i: number | null) => {
    setPicked(i);
    onPickDay?.(i === null ? null : all[i].date);
  };
  const fromPointer = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    const p = (e.clientX - box.left) / box.width;
    return Math.max(0, Math.min(n - 1, daily ? Math.floor(p * n) : Math.round(p * (n - 1))));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return pick(null);
    const from = picked ?? now;
    const to = { ArrowRight: from + 1, ArrowUp: from + 1, ArrowLeft: from - 1, ArrowDown: from - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(Math.max(0, Math.min(n - 1, to)));
  };
  const said = all[shown ?? now];
  // First, middle, today and last day, dropping any that would touch today.
  const dates = [...new Set([0, Math.round((n - 1) / 3), now, n - 1])].filter((i) => i === now || Math.abs(i - now) > n / 12);

  return (
    <section {...root} aria-label={title}>
      <header className="fdusf-head">
        <div>
          <h3>{title}</h3>
          <p className="fdusf-figure">
            <strong>{money(expected)}</strong>
            <span>{last ? `expected by ${dayText(end)}` : "spent"}</span>
          </p>
          <p className="fdusf-sub">{summary}</p>
        </div>
        <div className="fdusf-views" role="group" aria-label="Show">
          <button type="button" aria-pressed={view === "total"} onClick={() => setView("total")}>
            Total
          </button>
          <button type="button" aria-pressed={view === "daily"} onClick={() => setView("daily")}>
            Per day
          </button>
        </div>
      </header>

      <div className="fdusf-chart">
        <div className="fdusf-scale" aria-hidden>
          {ticks.map((v) => (
            <span key={v} style={{ top: `${y(v)}%` }}>
              {compact(v)}
            </span>
          ))}
        </div>
        <div
          className="fdusf-plot"
          role="slider"
          tabIndex={0}
          aria-label={`${title}, by day`}
          aria-valuemin={0}
          aria-valuemax={n - 1}
          aria-valuenow={shown ?? now}
          aria-valuetext={`${dayText(said.date)}: ${money(said.amount)}${said.expected ? " expected" : ""}, ${money(said.total)} in total${said.note ? `. ${said.note}` : ""}`}
          onKeyDown={onKey}
          onPointerMove={(e) => setHover(fromPointer(e))}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            const i = fromPointer(e as unknown as PointerEvent);
            pick(i === picked ? null : i);
          }}
        >
          {ticks.map((v) => (
            <span key={v} className="fdusf-grid" style={{ top: `${y(v)}%` }} aria-hidden />
          ))}
          {daily ? (
            <div className="fdusf-bars" aria-hidden>
              {all.map((d, i) => (
                <span key={d.date} data-expected={d.expected || undefined} data-on={i === shown || undefined}>
                  <i style={{ height: `${(d.amount / max) * 100}%` }} />
                </span>
              ))}
            </div>
          ) : (
            plot
          )}
          {!daily && limit != null && (
            <span className="fdusf-limit" style={{ top: `${y(limit)}%` }} aria-hidden>
              <b>Limit {money(limit)}</b>
            </span>
          )}
          {!daily && <span className="fdusf-dot" style={{ left: `${x(now)}%`, top: `${y(spent)}%` }} aria-hidden />}
          {!daily && last && <span className="fdusf-dot" data-expected data-over={over || undefined} style={{ left: `${x(n - 1)}%`, top: `${y(last.total)}%` }} aria-hidden />}
          {all.map((d, i) => d.note && <span key={d.date} className="fdusf-flag" style={{ left: `${x(i)}%`, top: `${y(daily ? d.amount : d.total)}%` }} aria-hidden />)}
          {focus && shown !== null && (
            <>
              {!daily && <span className="fdusf-cross" style={{ left: `${x(shown)}%` }} aria-hidden />}
              {!daily && <span className="fdusf-dot" data-small data-expected={focus.expected || undefined} style={{ left: `${x(shown)}%`, top: `${y(focus.total)}%` }} aria-hidden />}
              <div className="fdusf-tip" data-side={x(shown) > 55 ? "left" : "right"} style={{ left: `${x(shown)}%` }}>
                <p>{dayText(focus.date)}</p>
                <p>
                  <strong>{money(focus.amount)}</strong> {focus.expected ? "expected" : "spent"}
                </p>
                <p>{money(focus.total)} in total</p>
                {focus.note && <p className="fdusf-why">{focus.note}</p>}
              </div>
            </>
          )}
        </div>
        <div className="fdusf-dates" aria-hidden>
          {dates.map((i) => (
            <span key={i} data-edge={i === 0 ? "start" : i === n - 1 ? "end" : undefined} style={{ left: `${x(i)}%` }}>
              {i === now ? "Today" : dayText(all[i].date)}
            </span>
          ))}
        </div>
      </div>

      <ul className="fdusf-legend">
        <li data-key="actual">Spent</li>
        {ahead.length > 0 && <li data-key="next">{daily ? "Expected" : "Expected, with range"}</li>}
        {before && !daily && <li data-key="before">{previousLabel}</li>}
        {all.some((d) => d.note) && <li data-key="flag">Unusual day</li>}
      </ul>
    </section>
  );
}
