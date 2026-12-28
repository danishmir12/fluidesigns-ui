"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Bell, BellRing, Check, Plus, Trash2 } from "lucide-react";
import type { AlertPoint, SpendAlert, SpendAlertsProps, SpendAlertsSize, SpendAlertsTokens, SpendAlertsVariant } from "./types";
import "./spend-alerts.css";

export const SPEND_ALERTS_BASE_TOKENS: SpendAlertsTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e5e7ef",
  textColor: "#1a1d2b",
  mutedColor: "#686e82",
  accent: "#3b5bd9",
  watchColor: "#a85a08",
  urgentColor: "#bb3a34",
};

export const SPEND_ALERTS_SIZES: Record<SpendAlertsSize, Partial<SpendAlertsTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const SPEND_ALERTS_VARIANTS: Record<SpendAlertsVariant, { label: string; description: string }> = {
  rail: { label: "Rail", description: "Alert points you can drag, plus what has fired" },
  inbox: { label: "Inbox", description: "Only what has fired" },
  banner: { label: "Banner", description: "The most urgent one, for the top of a page" },
};

export function resolveSpendAlertsTokens(size: SpendAlertsSize = "md", overrides?: Partial<SpendAlertsTokens>): SpendAlertsTokens {
  return { ...SPEND_ALERTS_BASE_TOKENS, ...SPEND_ALERTS_SIZES[size], ...overrides };
}

