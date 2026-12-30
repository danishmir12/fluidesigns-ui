"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Download, Plus, Search, X } from "lucide-react";
import type { DataColumn, DataRow, DataSet, DataTableProps, DataTableSize, DataTableSortKey, DataTableTokens, DataTableVariant, DataValue } from "./types";
import "./data-table.css";

export const DATA_TABLE_BASE_TOKENS: DataTableTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  cellHeight: 36,
  rowRadius: 7,
  gridHeight: 380,
  detailWidth: 264,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  pickedColor: "#eef1fc",
  matchColor: "#fae08a",
  problemColor: "#c8321f",
};

export const DATA_TABLE_SIZES: Record<DataTableSize, Partial<DataTableTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, cellHeight: 31, detailWidth: 236 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, cellHeight: 36, detailWidth: 264 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54, cellHeight: 42, detailWidth: 300 },
};

export const DATA_TABLE_VARIANTS: Record<DataTableVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "Every dataset, with rows that open in the list" },
  rows: { label: "Rows only", description: "The rows of one dataset, for its own page" },
};

export function resolveDataTableTokens(size: DataTableSize = "md", overrides?: Partial<DataTableTokens>): DataTableTokens {
  return { ...DATA_TABLE_BASE_TOKENS, ...DATA_TABLE_SIZES[size], ...overrides };
}

export function dataTableTokensToStyle(t: Partial<DataTableTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fddt-radius": px(t.radius),
    "--fddt-pad": px(t.padding),
    "--fddt-font": px(t.fontSize),
    "--fddt-row": px(t.rowHeight),
    "--fddt-cell": px(t.cellHeight),
    "--fddt-row-radius": px(t.rowRadius),
    "--fddt-grid": px(t.gridHeight),
    "--fddt-detail": px(t.detailWidth),
    "--fddt-bg": t.background,
    "--fddt-border": t.borderColor,
    "--fddt-text": t.textColor,
    "--fddt-muted": t.mutedColor,
    "--fddt-primary": t.primaryColor,
    "--fddt-on-primary": t.primaryTextColor,
    "--fddt-picked": t.pickedColor,
    "--fddt-match": t.matchColor,
    "--fddt-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/* --------------------------------- Writing -------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. Without the year when it is the one given. */
const dayOf = (iso: string, year?: number) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${d.getUTCFullYear() === year ? "" : ` ${d.getUTCFullYear()}`}`;
};
const number = (n: number, decimals?: number) => {
  const [whole, part] = (decimals === undefined ? String(Math.abs(n)) : Math.abs(n).toFixed(decimals)).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${part ? `.${part}` : ""}`;
};
const many = (n: number, one: string) => `${number(n)} ${one}${n === 1 ? "" : "s"}`;
const sizeOf = (bytes: number) => {
  if (bytes < 1000) return many(bytes, "byte");
  const step = bytes < 1e6 ? 1 : bytes < 1e9 ? 2 : 3;
  const n = bytes / 1000 ** step;
  return `${n < 10 ? Math.round(n * 10) / 10 : Math.round(n)} ${["", "KB", "MB", "GB"][step]}`;
};
const plain = (v: string | number | boolean | null) => (v === null ? "Empty" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));

/** A value as people read it. An empty string means there is nothing there. */
function write(value: DataValue | undefined, column: DataColumn): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) => `${k} ${plain(v)}`)
      .join(", ");
  if (typeof value === "number") return `${value < 0 ? "−" : ""}${column.prefix ?? ""}${number(value, column.decimals)}`;
  if (column.type === "date" && typeof value === "string") return dayOf(value);
  return plain(value);
}

/** Nothing always comes last, whichever way it is sorted. */
function compare(a: DataValue | undefined, b: DataValue | undefined, column: DataColumn, flip: number) {
  const x = write(a, column);
  const y = write(b, column);
  if (!x || !y) return Number(!x) - Number(!y);
  if (typeof a === "number" && typeof b === "number") return (a - b) * flip;
  if (column.type === "date") return (Date.parse(String(a)) - Date.parse(String(b))) * flip;
  return x.localeCompare(y, "en", { numeric: true }) * flip;
}

