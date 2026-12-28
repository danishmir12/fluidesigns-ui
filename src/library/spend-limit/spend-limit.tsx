"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import type { LimitAction, SpendLimitProps, SpendLimitSize, SpendLimitTokens, SpendLimitVariant } from "./types";
import "./spend-limit.css";

export const SPEND_LIMIT_BASE_TOKENS: SpendLimitTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  trackHeight: 14,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e5e7ef",
  textColor: "#1a1d2b",
  mutedColor: "#686e82",
  accent: "#3b5bd9",
  warnColor: "#a85a08",
  overColor: "#bb3a34",
};

export const SPEND_LIMIT_SIZES: Record<SpendLimitSize, Partial<SpendLimitTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, trackHeight: 11 },
  md: { fontSize: 13, padding: 18, radius: 14, trackHeight: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16, trackHeight: 18 },
};

export const SPEND_LIMIT_VARIANTS: Record<SpendLimitVariant, { label: string; description: string }> = {
  meter: { label: "Meter", description: "Full card with a limit you can drag" },
  dial: { label: "Dial", description: "A half circle for a dashboard corner" },
  strip: { label: "Strip", description: "One line for the top of a page" },
};

export function resolveSpendLimitTokens(size: SpendLimitSize = "md", overrides?: Partial<SpendLimitTokens>): SpendLimitTokens {
  return { ...SPEND_LIMIT_BASE_TOKENS, ...SPEND_LIMIT_SIZES[size], ...overrides };
}

