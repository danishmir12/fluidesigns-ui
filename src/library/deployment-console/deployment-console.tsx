"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, Plus, Search, X } from "lucide-react";
import type {
  Deployment,
  DeploymentConsoleProps,
  DeploymentConsoleSize,
  DeploymentConsoleTokens,
  DeploymentConsoleVariant,
  DeploymentSortKey,
  DeploymentVersion,
} from "./types";
import "./deployment-console.css";

export const DEPLOYMENT_CONSOLE_BASE_TOKENS: DeploymentConsoleTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  barHeight: 36,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  goodColor: "#a5d8b0",
  badColor: "#f6a273",
  problemColor: "#c8321f",
};

export const DEPLOYMENT_CONSOLE_SIZES: Record<DeploymentConsoleSize, Partial<DeploymentConsoleTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, barHeight: 32 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, barHeight: 36 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54, barHeight: 42 },
};

export const DEPLOYMENT_CONSOLE_VARIANTS: Record<DeploymentConsoleVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "A heading, search and a way to deploy more" },
  compact: { label: "Compact", description: "The rows alone, for a page with its own heading" },
};

export function resolveDeploymentConsoleTokens(size: DeploymentConsoleSize = "md", overrides?: Partial<DeploymentConsoleTokens>): DeploymentConsoleTokens {
  return { ...DEPLOYMENT_CONSOLE_BASE_TOKENS, ...DEPLOYMENT_CONSOLE_SIZES[size], ...overrides };
}