/** The text, with what was searched for marked. */
function Marked({ text, find }: { text: string; find: string }) {
  if (!find) return text;
  const parts: ReactNode[] = [];
  const low = text.toLowerCase();
  let from = 0;
  for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, from)) {
    if (at > from) parts.push(text.slice(from, at));
    parts.push(<mark key={at}>{text.slice(at, at + find.length)}</mark>);
    from = at + find.length;
  }
  return [...parts, text.slice(from)];
}

/* --------------------------------- Resizing -------------------------------- */

/** Follows the pointer from a press on a handle until it is let go. */
function follow(e: PointerEvent<HTMLElement>, along: "x" | "y", move: (by: number) => void) {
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
  };
  el.setPointerCapture(e.pointerId);
  el.dataset.held = "";
  el.addEventListener("pointermove", on);
  el.addEventListener("lostpointercapture", off);
}

/** The edge people drag. The same is done from the keyboard with Shift and the arrows, on the button beside it. */
function Edge({ along, onStart, onReset }: { along: "x" | "y"; onStart: (el: HTMLElement) => (by: number) => void; onReset: () => void }) {
  return (
    <span
      className="fddt-edge"
      data-along={along}
      aria-hidden
      onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))}
      onDoubleClick={onReset}
      onClick={(e) => e.stopPropagation()}
    />
  );
}
const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** The narrowest a column goes: the first four letters of its heading stay readable, and a short one stays whole. */
function leastOf(th: HTMLElement) {
  const label = th.querySelector("button > span");
  const text = label?.firstChild;
  if (!label || !text) return 64;
  const long = text.textContent!.length > 5;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, long ? 4 : text.textContent!.length);
  const { paddingLeft, paddingRight, fontSize } = getComputedStyle(th);
  // Beside the letters: the dots, the sort arrow and its gap.
  return Math.ceil(range.getBoundingClientRect().width + (long ? parseFloat(fontSize) : 0) + 17 + parseFloat(paddingLeft) + parseFloat(paddingRight));
}

/** Widths of a list that always fills its frame: what one column gains, the next one gives. In percent, so they keep when the frame changes. */
function shareWidths(el: HTMLElement, set: (w: Record<string, number>) => void) {
  const th = el.closest("th")!;
  const cells = ([...th.parentElement!.children] as HTMLElement[]).filter((c) => c.dataset.col !== "menu");
  const from = cells.map((c) => c.getBoundingClientRect().width);
  const total = th.parentElement!.getBoundingClientRect().width;
  const i = cells.indexOf(th);
  if (i + 1 >= cells.length) return () => {};
  const least = [cells[i], cells[i + 1]].map((c) => leastOf(c));
  return (by: number) => {
    const d = between(by, Math.min(0, least[0] - from[i]), Math.max(0, from[i + 1] - least[1]));
    set(Object.fromEntries(cells.map((c, n) => [c.dataset.col, ((from[n] + (n === i ? d : n === i + 1 ? -d : 0)) / total) * 100])));
  };
}

/* ---------------------------------- Parts --------------------------------- */

function SearchBox({ value, label, disabled, onChange }: { value: string; label: string; disabled?: boolean; onChange: (v: string) => void }) {
  return (
    <label className="fddt-search">
      <Search aria-hidden />
      <input
        type="text"
        value={value}
        placeholder={label}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !value) return;
          e.stopPropagation();
          onChange("");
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

const WIDTHS: Record<DataColumn["type"], number> = { text: 170, number: 112, date: 124, boolean: 96, object: 250 };
const widthOf = (c: DataColumn) => c.width ?? WIDTHS[c.type];

/** The nearest thing around it that scrolls, or the page. */
function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return window;
}