export function spendLimitTokensToStyle(t: Partial<SpendLimitTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdul-radius": px(t.radius),
    "--fdul-pad": px(t.padding),
    "--fdul-font": px(t.fontSize),
    "--fdul-track": px(t.trackHeight),
    "--fdul-bg": t.background,
    "--fdul-surface": t.surface,
    "--fdul-border": t.borderColor,
    "--fdul-text": t.textColor,
    "--fdul-muted": t.mutedColor,
    "--fdul-accent": t.accent,
    "--fdul-warn": t.warnColor,
    "--fdul-over": t.overColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ACTIONS: Record<LimitAction, { label: string; text: string }> = {
  notify: { label: "Tell us", text: "Requests keep running. Owners get an email." },
  slow: { label: "Slow down", text: "Requests queue, and background jobs wait for next month." },
  stop: { label: "Stop", text: "New requests are refused until the limit is raised." },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayText = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

export function SpendLimit({
  spent,
  limit,
  onLimitChange,
  forecast = [],
  groups = [],
  onGroupLimitChange,
  whenReached,
  onWhenReachedChange,
  title = "Spend this month",
  currency = "USD",
  step = 500,
  variant = "meter",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SpendLimitProps) {
  const t = resolveSpendLimitTokens(size, tokens);
  const track = useRef<HTMLDivElement>(null);
  // Works on its own, and follows the prop when the parent changes it.
  const [prop, setProp] = useState(limit);
  const [current, setCurrent] = useState(limit);
  if (prop !== limit) {
    setProp(limit);
    setCurrent(limit);
  }
  const [groupLimits, setGroupLimits] = useState<Record<string, number>>({});
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [action, setAction] = useState(whenReached);
  // The scale is held still while dragging, so the handle stays under the pointer.
  const [heldScale, setHeldScale] = useState<number | null>(null);

  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  const root = {
    className: className ? `fdul ${className}` : "fdul",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: spendLimitTokensToStyle(t),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdul-skeleton">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const projected = Math.max(spent, forecast.length ? forecast[forecast.length - 1].total : spent);
  const scale = heldScale ?? Math.max(projected, current ?? 0, 1) * 1.12;
  const at = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  const state = current === null ? "none" : spent >= current ? "over" : projected > current ? "warn" : "ok";
  const reaches = current === null ? undefined : forecast.find((f) => f.total >= current);
  const end = forecast.length ? dayText(forecast[forecast.length - 1].date) : null;

  const change = (n: number) => {
    const next = Math.max(step, Math.round(n / step) * step);
    if (next === current) return;
    setCurrent(next);
    onLimitChange?.(next);
  };
  const fromPointer = (e: PointerEvent, on: number) => {
    const box = track.current?.getBoundingClientRect();
    if (box?.width) change(((e.clientX - box.left) / box.width) * on);
  };
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: step * 5, PageDown: -step * 5 }[e.key];
    if (by === undefined || current === null) return;
    e.preventDefault();
    change(current + by);
  };

  const pace =
    current === null ? (
      <>No limit set.{end && ` Expect ${money(projected)} by ${end}.`}</>
    ) : state === "over" ? (
      <>
        <strong>{money(spent - current)} over the limit.</strong>
        {end && ` Expect ${money(projected)} by ${end}.`}
      </>
    ) : reaches ? (
      <>
        At this pace you reach the limit on <strong>{dayText(reaches.date)}</strong>.
      </>
    ) : end ? (
      <>
        On track. Expect <strong>{money(projected)}</strong> by {end}.
      </>
    ) : (
      <>{money(current - spent)} left.</>
    );

  const amount = (
    <p className="fdul-amount">
      <strong>{money(spent)}</strong>
      {current !== null && <span>of {money(current)}</span>}
    </p>
  );
  const stepper = (value: number, name: string, set: (n: number) => void) => (
    <span className="fdul-stepper" role="group" aria-label={name}>
      <button type="button" aria-label={`Lower ${name} by ${money(step)}`} disabled={value <= step} onClick={() => set(value - step)}>
        <Minus aria-hidden />
      </button>
      <output>{money(value)}</output>
      <button type="button" aria-label={`Raise ${name} by ${money(step)}`} onClick={() => set(value + step)}>
        <Plus aria-hidden />
      </button>
    </span>
  );
  const setLimit = (
    <button type="button" className="fdul-set" onClick={() => change(Math.ceil((projected * 1.1) / step) * step)}>
      Set a limit
    </button>
  );
  const bar = (interactive: boolean) => (
    <div className="fdul-meter" data-dragging={heldScale !== null || undefined}>
      <div className="fdul-track" ref={interactive ? track : undefined}>
        <span className="fdul-expected" style={{ width: at(projected) }} />
        <span className="fdul-fill" style={{ width: at(spent) }}>
          {state === "over" && current !== null && <i style={{ left: `${(current / spent) * 100}%` }} />}
        </span>
      </div>
      {current !== null &&
        (interactive ? (
          <span
            className="fdul-handle"
            role="slider"
            tabIndex={0}
            aria-label="Limit"
            aria-valuemin={step}
            aria-valuemax={Math.max(current, Math.round(scale))}
            aria-valuenow={current}
            aria-valuetext={money(current)}
            style={{ left: at(current) }}
            onKeyDown={onKey}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setHeldScale(scale);
            }}
            onPointerMove={(e) => heldScale !== null && fromPointer(e, heldScale)}
            onPointerUp={() => setHeldScale(null)}
            onPointerCancel={() => setHeldScale(null)}
          />
        ) : (
          <span className="fdul-mark" style={{ left: at(current) }} />
        ))}
    </div>
  );

  if (variant === "strip") {
    return (
      <section {...root} data-state={state} aria-label={title}>
        <h3>{title}</h3>
        {bar(false)}
        {amount}
        <p className="fdul-pace">{pace}</p>
        {current === null && setLimit}
      </section>
    );
  }

  const list = groups.length > 0 && (
    <ul className="fdul-groups">
      {groups.map((g) => {
        const own = groupLimits[g.id] ?? g.limit;
        const share = g.spent / own;
        const open = openGroup === g.id;
        return (
          <li key={g.id} data-state={share >= 1 ? "over" : share >= 0.8 ? "warn" : "ok"}>
            <button type="button" className="fdul-group" aria-expanded={open} onClick={() => setOpenGroup(open ? null : g.id)}>
              <span className="fdul-group-name">{g.name}</span>
              <span className="fdul-group-bar" aria-hidden>
                <i style={{ width: `${Math.min(100, share * 100)}%` }} />
              </span>
              <span className="fdul-group-share">{pct(share)}</span>
              <ChevronDown aria-hidden />
            </button>
            {open && (
              <div className="fdul-group-edit">
                <span>
                  {money(g.spent)} spent, limit
                </span>
                {stepper(own, `${g.name} limit`, (n) => {
                  setGroupLimits((all) => ({ ...all, [g.id]: n }));
                  onGroupLimitChange?.(g.id, n);
                })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  if (variant === "dial") {
    // Half circle, 100 units long, so shares map straight to dash lengths.
    const arc = "M 10 60 A 50 50 0 0 1 110 60";
    const a = Math.PI * (1 - Math.min(1, (current ?? 0) / scale));
    const point = (r: number) => `${60 + r * Math.cos(a)} ${60 - r * Math.sin(a)}`;
    const dash = (n: number) => ({ strokeDasharray: `${Math.min(100, (n / scale) * 100)} 200` });
    return (
      <section {...root} data-state={state} aria-label={title}>
        <h3>{title}</h3>
        <div className="fdul-dial">
          <svg viewBox="0 0 120 66" aria-hidden>
            <path d={arc} pathLength={100} className="fdul-arc" />
            <path d={arc} pathLength={100} className="fdul-arc fdul-arc--expected" style={dash(projected)} />
            <path d={arc} pathLength={100} className="fdul-arc fdul-arc--fill" style={dash(spent)} />
            {current !== null && <path d={`M ${point(43)} L ${point(58)}`} className="fdul-arc-limit" />}
          </svg>
          <div>{amount}</div>
        </div>
        <p className="fdul-pace" role="status">
          {pace}
        </p>
        {current === null ? setLimit : stepper(current, "limit", change)}
        {list}
      </section>
    );
  }

  return (
    <section {...root} data-state={state} aria-label={title}>
      <header className="fdul-head">
        <h3>{title}</h3>
        {current === null ? setLimit : <span className="fdul-used">{pct(spent / current)} used</span>}
      </header>
      {amount}
      {bar(true)}
      <p className="fdul-pace" role="status">
        {pace}
      </p>
      {action && current !== null && (
        <div className="fdul-action">
          <p>At the limit</p>
          <div className="fdul-options" role="group" aria-label="What happens at the limit">
            {(Object.keys(ACTIONS) as LimitAction[]).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={a === action}
                onClick={() => {
                  setAction(a);
                  onWhenReachedChange?.(a);
                }}
              >
                {ACTIONS[a].label}
              </button>
            ))}
          </div>
          <small>{ACTIONS[action].text}</small>
        </div>
      )}
      {list}
    </section>
  );
}
