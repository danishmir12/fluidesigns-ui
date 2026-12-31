"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { DropdownMenu, Switch } from "radix-ui";
import { ArrowDown, ArrowUp, Check, ChevronDown, Download } from "lucide-react";
import type { UsageCostProps, UsageCostSize, UsageCostTokens, UsageCostVariant, UsageDays, UsageEntry, UsageLimit, UsageSortKey } from "./types";
import "./usage-cost.css";

export const USAGE_COST_BASE_TOKENS: UsageCostTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  chartHeight: 132,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  barColor: "#bce3f8",
  restColor: "#ececef",
  attentionColor: "#a94a14",
  problemColor: "#c8321f",
};

export const USAGE_COST_SIZES: Record<UsageCostSize, Partial<UsageCostTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, chartHeight: 104 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, chartHeight: 132 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54, chartHeight: 168 },
};

export const USAGE_COST_VARIANTS: Record<UsageCostVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The days, and what the money went to" },
  days: { label: "Days only", description: "For a page that has its own list" },
};

export function resolveUsageCostTokens(size: UsageCostSize = "md", overrides?: Partial<UsageCostTokens>): UsageCostTokens {
  return { ...USAGE_COST_BASE_TOKENS, ...USAGE_COST_SIZES[size], ...overrides };
}

export function usageCostTokensToStyle(t: Partial<UsageCostTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fduc-radius": px(t.radius),
    "--fduc-pad": px(t.padding),
    "--fduc-font": px(t.fontSize),
    "--fduc-row": px(t.rowHeight),
    "--fduc-panel": px(t.panelRadius),
    "--fduc-chart": px(t.chartHeight),
    "--fduc-bg": t.background,
    "--fduc-border": t.borderColor,
    "--fduc-text": t.textColor,
    "--fduc-muted": t.mutedColor,
    "--fduc-primary": t.primaryColor,
    "--fduc-on-primary": t.primaryTextColor,
    "--fduc-day": t.barColor,
    "--fduc-rest": t.restColor,
    "--fduc-attention": t.attentionColor,
    "--fduc-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a name with its logo, and a bar with an amount. */
const ROOM: Record<string, number> = { name: 130, cost: 130 };

/* --------------------------------- Resizing -------------------------------- */

const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Follows the pointer from a press on a handle until it is let go. */
function follow(e: PointerEvent<HTMLElement>, along: "x" | "y", move: (by: number) => void, end?: () => void) {
  // A finger on the edge of a row is scrolling.
  if (e.button || (along === "y" && e.pointerType === "touch")) return;
  e.preventDefault();
  const el = e.currentTarget;
  const at = (ev: { clientX: number; clientY: number }) => (along === "x" ? ev.clientX : ev.clientY);
  const from = at(e);
  const on = (ev: globalThis.PointerEvent) => move(at(ev) - from);
  const off = () => {
    el.removeEventListener("pointermove", on);
    el.removeEventListener("lostpointercapture", off);
    delete el.dataset.held;
    end?.();
  };
  el.setPointerCapture(e.pointerId);
  el.dataset.held = "";
  el.addEventListener("pointermove", on);
  el.addEventListener("lostpointercapture", off);
}

/** The edge people drag. The same is done from the keyboard with Shift and the arrows, on the button beside it. */
function Edge({ along, onStart, onReset }: { along: "x" | "y"; onStart: (el: HTMLElement) => (by: number) => void; onReset: () => void }) {
  return <span className="fduc-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
}

/** The narrowest a column goes: the first four letters of its heading stay readable, and a short one stays whole. */
function leastOf(th: HTMLElement) {
  const text = th.querySelector("button > span")?.firstChild;
  if (!text) return 64;
  const long = text.textContent!.length > 5;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, long ? 4 : text.textContent!.length);
  const { paddingLeft, paddingRight, fontSize } = getComputedStyle(th);
  // Beside the letters: the dots, the arrow and its gap.
  return Math.ceil(range.getBoundingClientRect().width + (long ? parseFloat(fontSize) : 0) + 17 + parseFloat(paddingLeft) + parseFloat(paddingRight));
}