/** The rows of one dataset. Kept apart, so opening another one starts afresh. */
function Rows({ dataset, titled, onLoadMore, onDownload }: { dataset: DataSet; titled?: boolean } & Pick<DataTableProps, "onLoadMore" | "onDownload">) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; down: boolean } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [widths, setWidths] = useState<Record<string, number> | null>(null);
  const [heights, setHeights] = useState<Record<number, number>>({});
  const scroller = useRef<HTMLDivElement>(null);

  const { columns, rows, count } = dataset;
  const find = query.trim().toLowerCase();
  const by = sort && columns.find((c) => c.key === sort.key);
  const shown = rows
    .map((row, i) => ({ row, i }))
    .filter(({ row }) => !find || columns.some((c) => write(row[c.key], c).toLowerCase().includes(find)));
  if (by) shown.sort((a, b) => compare(a.row[by.key], b.row[by.key], by, sort.down ? -1 : 1) || a.i - b.i);

  const at = shown.findIndex((r) => r.i === picked);
  const current: { row: DataRow; i: number } | undefined = shown[at];
  const part = rows.length < count;
  const wide = (c: DataColumn) => widths?.[c.key] ?? widthOf(c);
  const total = columns.reduce((sum, c) => sum + wide(c), 52);

  // Every column keeps the width it has on screen, and only this one changes.
  const pullColumn = (el: HTMLElement, key: string) => {
    const cells = [...el.closest("tr")!.children].slice(1);
    const now = Object.fromEntries(columns.map((c, i) => [c.key, cells[i].getBoundingClientRect().width]));
    const least = leastOf(el.closest("th")!);
    return (by: number) => setWidths({ ...now, [key]: between(now[key] + by, least, 720) });
  };
  const pullRow = (el: HTMLElement, i: number) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [i]: between(from + by, 26, 320) }));
  };

  // First press sorts upwards, the second downwards, the third puts the rows back in order.
  const sortBy = (key: string) => setSort((s) => (s?.key !== key ? { key, down: false } : s.down ? null : { key, down: true }));
  const step = (to: number) => {
    const next = shown[to];
    if (!next) return;
    setPicked(next.i);
    scroller.current?.querySelector(`[data-row="${next.i}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && current) {
      e.preventDefault();
      scroller.current?.querySelector<HTMLElement>(`[data-row="${current.i}"] button`)?.focus();
      setPicked(null);
    }
  };

  const said = find ? `${number(shown.length)} of ${many(rows.length, "row")}` : part ? `${number(rows.length)} of ${many(count, "row")}` : many(count, "row");

  return (
    <div onKeyDown={onKey}>
      <header className="fddt-tools">
        <p className="fddt-title">
          {titled && <strong title={dataset.name}>{dataset.name}</strong>}
          <span role="status">
            {said}
          </span>
        </p>
        {onDownload && rows.length > 0 && (
          <button type="button" className="fddt-btn" data-kind="link" onClick={() => onDownload(dataset)}>
            <Download aria-hidden />
            Download
          </button>
        )}
        <SearchBox value={query} label="Search rows" onChange={setQuery} />
      </header>

      <div className="fddt-body" data-detail={!!current || undefined}>
        <div className="fddt-scroll" ref={scroller} tabIndex={0} role="group" aria-label={`Rows of ${dataset.name}`}>
          <table className="fddt-grid" style={{ width: widths ? total : `max(100%, ${total}px)` }}>
            <colgroup>
              <col style={{ width: 52 }} />
              {columns.map((c) => (
                <col key={c.key} style={{ width: wide(c) }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th scope="col">
                  <span className="fddt-hidden">Row</span>
                </th>
                {columns.map((c) => {
                  const on = by === c;
                  const Arrow = on && sort?.down ? ArrowDown : ArrowUp;
                  return (
                    <th key={c.key} scope="col" data-type={c.type} aria-sort={on ? (sort?.down ? "descending" : "ascending") : undefined}>
                      <button
                        type="button"
                        data-on={on || undefined}
                        title={c.summary}
                        onClick={() => sortBy(c.key)}
                        onKeyDown={(e) => {
                          if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
                          e.preventDefault();
                          pullColumn(e.currentTarget, c.key)(e.key === "ArrowRight" ? 16 : -16);
                        }}
                      >
                        <span>{c.name}</span>
                        <Arrow aria-hidden />
                      </button>
                      <Edge along="x" onStart={(el) => pullColumn(el, c.key)} onReset={() => setWidths((w) => w && { ...w, [c.key]: widthOf(c) })} />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ row, i }) => (
                <tr key={i} data-row={i} data-on={i === picked || undefined} data-sized={!!heights[i] || undefined} style={heights[i] ? ({ "--fddt-cell": `${heights[i]}px` } as CSSProperties) : undefined} onClick={() => setPicked(i === picked ? null : i)}>
                  <td>
                    <button
                      type="button"
                      aria-label={`Row ${i + 1}, show all of it`}
                      aria-expanded={i === picked}
                      onClick={(e: MouseEvent) => {
                        e.stopPropagation();
                        setPicked(i === picked ? null : i);
                      }}
                      onKeyDown={(e) => {
                        if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                        e.preventDefault();
                        pullRow(e.currentTarget, i)(e.key === "ArrowDown" ? 18 : -18);
                      }}
                    >
                      {i + 1}
                    </button>
                  </td>
                  {columns.map((c, n) => {
                    const text = write(row[c.key], c);
                    return (
                      <td key={c.key} data-type={c.type} data-none={!text || undefined}>
                        <div>{text ? <Marked text={text} find={find} /> : "Empty"}</div>
                        {n === 0 && <Edge along="y" onStart={(el) => pullRow(el, i)} onReset={() => setHeights((h) => ({ ...h, [i]: 0 }))} />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {part && onLoadMore && !find && (
            <div className="fddt-end">
              <button type="button" className="fddt-btn" data-kind="link" onClick={() => onLoadMore(dataset)}>
                Show more
              </button>
            </div>
          )}
          {!shown.length && (
            <div className="fddt-none">
              <p>{find ? `Nothing matches “${query.trim()}”.` : "There are no rows in it yet."}</p>
              {find && (
                <button type="button" className="fddt-btn" data-kind="link" onClick={() => setQuery("")}>
                  Show all rows
                </button>
              )}
            </div>
          )}
        </div>

        {current && (
          <aside className="fddt-detail" aria-label={`Row ${current.i + 1}`}>
            <div>
              <strong>Row {number(current.i + 1)}</strong>
              <button type="button" aria-label="Previous row" disabled={at === 0} onClick={() => step(at - 1)}>
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" aria-label="Next row" disabled={at === shown.length - 1} onClick={() => step(at + 1)}>
                <ChevronRight aria-hidden />
              </button>
              <button type="button" aria-label="Close" onClick={() => setPicked(null)}>
                <X aria-hidden />
              </button>
            </div>
            <dl>
              {columns.map((c) => {
                const value = current.row[c.key];
                const text = write(value, c);
                return (
                  <div key={c.key}>
                    <dt>{c.name}</dt>
                    {value !== null && typeof value === "object" ? (
                      <dd>
                        <ul>
                          {Object.entries(value).map(([k, v]) => (
                            <li key={k}>
                              <span>{k}</span>
                              <span data-none={v === null || undefined}>
                                <Marked text={plain(v)} find={find} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </dd>
                    ) : (
                      <dd data-none={!text || undefined}>{text ? <Marked text={text} find={find} /> : "Empty"}</dd>
                    )}
                  </div>
                );
              })}
            </dl>
          </aside>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- Table --------------------------------- */

const COLUMNS: { key: DataTableSortKey; label: string }[] = [
  { key: "name", label: "Dataset" },
  { key: "format", label: "Type" },
  { key: "count", label: "Rows" },
  { key: "bytes", label: "Size" },
  { key: "addedAt", label: "Added" },
];

export function DataTable({
  datasets,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onLoadMore,
  onDownload,
  onAdd,
  onRetry,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: DataTableProps) {
  const [own, setOwn] = useState<string | null>(defaultOpenId);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: DataTableSortKey; down: boolean }>({ key: "addedAt", down: true });
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const uid = useId();
  // A dataset above that closes would pull the pressed one away from the pointer, so it is put back.
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);

  const ready = status === "ready";
  const wanted = openId !== undefined ? openId : own;
  const inside = datasets.find((d) => d.id === wanted && !d.problem) ?? (variant === "rows" ? datasets.find((d) => !d.problem) : undefined);
  const opened = inside?.id;
  const named = datasets.some((d) => d.addedBy);

  useLayoutEffect(() => {
    if (!held.current) return;
    const { row, top } = held.current;
    held.current = null;
    const moved = row.getBoundingClientRect().top - top;
    if (row.isConnected && Math.abs(moved) > 1) scrollerOf(row).scrollBy({ top: moved, behavior: "instant" });
  }, [opened]);

  const toggle = (id: string, el: HTMLElement) => {
    const row = el.closest("tr");
    if (row) held.current = { row, top: row.getBoundingClientRect().top };
    const next = opened === id ? null : id;
    setOwn(next);
    onOpenChange?.(next);
  };

  const newest = Math.max(...datasets.map((d) => new Date(d.addedAt).getUTCFullYear()));
  const find = query.trim().toLowerCase();
  /** The columns that were searched for, when it isn't the name that matches. */
  const holds = (d: DataSet) => (!find || d.name.toLowerCase().includes(find) ? "" : d.columns.map((c) => c.name).filter((n) => n.toLowerCase().includes(find)).join(", "));
  const flip = sort.down ? -1 : 1;
  const shown = datasets
    .filter((d) => !find || d.name.toLowerCase().includes(find) || holds(d))
    .sort((a, b) => {
      const order =
        sort.key === "name" || sort.key === "format" ? a[sort.key].localeCompare(b[sort.key], "en") : sort.key === "addedAt" ? Date.parse(a.addedAt) - Date.parse(b.addedAt) : a[sort.key] - b[sort.key];
      return order * flip || a.name.localeCompare(b.name, "en");
    });
  const sortBy = (key: DataTableSortKey) => setSort((s) => ({ key, down: s.key === key ? !s.down : key !== "name" && key !== "format" }));
  const pullRow = (el: HTMLElement, id: string) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [id]: between(from + by, 34, 200) }));
  };

  const message = status === "error" ? "error" : ready && !datasets.length ? "empty" : null;

  return (
    <section
      className={className ? `fddt ${className}` : "fddt"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={dataTableTokensToStyle(resolveDataTableTokens(size, tokens))}
      aria-label="Data"
      aria-busy={status === "loading" || undefined}
    >
      {message ? (
        <div className="fddt-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "Your data didn’t load" : "No datasets yet"}</strong>
            {message === "error" ? "Nothing is lost. Check your connection and try again." : "Add a CSV, a JSON file or a table from your database."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fddt-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onAdd && (
            <button type="button" className="fddt-btn" data-kind="primary" onClick={onAdd}>
              <Plus aria-hidden />
              Add dataset
            </button>
          )}
        </div>
      ) : ready && inside && variant === "rows" ? (
        <Rows key={inside.id} dataset={inside} titled onLoadMore={onLoadMore} onDownload={onDownload} />
      ) : ready && variant === "rows" ? (
        <p>{datasets[0].problem}</p>
      ) : (
        <>
          <header className="fddt-tools">
            <p className="fddt-title">
              {ready ? (
                <strong>{many(datasets.length, "dataset")}</strong>
              ) : (
                <span className="fddt-wait" />
              )}
            </p>
            <SearchBox value={query} label="Search datasets" disabled={!ready} onChange={setQuery} />
            {onAdd && variant === "full" && (
              <button type="button" className="fddt-btn" data-kind="primary" disabled={!ready} onClick={onAdd}>
                <Plus aria-hidden />
                Add dataset
              </button>
            )}
          </header>
          <table className="fddt-list">
            {ready && (
              <thead>
                <tr>
                  {COLUMNS.map((c, i) => {
                    const key = c.key;
                    const on = sort.key === key;
                    const Arrow = on && !sort.down ? ArrowUp : ArrowDown;
                    return (
                      <th key={key} scope="col" data-col={key} style={widths[key] ? ({ "--w": `${widths[key]}%` } as CSSProperties) : undefined} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
                        <button
                          type="button"
                          data-on={on || undefined}
                          onClick={() => sortBy(key)}
                          onKeyDown={(e) => {
                            if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
                            e.preventDefault();
                            shareWidths(e.currentTarget, setWidths)(e.key === "ArrowRight" ? 16 : -16);
                          }}
                        >
                          <span>{key === "addedAt" && named ? "Added by" : c.label}</span>
                          <Arrow aria-hidden />
                        </button>
                        {i < COLUMNS.length - 1 && <Edge along="x" onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />}
                      </th>
                    );
                  })}
                </tr>
              </thead>
            )}
            <tbody>
              {!ready &&
                [0, 1, 2, 3, 4, 5].map((i) => (
                  <tr key={i}>
                    <td colSpan={COLUMNS.length}>
                      <span className="fddt-wait" />
                    </td>
                  </tr>
                ))}
              {ready &&
                shown.map((d) => (
                  <Fragment key={d.id}>
                    <tr data-set={d.id} data-shut={!!d.problem || undefined} data-open={opened === d.id || undefined} style={heights[d.id] ? ({ "--fddt-row": `${heights[d.id]}px` } as CSSProperties) : undefined} onClick={d.problem ? undefined : (e) => toggle(d.id, e.currentTarget)}>
                      <td data-col="name">
                        {d.problem ? (
                          <b>
                            <Marked text={d.name} find={find} />
                          </b>
                        ) : (
                          <button
                            type="button"
                            aria-expanded={opened === d.id}
                            aria-controls={opened === d.id ? `${uid}-${d.id}` : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggle(d.id, e.currentTarget);
                            }}
                            onKeyDown={(e) => {
                              if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                              e.preventDefault();
                              pullRow(e.currentTarget, d.id)(e.key === "ArrowDown" ? 8 : -8);
                            }}
                          >
                            <span title={d.name}>
                              <Marked text={d.name} find={find} />
                            </span>
                            <ChevronDown aria-hidden />
                          </button>
                        )}
                        {holds(d) && (
                          <small>
                            <Marked text={holds(d)} find={find} />
                          </small>
                        )}
                        <Edge along="y" onStart={(el) => pullRow(el, d.id)} onReset={() => setHeights((h) => ({ ...h, [d.id]: 0 }))} />
                      </td>
                      {d.problem ? (
                        <td colSpan={3} data-col="problem">
                          <div>
                            <span>{d.problem}</span>
                            {onRetry && (
                              <button type="button" className="fddt-btn" onClick={() => onRetry(d)}>
                                Try again
                              </button>
                            )}
                          </div>
                        </td>
                      ) : (
                        <>
                          <td data-col="format">{d.format}</td>
                          <td data-col="count">{number(d.count)}</td>
                          <td data-col="bytes">{sizeOf(d.bytes)}</td>
                        </>
                      )}
                      <td data-col="addedAt">
                        <div>
                          {d.addedBy &&
                            (d.addedBy.avatarUrl ? (
                              // Plain <img>: the library stays framework-free.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={d.addedBy.avatarUrl} alt="" />
                            ) : (
                              <i aria-hidden>{d.addedBy.name.slice(0, 1)}</i>
                            ))}
                          {d.addedBy && <span title={d.addedBy.name}>{d.addedBy.name.split(" ")[0]}</span>}
                          <time dateTime={d.addedAt}>{dayOf(d.addedAt, newest)}</time>
                        </div>
                      </td>
                    </tr>
                    {opened === d.id && (
                      <tr className="fddt-inside" id={`${uid}-${d.id}`}>
                        <td colSpan={COLUMNS.length}>
                          <div>
                            <div>
                              <Rows dataset={d} onLoadMore={onLoadMore} onDownload={onDownload} />
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
            </tbody>
          </table>
          {ready && !shown.length && (
            <div className="fddt-none">
              <p>No dataset or column is called “{query.trim()}”.</p>
              <button type="button" className="fddt-btn" data-kind="link" onClick={() => setQuery("")}>
                Show all datasets
              </button>
            </div>
          )}
          <span className="fddt-hidden" role="status">
            {find && many(shown.length, "dataset")}
          </span>
        </>
      )}
    </section>
  );
}