export function spendAlertsTokensToStyle(t: Partial<SpendAlertsTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdual-radius": px(t.radius),
    "--fdual-pad": px(t.padding),
    "--fdual-font": px(t.fontSize),
    "--fdual-bg": t.background,
    "--fdual-surface": t.surface,
    "--fdual-border": t.borderColor,
    "--fdual-text": t.textColor,
    "--fdual-muted": t.mutedColor,
    "--fdual-accent": t.accent,
    "--fdual-watch": t.watchColor,
    "--fdual-urgent": t.urgentColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayText = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
const MIN = 5;
const SNAP = 5;

export function SpendAlerts({
  spent,
  limit,
  points = [],
  onPointsChange,
  channels = [],
  alerts = [],
  onResolve,
  onAction,
  forecast = [],
  title = "Alerts",
  currency = "USD",
  variant = "rail",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SpendAlertsProps) {
  const t = resolveSpendAlertsTokens(size, tokens);
  const rail = useRef<HTMLDivElement>(null);
  const [list, setList] = useState<AlertPoint[]>(points);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);

  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  const root = {
    className: className ? `fdual ${className}` : "fdual",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: spendAlertsTokensToStyle(t),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdual-skeleton">
          <span />
          <span />
        </div>
      </div>
    );
  }

  const used = (spent / limit) * 100;
  const open = alerts
    .filter((a) => !done.includes(a.id))
    .sort((a, b) => Number(b.level === "urgent") - Number(a.level === "urgent") || b.date.localeCompare(a.date));
  const resolve = (a: SpendAlert) => {
    setDone((d) => [...d, a.id]);
    onResolve?.(a);
  };
  const buttons = (a: SpendAlert) => (
    <span className="fdual-buttons">
      {a.actionLabel && (
        <button type="button" className="fdual-go" onClick={() => onAction?.(a)}>
          {a.actionLabel}
        </button>
      )}
      <button type="button" className="fdual-done" onClick={() => resolve(a)} aria-label={`Mark as done: ${a.title}`}>
        <Check aria-hidden />
        Done
      </button>
    </span>
  );

  if (variant === "banner") {
    const top = open[0];
    return (
      <section {...root} data-level={top?.level ?? "clear"} aria-label={title}>
        {top ? <BellRing aria-hidden /> : <Check aria-hidden />}
        <p role="status">
          <strong>{top ? top.title : "Nothing needs you."}</strong>
          {top?.detail && <span>{top.detail}</span>}
        </p>
        {open.length > 1 && <span className="fdual-more">{open.length - 1} more</span>}
        {top && buttons(top)}
      </section>
    );
  }

  const fired = open.length ? (
    <ul className="fdual-fired">
      {open.map((a) => (
        <li key={a.id} data-level={a.level}>
          <span className="fdual-icon">
            <BellRing aria-label={a.level === "urgent" ? "Urgent" : "Worth watching"} />
          </span>
          <div>
            <p className="fdual-title">
              <strong>{a.title}</strong>
              <time dateTime={a.date}>{dayText(a.date)}</time>
            </p>
            {a.detail && <p>{a.detail}</p>}
            {buttons(a)}
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <p className="fdual-clear">
      <Check aria-hidden />
      Nothing needs you right now.
    </p>
  );

  if (variant === "inbox") {
    return (
      <section {...root} aria-label={title}>
        <header className="fdual-head">
          <h3>{title}</h3>
          <span role="status">{open.length ? `${open.length} open` : "All clear"}</span>
        </header>
        {fired}
      </section>
    );
  }

  const update = (next: AlertPoint[]) => {
    setList(next);
    onPointsChange?.(next);
  };
  const free = (p: number, id?: string) => p >= MIN && p <= 100 && !list.some((x) => x.id !== id && x.percent === p);
  const move = (id: string, percent: number) => {
    const to = Math.max(MIN, Math.min(100, Math.round(percent / SNAP) * SNAP));
    if (free(to, id) && list.find((x) => x.id === id)?.percent !== to) update(list.map((x) => (x.id === id ? { ...x, percent: to } : x)));
  };
  const add = () => {
    // The first free spot past today's spend, or anywhere if there is none.
    const spots = Array.from({ length: 20 }, (_, i) => (i + 1) * SNAP).filter((p) => free(p));
    const percent = spots.find((p) => p > used + SNAP) ?? spots[spots.length - 1];
    if (percent === undefined) return;
    const id = `point-${Math.max(0, ...list.map((p) => Number(p.id.replace(/\D/g, "")) || 0)) + 1}`;
    update([...list, { id, percent, channels: channels.slice(0, 1).map((c) => c.id) }]);
    setSelected(id);
  };
  const onKey = (e: KeyboardEvent, p: AlertPoint) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      update(list.filter((x) => x.id !== p.id));
      return;
    }
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    // Step over spots that are taken.
    let to = p.percent + dir * SNAP;
    while (to > MIN && to < 100 && !free(to, p.id)) to += dir * SNAP;
    move(p.id, to);
  };
  const onDrag = (e: PointerEvent, id: string) => {
    const box = rail.current?.getBoundingClientRect();
    if (box?.width) move(id, ((e.clientX - box.left) / box.width) * 100);
  };
  const current = list.find((p) => p.id === selected);
  const when = (p: AlertPoint) => {
    if (used >= p.percent) return "already passed";
    const day = forecast.find((f) => f.total >= (limit * p.percent) / 100);
    return day ? `expected ${dayText(day.date)}` : "not expected this month";
  };

  return (
    <section {...root} aria-label={title}>
      <header className="fdual-head">
        <h3>{title}</h3>
        <button type="button" className="fdual-add" onClick={add}>
          <Plus aria-hidden />
          Add
        </button>
      </header>
      <div className="fdual-rail">
        <div className="fdual-track" ref={rail}>
          <span style={{ width: `${Math.min(100, used)}%` }} />
        </div>
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            role="slider"
            className="fdual-point"
            aria-label="Alert at"
            aria-valuemin={MIN}
            aria-valuemax={100}
            aria-valuenow={p.percent}
            aria-valuetext={`${p.percent}% of the limit, ${money((limit * p.percent) / 100)}, ${when(p)}`}
            data-passed={used >= p.percent || undefined}
            data-selected={p.id === selected || undefined}
            data-dragging={p.id === dragging || undefined}
            style={{ left: `${p.percent}%` }}
            onClick={() => setSelected(p.id)}
            onFocus={() => setSelected(p.id)}
            onKeyDown={(e) => onKey(e, p)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(p.id);
              setSelected(p.id);
            }}
            onPointerMove={(e) => dragging === p.id && onDrag(e, p.id)}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
          >
            {used >= p.percent ? <BellRing aria-hidden /> : <Bell aria-hidden />}
            <span>{p.percent}%</span>
          </button>
        ))}
      </div>
      {current ? (
        <div className="fdual-edit">
          <p>
            <strong>{money((limit * current.percent) / 100)}</strong>, {when(current)}
          </p>
          <div>
            <span className="fdual-channels" role="group" aria-label="Send to">
              {channels.map((c) => {
                const on = current.channels.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update(list.map((x) => (x.id === current.id ? { ...x, channels: on ? x.channels.filter((y) => y !== c.id) : [...x.channels, c.id] } : x)))}
                  >
                    {c.label}
                  </button>
                );
              })}
            </span>
            <button
              type="button"
              className="fdual-remove"
              aria-label={`Remove the ${current.percent}% alert`}
              title="Remove"
              onClick={() => {
                update(list.filter((x) => x.id !== current.id));
                setSelected(null);
              }}
            >
              <Trash2 aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <p className="fdual-hint">{list.length ? "Drag a bell to move it, or pick one to choose who hears about it." : "No alerts set. Add one to hear about it before the limit is reached."}</p>
      )}
      {fired}
    </section>
  );
}