/** Widths of a table that always fills its frame: what one column gains, the next one gives. In percent, so they keep when the frame changes. */
function shareWidths(el: HTMLElement, set: (w: Record<string, number>) => void) {
  const th = el.closest("th")!;
  const cells = [...th.parentElement!.children] as HTMLElement[];
  const from = cells.map((c) => c.getBoundingClientRect().width);
  const total = th.parentElement!.getBoundingClientRect().width;
  const i = cells.indexOf(th);
  if (i + 1 >= cells.length) return () => {};
  const least = [cells[i], cells[i + 1]].map((c) => Math.max(leastOf(c), ROOM[c.dataset.col!] ?? 0));
  return (by: number) => {
    const d = between(by, Math.min(0, least[0] - from[i]), Math.max(0, from[i + 1] - least[1]));
    set(Object.fromEntries(cells.map((c, n) => [c.dataset.col, ((from[n] + (n === i ? d : n === i + 1 ? -d : 0)) / total) * 100])));
  };
}

/** Column widths and row heights people chose. A double-click on an edge puts it back. */
function useSizes() {
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const pull = (el: HTMLElement, id: string) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [id]: between(from + by, 34, 200) }));
  };
  return {
    widthOf: (col: string) => (widths[col] ? ({ "--w": `${widths[col]}%` } as CSSProperties) : undefined),
    heightOf: (id: string) => (heights[id] ? ({ "--fduc-row": `${heights[id]}px` } as CSSProperties) : undefined),
    colEdge: <Edge along="x" onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />,
    rowEdge: (id: string) => <Edge along="y" onStart={(el) => pull(el, id)} onReset={() => setHeights((h) => ({ ...h, [id]: 0 }))} />,
    onHeadKey: (e: KeyboardEvent<HTMLElement>) => {
      if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      shareWidths(e.currentTarget, setWidths)(e.key === "ArrowRight" ? 16 : -16);
    },
    onRowKey: (e: KeyboardEvent<HTMLElement>, id: string) => {
      if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      pull(e.currentTarget, id)(e.key === "ArrowDown" ? 8 : -8);
    },
  };
}

/** The nearest thing around it that scrolls, or the page. */
function scroller(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return window;
}

/** One open row at a time. A row above that closes would pull the pressed one away from the pointer, so it is put back. */
function useOpenRow(value: string | null | undefined, initial: string | null, onChange?: (id: string | null) => void) {
  const [own, setOwn] = useState<string | null>(initial);
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);
  const opened = value !== undefined ? value : own;
  useLayoutEffect(() => {
    if (!held.current) return;
    const { row, top } = held.current;
    held.current = null;
    const moved = row.getBoundingClientRect().top - top;
    if (row.isConnected && Math.abs(moved) > 1) scroller(row).scrollBy({ top: moved, behavior: "instant" });
  }, [opened]);
  const show = (id: string | null) => {
    setOwn(id);
    onChange?.(id);
  };
  const toggle = (id: string, el: HTMLElement) => {
    const row = el.closest("tr");
    if (row) held.current = { row, top: row.getBoundingClientRect().top };
    show(opened === id ? null : id);
  };
  return { opened, show, toggle };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. */
