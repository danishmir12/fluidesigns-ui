"use client";

import { useState, type CSSProperties } from "react";
import { Minus, Plus } from "lucide-react";
import type { RunMeterItem, RunMeterProps, RunMeterSize, RunMeterTokens, RunMeterVariant } from "./types";
import "./run-meter.css";

export const RUN_METER_BASE_TOKENS: RunMeterTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  barHeight: 14,
  background: "#ffffff",
  surface: "#f5f7fc",
  borderColor: "#e4e7f0",
  textColor: "#1b1f2a",
  mutedColor: "#646b7d",
  timeColor: "#3350c8",
  costColor: "#14806f",
  limitColor: "#a8560c",
};

export const RUN_METER_SIZES: Record<RunMeterSize, Partial<RunMeterTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, barHeight: 11 },
  md: { fontSize: 13, padding: 18, radius: 14, barHeight: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16, barHeight: 18 },
};

export const RUN_METER_VARIANTS: Record<RunMeterVariant, { label: string; description: string }> = {
  ribbon: { label: "Ribbon", description: "Time above, cost below, joined step by step" },
  receipt: { label: "Receipt", description: "An itemised slip, for a finished run" },
  line: { label: "Line", description: "One row, for a header" },
};

export function resolveRunMeterTokens(size: RunMeterSize = "md", overrides?: Partial<RunMeterTokens>): RunMeterTokens {
  return { ...RUN_METER_BASE_TOKENS, ...RUN_METER_SIZES[size], ...overrides };
}