export function deploymentConsoleTokensToStyle(t: Partial<DeploymentConsoleTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fddc-radius": px(t.radius),
    "--fddc-pad": px(t.padding),
    "--fddc-font": px(t.fontSize),
    "--fddc-row": px(t.rowHeight),
    "--fddc-panel": px(t.panelRadius),
    "--fddc-bg": t.background,
    "--fddc-border": t.borderColor,
    "--fddc-text": t.textColor,
    "--fddc-muted": t.mutedColor,
    "--fddc-primary": t.primaryColor,
    "--fddc-on-primary": t.primaryTextColor,
    "--fddc-bar": px(t.barHeight),
    "--fddc-good": t.goodColor,
    "--fddc-bad": t.badColor,
    "--fddc-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a day of blocks, a face with a name and a date. */
const ROOM: Record<string, number> = { name: 130, hours: 120, by: 130 };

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
  return <span className="fddc-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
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
    heightOf: (id: string) => (heights[id] ? ({ "--fddc-row": `${heights[id]}px` } as CSSProperties) : undefined),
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
const two = (n: number) => String(n).padStart(2, "0");
const clockOf = (iso: string) => `${two(new Date(iso).getUTCHours())}:${two(new Date(iso).getUTCMinutes())}`;
const dayNumber = (iso: string) => Math.floor(Date.parse(iso) / 864e5);
/** Written out by hand, so the server and the browser agree. */
function dayOf(iso: string, now?: string) {
  const d = new Date(iso);
  if (now && dayNumber(now) === dayNumber(iso)) return "Today";
  if (now && dayNumber(now) - dayNumber(iso) === 1) return "Yesterday";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${now && new Date(now).getUTCFullYear() !== d.getUTCFullYear() ? ` ${d.getUTCFullYear()}` : ""}`;
}

function SearchField({ value, label, disabled, onChange }: { value: string; label: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <label className="fddc-search">
      <Search aria-hidden />
      <input
        type="text"
        value={value}
        placeholder={label}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <X aria-hidden />
        </button>
      )}
    </label>
  );
}

type SortState<K> = { key: K; direction: "asc" | "desc" };
/** Words start from A, numbers and dates from the most. */
const nextSort = <K extends string>(s: SortState<K>, key: K, words: boolean): SortState<K> => (s.key === key ? { key, direction: s.direction === "asc" ? "desc" : "asc" } : { key, direction: words ? "asc" : "desc" });

const number = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const percent = (n: number) => `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10}%`;
const seconds = (n: number) => (n < 1 ? `${Math.round(n * 1000)} ms` : `${Math.round(n * 10) / 10} s`);
const firstName = (name: string) => name.split(" ")[0];

/** The label colours of the timelines, counted from the oldest version so a new one never changes the others. */
const PALETTE = ["#bce3f8", "#fae08a", "#d8cbfb", "#c1e7bb", "#fbc8b6", "#fab9d3"];
const colorOf = (d: Deployment, v: DeploymentVersion) => PALETTE[(d.versions.length - 1 - d.versions.indexOf(v)) % PALETTE.length];

const live = (d: Deployment) => d.versions.filter((v) => v.share > 0);
const waiting = (d: Deployment) => d.starting !== undefined || Boolean(d.problem);
/** What people using it get: every version counts for its share. */
const average = (d: Deployment, key: "errors" | "seconds") => live(d).reduce((sum, v) => sum + (v[key] ?? 0) * v.share, 0) / 100;

/** The two versions the handle moves traffic between, older one first. With one version live, the other is the newest without traffic. */
function pairOf(d: Deployment): [DeploymentVersion, DeploymentVersion] | null {
  const on = live(d);
  if (on.length > 2 || !on.length) return null;
  const other = on[1] ?? d.versions.find((v) => v !== on[0]);
  if (!other) return null;
  return d.versions.indexOf(on[0]) > d.versions.indexOf(other) ? [on[0], other] : [other, on[0]];
}

const COLUMNS: { key: DeploymentSortKey; label: string }[] = [
  { key: "name", label: "Model" },
  { key: "version", label: "Version" },
  { key: "hours", label: "Last 24 hours" },
  { key: "errors", label: "Errors" },
  { key: "seconds", label: "Answers in" },
  { key: "by", label: "Deployed by" },
];

export function DeploymentConsole({
  deployments,
  errorLimit = 1,
  now,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onTraffic,
  onCreate,
  onOpenModel,
  onOpenLog,
  onRetry,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: DeploymentConsoleProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState<DeploymentSortKey>>({ key: "by", direction: "desc" });
  /** Where the handle was let go, until it is applied. */
  const [draft, setDraft] = useState<{ id: string; share: number } | null>(null);
  const { opened, toggle } = useOpenRow(openId, defaultOpenId, onOpenChange);
  const sizes = useSizes();

  const full = variant === "full";
  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !deployments.length ? "empty" : null;

  const badHours = (d: Deployment) => d.hours.filter((h) => h !== null && h > errorLimit).length;
  const well = (d: Deployment) => !waiting(d) && average(d, "errors") <= errorLimit;
  const words = full ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  const compare = (a: Deployment, b: Deployment) => {
    if (sort.key === "name") return a.name.localeCompare(b.name, "en");
    if (sort.key === "version") return (live(a)[0]?.name ?? "").localeCompare(live(b)[0]?.name ?? "", "en", { numeric: true });
    if (sort.key === "by") return Date.parse(a.deployedAt) - Date.parse(b.deployedAt);
    if (sort.key === "hours") return badHours(a) - badHours(b);
    // Nothing to measure yet sorts below the best.
    const of = (d: Deployment) => (waiting(d) ? -1 : average(d, sort.key as "errors" | "seconds"));
    return of(a) - of(b);
  };
  const shown = deployments
    .filter((d) => {
      const about = `${d.name} ${d.where ?? ""} ${d.note ?? ""} ${live(d).map((v) => v.name).join(" ")}`.toLowerCase();
      return words.every((w) => about.includes(w));
    })
    .sort((a, b) => compare(a, b) * (sort.direction === "asc" ? 1 : -1) || a.name.localeCompare(b.name, "en"));

  const split = (d: Deployment, shares: Record<string, number>) => {
    setDraft(null);
    onTraffic?.(d, Object.fromEntries(d.versions.map((v) => [v.id, shares[v.id] ?? 0])));
  };

  const trafficOf = (d: Deployment) => {
    const pair = pairOf(d);
    const moved = pair && draft?.id === d.id && draft.share !== pair[1].share ? draft.share : null;
    const shareOf = (v: DeploymentVersion) => (moved === null || !pair ? v.share : v === pair[1] ? moved : v === pair[0] ? 100 - moved : v.share);
    const blocks = [...d.versions].reverse().filter((v) => shareOf(v) > 0);
    return (
      <div className="fddc-panel fddc-traffic">
        <header>
          <h4>Traffic</h4>
          {d.requestsPerMinute !== undefined && <span data-quiet>{number(d.requestsPerMinute)} requests a minute</span>}
        </header>
        <div className="fddc-split" data-moves={Boolean(pair && onTraffic) || undefined} style={pair ? ({ "--at": `${100 - shareOf(pair[1])}%` } as CSSProperties) : undefined}>
          {blocks.map((v) => (
            <span key={v.id} style={{ width: `${shareOf(v)}%`, background: colorOf(d, v) }}>
              {shareOf(v) >= 15 && (
                <>
                  <b>{v.name}</b> {shareOf(v)}%
                </>
              )}
            </span>
          ))}
          {pair && onTraffic && (
            <>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={100 - shareOf(pair[1])}
                aria-label={`Traffic between ${pair[0].name} and ${pair[1].name}`}
                aria-valuetext={`${pair[0].name} ${shareOf(pair[0])}%, ${pair[1].name} ${shareOf(pair[1])}%`}
                onChange={(e) => setDraft({ id: d.id, share: 100 - Number(e.target.value) })}
              />
              <i aria-hidden />
            </>
          )}
        </div>
        {moved !== null && pair && (
          <div className="fddc-apply">
            <p>
              Send <b>{moved}%</b> to {pair[1].name} and <b>{100 - moved}%</b> to {pair[0].name}?
            </p>
            <button type="button" className="fddc-btn" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button type="button" className="fddc-btn" onClick={() => split(d, { [pair[1].id]: moved, [pair[0].id]: 100 - moved })}>
              Apply
            </button>
          </div>
        )}
      </div>
    );
  };

  const insideOf = (d: Deployment) => {
    if (waiting(d))
      return (
        <div className="fddc-about">
          <p data-problem={Boolean(d.problem) || undefined}>{d.problem ?? "It takes traffic as soon as it has started."}</p>
          {d.problem && onRetry && (
            <button type="button" className="fddc-btn" onClick={() => onRetry(d)}>
              Try again
            </button>
          )}
        </div>
      );
    return (
      <>
        <div className="fddc-about">
          <p>
            {d.note} {d.where && <span>{d.where}.</span>}
          </p>
          {onOpenModel && (
            <button type="button" className="fddc-btn" data-kind="link" onClick={() => onOpenModel(d)}>
              Open model
              <ArrowUpRight aria-hidden />
            </button>
          )}
        </div>
        {trafficOf(d)}
        <ul className="fddc-list fddc-versions" data-acts={Boolean(onTraffic) || undefined}>
          <li aria-hidden>
            <span>Version</span>
            <span>Traffic</span>
            <span>Errors</span>
            <span>Answers in</span>
            {onTraffic && <span>Action</span>}
          </li>
          {d.versions.map((v) => (
            <li key={v.id}>
              <p>
                <i aria-hidden style={{ background: colorOf(d, v) }} />
                <b>{v.name}</b>
                {v.note && <span data-quiet>{v.note}</span>}
              </p>
              <span data-quiet={!v.share || undefined}>{v.share ? `${v.share}%` : "None"}</span>
              <span data-problem={(v.share > 0 && (v.errors ?? 0) > errorLimit) || undefined}>
                {v.share > 0 && v.errors !== undefined && (
                  <>
                    {percent(v.errors)}
                    <small> errors</small>
                  </>
                )}
              </span>
              <span>{v.share > 0 && v.seconds !== undefined && seconds(v.seconds)}</span>
              {onTraffic &&
                (v.share < 100 ? (
                  <button type="button" className="fddc-btn" aria-label={`Send all traffic to ${v.name}`} onClick={() => split(d, { [v.id]: 100 })}>
                    Send all traffic
                  </button>
                ) : (
                  <span />
                ))}
            </li>
          ))}
        </ul>
        {Boolean(d.log?.length) && (
          <div className="fddc-panel fddc-log">
            <header>
              <h4>Log</h4>
              {onOpenLog && (
                <button type="button" className="fddc-btn" data-kind="link" onClick={() => onOpenLog(d)}>
                  Open log
                  <ArrowUpRight aria-hidden />
                </button>
              )}
            </header>
            <ol>
              {d.log!.map((l, i) => (
                <li key={i}>
                  <time dateTime={l.at}>{clockOf(l.at)}</time>
                  <span data-quiet>{l.version}</span>
                  <span data-problem={l.error || undefined}>{l.text}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </>
    );
  };

  const good = deployments.filter(well).length;

  return (
    <section
      className={className ? `fddc ${className}` : "fddc"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={deploymentConsoleTokensToStyle(resolveDeploymentConsoleTokens(size, tokens))}
      aria-label="Deployments"
      aria-busy={status === "loading" || undefined}
    >
      {full && !message && (
        <header className="fddc-head">
          <p>
            {ready ? (
              <strong>
                {good} of {deployments.length === 1 ? "1 model" : `${deployments.length} models`} running well
              </strong>
            ) : (
              <span className="fddc-title-wait" />
            )}
          </p>
          <SearchField value={query} label="Search models" disabled={!ready} onChange={setQuery} />
          {onCreate && (
            <button type="button" className="fddc-btn" data-kind="primary" disabled={!ready} onClick={onCreate}>
              <Plus aria-hidden />
              New deployment
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fddc-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "Your models didn’t load" : "Nothing deployed yet"}</strong>
            {message === "error" ? "They are still running. Check your connection and try again." : "Deploy a model to start answering with it."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fddc-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onCreate && (
            <button type="button" className="fddc-btn" data-kind="primary" onClick={onCreate}>
              <Plus aria-hidden />
              New deployment
            </button>
          )}
        </div>
      )}

      {!message && (
        <table className="fddc-table">
          <thead>
            <tr>
              {COLUMNS.map((c, i) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} onClick={() => setSort((s) => nextSort(s, c.key, c.key === "name"))} onKeyDown={sizes.onHeadKey}>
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
              [0, 1, 2, 3, 4].map((i) => (
                <tr key={i} className="fddc-wait">
                  <td colSpan={COLUMNS.length}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              shown.map((d) => {
                const open = opened === d.id;
                const errors = average(d, "errors");
                const bad = badHours(d);
                return (
                  <Fragment key={d.id}>
                    <tr
                      className="fddc-row"
                      data-deployment={d.id}
                      data-open={open || undefined}
                      style={sizes.heightOf(d.id)}
                      onClick={(e) => {
                        if (!(e.target as HTMLElement).closest("button")) toggle(d.id, e.currentTarget);
                      }}
                    >
                      <td data-col="name">
                        <div>
                          <button type="button" className="fddc-name" aria-expanded={open} aria-controls={open ? `${uid}-${d.id}` : undefined} onClick={(e) => toggle(d.id, e.currentTarget)} onKeyDown={(e) => sizes.onRowKey(e, d.id)}>
                            <span title={d.name}>{d.name}</span>
                            <ChevronDown aria-hidden />
                          </button>
                        </div>
                        {sizes.rowEdge(d.id)}
                      </td>
                      <td data-col="version">
                        <div>
                          {d.problem ? (
                            <span data-problem>Couldn’t start</span>
                          ) : d.starting !== undefined ? (
                            <span data-quiet>Starting, {Math.floor(d.starting * 100)}%</span>
                          ) : (
                            live(d)
                              .map((v) => v.name)
                              .join(" and ")
                          )}
                        </div>
                      </td>
                      <td data-col="hours">
                        <span className="fddc-hours" role="img" aria-label={bad ? `Too many errors in ${bad} of ${d.hours.length} hours` : "No hour with too many errors"}>
                          {d.hours.map((h, n) => (
                            <i key={n} data-hour={h === null ? undefined : h > errorLimit ? "bad" : "good"} title={h === null ? "No traffic" : `${percent(h)} errors, ${d.hours.length - n === 1 ? "this hour" : `${d.hours.length - 1 - n} hours ago`}`} />
                          ))}
                        </span>
                      </td>
                      <td data-col="errors">
                        <div data-problem={(!waiting(d) && errors > errorLimit) || undefined}>{!waiting(d) && percent(errors)}</div>
                      </td>
                      <td data-col="seconds">
                        <div>{!waiting(d) && seconds(average(d, "seconds"))}</div>
                      </td>
                      <td data-col="by">
                        <div className="fddc-who">
                          {d.deployedBy &&
                            (d.deployedBy.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img className="fddc-face" src={d.deployedBy.avatarUrl} alt="" />
                            ) : (
                              <i className="fddc-face" aria-hidden>
                                {d.deployedBy.name.slice(0, 1)}
                              </i>
                            ))}
                          {d.deployedBy && <span title={d.deployedBy.name}>{firstName(d.deployedBy.name)}</span>}
                          <time dateTime={d.deployedAt}>{dayOf(d.deployedAt, now)}</time>
                        </div>
                      </td>
                    </tr>
                    {open && (
                      <tr className="fddc-inside" id={`${uid}-${d.id}`}>
                        <td colSpan={COLUMNS.length}>
                          <div>
                            <div>{insideOf(d)}</div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            {ready && !shown.length && (
              <tr className="fddc-none">
                <td colSpan={COLUMNS.length}>
                  <p>Nothing matches “{query.trim()}”.</p>
                  <button type="button" className="fddc-btn" data-kind="link" onClick={() => setQuery("")}>
                    Show all models
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fddc-hidden" role="status">
        {ready && words.length > 0 ? `${shown.length} ${shown.length === 1 ? "model" : "models"}` : ""}
      </span>
    </section>
  );
}