const number = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Cents only where they matter. */
const money = (n: number) => (n >= 100 || n === 0 ? `$${number(n)}` : `$${n.toFixed(2)}`);
const total = (list: number[], from = 0, to = list.length - 1) => list.slice(from, to + 1).reduce((a, b) => a + b, 0);
/** A round amount for the top line of the days. */
function roundUp(n: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return (([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((x) => x * unit >= n) ?? 10) * unit);
}

const COLUMNS: { key: UsageSortKey; label: string }[] = [
  { key: "requests", label: "Requests" },
  { key: "each", label: "Per 1,000" },
  { key: "cost", label: "Cost" },
];

export function UsageCost({
  groups,
  start,
  days,
  period,
  limit = null,
  onLimitChange,
  groupId,
  defaultGroupId,
  onGroupChange,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onRangeChange,
  onDownload,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: UsageCostProps) {
  const uid = useId();
  const [ownGroup, setOwnGroup] = useState(defaultGroupId);
  const [sort, setSort] = useState<{ key: UsageSortKey; direction: "asc" | "desc" }>({ key: "cost", direction: "desc" });
  /** First and last picked day, counted from 0. The first is where it began, so it can be the later one. */
  const [range, setRange] = useState<[number, number] | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ dollars: string; stops: boolean } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const { opened, show, toggle } = useOpenRow(openId, defaultOpenId, onOpenChange);
  const sizes = useSizes();

  const ready = status === "ready";
  const group = groups.find((g) => g.id === (groupId ?? ownGroup)) ?? groups[0];
  const entries = group?.entries ?? [];
  const past = Math.max(0, ...entries.map((e) => e.cost.length));
  const perDay = Array.from({ length: past }, (_, i) => entries.reduce((n, e) => n + (e.cost[i] ?? 0), 0));
  const spent = total(perDay);
  const message = status === "error" ? "error" : ready && spent === 0 ? "empty" : null;

  const dateOf = (i: number) => new Date(Date.parse(`${start.slice(0, 10)}T00:00:00Z`) + i * 864e5);
  const isoOf = (i: number) => dateOf(i).toISOString().slice(0, 10);
  const dayOf = (i: number) => `${dateOf(i).getUTCDate()} ${MONTHS[dateOf(i).getUTCMonth()]}`;
  const last = days - 1;

  // What the days to come may cost: the same as the last seven on average.
  const recent = perDay.slice(-7);
  const pace = recent.length ? total(recent) / recent.length : 0;
  const expected = spent + pace * (days - past);
  /** The day the limit is reached, or null when it isn't. */
  const reachedOn = (dollars: number) => {
    let sum = 0;
    for (let i = 0; i < days; i++) {
      sum += perDay[i] ?? pace;
      if (sum >= dollars) return i;
    }
    return null;
  };

  const [from, to] = range ? [Math.min(...range), Math.max(...range)] : [0, past - 1];
  const some = range !== null;
  const top = roundUp(Math.max(...perDay, pace, 1));
  const openEntry = variant === "full" ? entries.find((e) => e.id === opened) : undefined;

  const pickRange = (next: [number, number] | null) => {
    setRange(next);
    onRangeChange?.(next ? { from: isoOf(Math.min(...next)), to: isoOf(Math.max(...next)) } : null);
  };
  const dayAt = (x: number) => {
    const box = chart.current!.getBoundingClientRect();
    return between(Math.floor(((x - box.left) / box.width) * days), 0, past - 1);
  };
  const pressDays = (e: PointerEvent<HTMLElement>) => {
    if (e.button || !past) return;
    const first = dayAt(e.clientX);
    const x = e.clientX;
    let moved = false;
    follow(
      e,
      "x",
      (by) => {
        const now = dayAt(x + by);
        if (now !== first) moved = true;
        if (moved) pickRange([first, now]);
      },
      () => {
        // A press on the one picked day lets go of it.
        if (!moved) pickRange(range && from === first && to === first ? null : [first, first]);
      },
    );
    e.currentTarget.focus({ preventScroll: true });
  };
  const daysKey = (e: KeyboardEvent<HTMLElement>) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (e.key === "Escape" && range) {
      e.preventDefault();
      pickRange(null);
    }
    if (!by) return;
    e.preventDefault();
    setOver(null);
    const at = between(range ? range[1] + by : past - 1, 0, past - 1);
    pickRange(e.shiftKey && range ? [range[0], at] : [at, at]);
  };

  const rows = entries
    .map((e) => {
      const cost = total(e.cost, from, to);
      const requests = total(e.requests, from, to);
      return { e, cost, requests, each: requests ? (cost / requests) * 1000 : 0 };
    })
    .sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.direction === "asc" ? 1 : -1) || a.e.name.localeCompare(b.e.name, "en"));
  const most = Math.max(...rows.map((r) => r.cost), 0.01);

  const amount = draft ? Number(draft.dollars.replace(/[^\d.]/g, "")) : 0;
  const effect = () => {
    if (!amount) return { text: "Type an amount in dollars.", warn: false };
    const day = reachedOn(amount);
    if (day === null) return { text: `About ${money(amount - expected)} to spare at the end of ${period}.`, warn: false };
    const then = draft!.stops ? "Requests stop then." : "Requests go on.";
    return day < past ? { text: `It was already reached on ${dayOf(day)}. ${draft!.stops ? "Requests stop right away." : then}`, warn: true } : { text: `At this pace it’s reached on ${dayOf(day)}. ${then}`, warn: true };
  };
  const save = () => {
    if (!draft || !amount) return;
    const next: UsageLimit = { dollars: amount, stops: draft.stops };
    setDraft(null);
    onLimitChange?.(next);
  };

  const quiet = () => {
    const at = limit ? reachedOn(limit.dollars) : null;
    if (limit && at !== null && at < past) return <span data-problem>Over the limit since {dayOf(at)}. {limit.stops ? "Requests are stopped." : "Requests still go through."}</span>;
    if (limit && at !== null) return <span data-attention>At this pace the limit is reached on {dayOf(at)}</span>;
    return past < days ? `About ${money(expected)} by ${dayOf(last)}` : `All of ${period}`;
  };

  // Over the picked days, what they come to matters more than one of them.
  const looked = over !== null && over < past && !(some && over >= from && over <= to) ? over : null;
  const said = looked !== null ? `${dayOf(looked)}, ${money(perDay[looked])}` : some ? `${from === to ? dayOf(from) : `${dateOf(from).getUTCMonth() === dateOf(to).getUTCMonth() ? dateOf(from).getUTCDate() : dayOf(from)} to ${dayOf(to)}`}, ${money(total(perDay, from, to))}` : over !== null ? `${dayOf(over)}, still to come` : period;

  const amountsOf = (d: UsageDays) => ({ cost: total(d.cost, from, to), requests: total(d.requests, from, to) });
  const insideOf = (e: UsageEntry) => (
    <ul className="fduc-list fduc-parts">
      <li aria-hidden>
        <span>{group.partsLabel ?? "Used for"}</span>
        <span>Requests</span>
        <span>Cost</span>
      </li>
      {[...(e.parts ?? [])]
        .map((p) => ({ p, ...amountsOf(p) }))
        .sort((a, b) => b.cost - a.cost)
        .map(({ p, cost, requests }) => (
          <li key={p.id}>
            <b>{p.name}</b>
            <span>
              {number(requests)}
              <small> requests</small>
            </span>
            <span>{money(cost)}</span>
          </li>
        ))}
    </ul>
  );

  return (
    <section
      className={className ? `fduc ${className}` : "fduc"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={usageCostTokensToStyle(resolveUsageCostTokens(size, tokens))}
      aria-label="Usage and cost"
      aria-busy={status === "loading" || undefined}
    >
      {!message && (
        <header className="fduc-head">
          <p>
            {ready ? (
              <>
                <strong>
                  {money(spent)} {limit ? `of ${money(limit.dollars)} spent` : "spent"}
                </strong>
                {quiet()}
              </>
            ) : (
              <span className="fduc-title-wait" />
            )}
          </p>
          {onDownload && !draft && (
            <button type="button" className="fduc-btn" data-kind="link" disabled={!ready} onClick={() => onDownload({ from: isoOf(from), to: isoOf(to) })}>
              <Download aria-hidden />
              Download costs
            </button>
          )}
          {draft ? (
            <>
              <button type="button" className="fduc-btn" onClick={() => setDraft(null)}>
                Cancel
              </button>
              <button type="button" className="fduc-btn" data-kind="primary" disabled={!amount} onClick={save}>
                Save limit
              </button>
            </>
          ) : (
            onLimitChange && (
              <button type="button" className="fduc-btn" data-kind="primary" disabled={!ready} onClick={() => setDraft({ dollars: limit ? number(limit.dollars) : "", stops: limit?.stops ?? false })}>
                {limit ? "Change limit" : "Set a limit"}
              </button>
            )
          )}
        </header>
      )}

      {message && (
        <div className="fduc-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "Your costs didn’t load" : `Nothing spent in ${period} yet`}</strong>
            {message === "error" ? "Nothing is lost. Check your connection and try again." : "Costs show up here a few minutes after the first request."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fduc-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {ready && !message && draft && (
        <form
          className="fduc-limit"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
        >
          <label className="fduc-amount">
            <span>Limit for {period}</span>
            <span>
              $
              <input autoFocus inputMode="decimal" value={draft.dollars} aria-describedby={`${uid}-effect`} onChange={(e) => setDraft({ ...draft, dollars: e.target.value })} onFocus={(e) => e.target.select()} />
            </span>
          </label>
          <label className="fduc-stops">
            <Switch.Root className="fduc-switch" checked={draft.stops} onCheckedChange={(stops) => setDraft({ ...draft, stops })}>
              <Switch.Thumb />
            </Switch.Root>
            Stop requests when it’s reached
          </label>
          <p id={`${uid}-effect`} data-attention={effect().warn || undefined} aria-live="polite">
            {effect().text}
          </p>
        </form>
      )}

      {!message && (
        <div className="fduc-days">
          <header>
            <h4>{ready ? said : ""}</h4>
            {some && (
              <button type="button" className="fduc-btn" data-kind="link" onClick={() => pickRange(null)}>
                Show all of {period}
              </button>
            )}
          </header>
          {ready ? (
            <div className="fduc-plot">
              <div className="fduc-lines" aria-hidden>
                <span>${number(top)}</span>
                <span>${number(top / 2)}</span>
              </div>
              <div
                ref={chart}
                className="fduc-chart"
                role="slider"
                tabIndex={0}
                aria-label="Day"
                aria-valuemin={1}
                aria-valuemax={past}
                aria-valuenow={(range ? range[1] : past - 1) + 1}
                aria-valuetext={some ? said : `${period}, ${money(spent)}`}
                data-some={some || undefined}
                onPointerDown={pressDays}
                onPointerMove={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  setOver(between(Math.floor(((e.clientX - box.left) / box.width) * days), 0, last));
                }}
                onPointerLeave={() => setOver(null)}
                onKeyDown={daysKey}
              >
                {Array.from({ length: days }, (_, i) => {
                  const cost = perDay[i];
                  const part = openEntry?.cost[i] ?? 0;
                  return (
                    <span key={i} data-over={over === i || undefined} data-in={(some && i >= from && i <= to) || undefined} data-rest={cost === undefined || undefined}>
                      <i style={{ height: `${((cost ?? pace) / top) * 100}%` }}>{cost !== undefined && part > 0 && <i style={{ height: `${(part / cost) * 100}%` }} />}</i>
                      {i % 7 === 0 && <small>{i === 0 ? dayOf(i) : dateOf(i).getUTCDate()}</small>}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="fduc-plot fduc-plot-wait" />
          )}
        </div>
      )}

      {!message && variant === "full" && (
        <table className="fduc-table">
          <thead>
            <tr>
              <th scope="col" data-col="name" style={sizes.widthOf("name")}>
                {groups.length > 1 ? (
                  <DropdownMenu.Root modal={false}>
                    <DropdownMenu.Trigger data-menu="" disabled={!ready} onKeyDown={sizes.onHeadKey} aria-label={`Divided by ${group.label.toLowerCase()}`}>
                      <span>{group.label}</span>
                      <ChevronDown aria-hidden />
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content className="fduc-menu" align="start" sideOffset={4} collisionPadding={8}>
                      <DropdownMenu.RadioGroup
                        value={group.id}
                        onValueChange={(id) => {
                          setOwnGroup(id);
                          onGroupChange?.(id);
                          show(null);
                        }}
                      >
                        {groups.map((g) => (
                          <DropdownMenu.RadioItem key={g.id} value={g.id}>
                            <span>{g.label}</span>
                            <DropdownMenu.ItemIndicator>
                              <Check aria-hidden />
                            </DropdownMenu.ItemIndicator>
                          </DropdownMenu.RadioItem>
                        ))}
                      </DropdownMenu.RadioGroup>
                    </DropdownMenu.Content>
                  </DropdownMenu.Root>
                ) : (
                  <button type="button" data-still="" onKeyDown={sizes.onHeadKey}>
                    <span>{group?.label}</span>
                  </button>
                )}
                {sizes.colEdge}
              </th>
              {COLUMNS.map((c, i) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} onClick={() => setSort({ key: c.key, direction: on && sort.direction === "desc" ? "asc" : "desc" })} onKeyDown={sizes.onHeadKey}>
                      <span>{c.label}</span>
                      <Arrow aria-hidden />
                    </button>
                    {i < COLUMNS.length - 1 && sizes.colEdge}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3].map((i) => (
                <tr key={i} className="fduc-wait">
                  <td colSpan={4}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              rows.map(({ e, cost, requests, each }) => {
                const open = opened === e.id;
                return (
                  <Fragment key={e.id}>
                    <tr
                      className="fduc-row"
                      data-entry={e.id}
                      data-open={open || undefined}
                      style={sizes.heightOf(e.id)}
                      onClick={(ev) => {
                        if (!(ev.target as HTMLElement).closest("button")) toggle(e.id, ev.currentTarget);
                      }}
                    >
                      <td data-col="name">
                        <div>
                          {e.logoUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img className="fduc-logo" src={e.logoUrl} alt="" />
                          )}
                          <button type="button" className="fduc-name" aria-expanded={open} aria-controls={open ? `${uid}-${e.id}` : undefined} onClick={(ev) => toggle(e.id, ev.currentTarget)} onKeyDown={(ev) => sizes.onRowKey(ev, e.id)}>
                            <span title={e.name}>{e.name}</span>
                            <ChevronDown aria-hidden />
                          </button>
                        </div>
                        {sizes.rowEdge(e.id)}
                      </td>
                      <td data-col="requests">
                        <div>{number(requests)}</div>
                      </td>
                      <td data-col="each">
                        <div>{money(each)}</div>
                      </td>
                      <td data-col="cost">
                        <div className="fduc-cost">
                          <span>{money(cost)}</span>
                          <span aria-hidden>
                            <i style={{ width: `${(cost / most) * 100}%` }} />
                          </span>
                        </div>
                      </td>
                    </tr>
                    {open && (
                      <tr className="fduc-inside" id={`${uid}-${e.id}`}>
                        <td colSpan={4}>
                          <div>
                            <div>{e.parts?.length ? insideOf(e) : <p data-quiet>Nothing more to show.</p>}</div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      )}
    </section>
  );
}