export function runMeterTokensToStyle(t: Partial<RunMeterTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdrm-radius": px(t.radius),
    "--fdrm-pad": px(t.padding),
    "--fdrm-font": px(t.fontSize),
    "--fdrm-bar": px(t.barHeight),
    "--fdrm-bg": t.background,
    "--fdrm-surface": t.surface,
    "--fdrm-border": t.borderColor,
    "--fdrm-text": t.textColor,
    "--fdrm-muted": t.mutedColor,
    "--fdrm-time": t.timeColor,
    "--fdrm-cost": t.costColor,
    "--fdrm-limit": t.limitColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const time = (s: number) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`);
const cents = (n: number) => Math.round(n * 100) / 100;

/** Start and width of each step along a bar, in percent. A small floor keeps every step reachable. */
function spans(values: number[]) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const floored = values.map((v) => Math.max(v / total, 0.018));
  const sum = floored.reduce((a, b) => a + b, 0) || 1;
  const widths = floored.map((w) => (w / sum) * 100);
  return widths.map((w, i) => ({ x: widths.slice(0, i).reduce((a, b) => a + b, 0), w }));
}

export function RunMeter({
  items,
  title = "Time and cost",
  currency = "$",
  limit,
  onLimitChange,
  limitStep = 0.25,
  compare,
  activeId,
  onActiveChange,
  reference,
  variant = "ribbon",
  size = "md",
  status = "ready",
  tokens,
  className,
}: RunMeterProps) {
  const t = resolveRunMeterTokens(size, tokens);
  const [hovered, setHovered] = useState<string | null>(null);
  const [own, setOwn] = useState<string | null>(null);
  const picked = activeId === undefined ? own : activeId;
  const used = items.filter((i) => i.seconds > 0 || i.cost > 0);
  const active = used.find((i) => i.id === hovered) ?? used.find((i) => i.id === picked);
  const seconds = used.reduce((a, i) => a + i.seconds, 0);
  const cost = cents(used.reduce((a, i) => a + i.cost, 0));
  const money = (n: number) => `${currency}${n.toFixed(2)}`;
  const near = limit === undefined ? "ok" : cost >= limit ? "reached" : cost >= limit * 0.8 ? "near" : "ok";

  const pick = (i: RunMeterItem) => {
    const next = picked === i.id ? null : i.id;
    if (activeId === undefined) setOwn(next);
    onActiveChange?.(next);
  };

  const root = {
    className: className ? `fdrm ${className}` : "fdrm",
    "data-variant": variant,
    "data-size": size,
    "data-limit": near,
    style: runMeterTokensToStyle(t),
  };

  if (status === "loading") {
    return (
      <section {...root} aria-busy aria-label={title}>
        <div className="fdrm-skeleton">
          <span style={{ width: "46%" }} />
          <span />
        </div>
      </section>
    );
  }

  const limitRow = limit !== undefined && (
    <div className="fdrm-limit">
      <span className="fdrm-limit-words" role="status">
        {near === "reached" ? <strong>Limit reached</strong> : near === "near" ? <strong>Close to the limit</strong> : "Pauses at"}
      </span>
      {onLimitChange ? (
        <span className="fdrm-stepper" role="group" aria-label="Cost limit">
          <button type="button" aria-label="Lower the limit" disabled={cents(limit - limitStep) <= 0} onClick={() => onLimitChange(cents(limit - limitStep))}>
            <Minus aria-hidden />
          </button>
          <output>{money(limit)}</output>
          <button type="button" aria-label="Raise the limit" onClick={() => onLimitChange(cents(limit + limitStep))}>
            <Plus aria-hidden />
          </button>
        </span>
      ) : (
        <strong>{money(limit)}</strong>
      )}
    </div>
  );

  if (variant === "line") {
    return (
      <section {...root} aria-label={title}>
        <span className="fdrm-line-figure">
          <strong>{time(seconds)}</strong>
        </span>
        <span className="fdrm-line-figure">
          <strong>{money(cost)}</strong>
          {limit !== undefined && (
            <>
              <span className="fdrm-gauge" aria-hidden>
                <i style={{ width: `${Math.min(100, (cost / limit) * 100)}%` }} />
              </span>
              <span>of {money(limit)}</span>
            </>
          )}
        </span>
      </section>
    );
  }

  if (variant === "receipt") {
    return (
      <section {...root} aria-label={title}>
        <div className="fdrm-slip">
          <header>
            <h3>{title}</h3>
            {reference && <p>{reference}</p>}
          </header>
          {used.length ? (
            <ol>
              {used.map((i) => (
                <li key={i.id}>
                  <button type="button" aria-pressed={active?.id === i.id} onClick={() => pick(i)}>
                    <span>
                      {i.label}
                      {i.doneBy && <small>{i.doneBy}</small>}
                    </span>
                    <span>{time(i.seconds)}</span>
                    <span>{money(i.cost)}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="fdrm-empty">Nothing used yet.</p>
          )}
          <div className="fdrm-total">
            <strong>Total</strong>
            <span>{time(seconds)}</span>
            <strong>{money(cost)}</strong>
          </div>
          {compare && <p className="fdrm-compare">{compare}</p>}
          {limitRow}
        </div>
      </section>
    );
  }

  const top = spans(used.map((i) => i.seconds));
  const bottom = spans(used.map((i) => i.cost));
  const state = (i: RunMeterItem) => (active ? (active.id === i.id ? "on" : "off") : undefined);
  const bar = (kind: "time" | "cost") => (
    <div className="fdrm-bar" data-kind={kind}>
      {used.map((i, n) => {
        const s = (kind === "time" ? top : bottom)[n];
        return (
          <button
            key={i.id}
            type="button"
            style={{ width: `${s.w}%` }}
            data-state={state(i)}
            // The time bar carries the names; the cost bar repeats the same steps for the pointer.
            tabIndex={kind === "time" ? 0 : -1}
            aria-hidden={kind === "cost" || undefined}
            aria-pressed={kind === "time" ? picked === i.id : undefined}
            aria-label={kind === "time" ? `${i.label}: ${time(i.seconds)}, ${money(i.cost)}` : undefined}
            onPointerEnter={() => setHovered(i.id)}
            onFocus={() => setHovered(i.id)}
            onBlur={() => setHovered(null)}
            onClick={() => pick(i)}
          />
        );
      })}
    </div>
  );

  return (
    <section {...root} aria-label={title}>
      <header className="fdrm-head">
        <h3>{title}</h3>
        {compare && <p>{compare}</p>}
      </header>
      {used.length ? (
        <div className="fdrm-chart" onPointerLeave={() => setHovered(null)}>
          <div className="fdrm-figure" data-kind="time">
            <strong>{time(active ? active.seconds : seconds)}</strong>
            <span>{active ? active.label : "so far"}</span>
          </div>
          {bar("time")}
          <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden>
            {used.map((i, n) => {
              const a = top[n];
              const b = bottom[n];
              return <path key={i.id} data-state={state(i)} d={`M${a.x} 0H${a.x + a.w}C${a.x + a.w} 16 ${b.x + b.w} 14 ${b.x + b.w} 30H${b.x}C${b.x} 14 ${a.x} 16 ${a.x} 0Z`} />;
            })}
          </svg>
          {bar("cost")}
          <div className="fdrm-figure" data-kind="cost">
            <strong>{money(active ? active.cost : cost)}</strong>
            <span>{active ? `${Math.round((active.cost / (cost || 1)) * 100)}% of the cost, ${Math.round((active.seconds / (seconds || 1)) * 100)}% of the time` : "so far"}</span>
          </div>
        </div>
      ) : (
        <p className="fdrm-empty">Nothing used yet.</p>
      )}
      {limitRow}
    </section>
  );
}
