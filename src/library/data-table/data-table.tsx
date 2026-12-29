"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import type { DataColumn, DataRow, DataSet, DataTableProps, DataTableSize, DataTableSortKey, DataTableTokens, DataTableVariant, DataValue } from "./types";
import "./data-table.css";

export const DATA_TABLE_BASE_TOKENS: DataTableTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 58,
  cellHeight: 38,
  rowRadius: 9,
  gridHeight: 460,
  detailWidth: 264,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  pickedColor: "#e6f3fc",
  matchColor: "#fbe7a1",
  problemColor: "#c8321f",
};

export const DATA_TABLE_SIZES: Record<DataTableSize, Partial<DataTableTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 50, cellHeight: 32, detailWidth: 236 },
  md: { padding: 18, fontSize: 13, rowHeight: 58, cellHeight: 38, detailWidth: 264 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 68, cellHeight: 44, detailWidth: 300 },
};

export const DATA_TABLE_VARIANTS: Record<DataTableVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "Every dataset, and the rows inside the one you open" },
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
    "--fddt-picked": t.pickedColor,
    "--fddt-match": t.matchColor,
    "--fddt-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/* --------------------------------- Writing -------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. */
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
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

/** The rows of one dataset. Kept apart, so opening another one starts afresh. */
function Rows({ dataset, onBack, onLoadMore }: { dataset: DataSet; onBack?: () => void; onLoadMore?: (d: DataSet) => void }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; down: boolean } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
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
  const total = columns.reduce((sum, c) => sum + widthOf(c), 52);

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

  const said = find ? `${number(shown.length)} of ${part ? "the first " : ""}${many(rows.length, "row")} match` : part ? `First ${number(rows.length)} of ${many(count, "row")}` : many(count, "row");

  return (
    <div onKeyDown={onKey}>
      <header className="fddt-tools">
        {onBack && (
          <button type="button" className="fddt-back" aria-label="Back to all datasets" title="All datasets" onClick={onBack}>
            <ChevronLeft aria-hidden />
          </button>
        )}
        <p className="fddt-title">
          <strong title={dataset.name}>{dataset.name}</strong>
          <span>
            {many(count, "row")}, {many(columns.length, "column")}
          </span>
        </p>
        <SearchBox value={query} label={part ? "Search these rows" : "Search rows"} onChange={setQuery} />
      </header>

      <div className="fddt-body" data-detail={!!current || undefined}>
        <div className="fddt-scroll" ref={scroller} tabIndex={0} role="group" aria-label={`Rows of ${dataset.name}`}>
          <table className="fddt-grid" style={{ width: `max(100%, ${total}px)` }}>
            <colgroup>
              <col style={{ width: 52 }} />
              {columns.map((c) => (
                <col key={c.key} style={{ width: widthOf(c) }} />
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
                      <button type="button" data-on={on || undefined} onClick={() => sortBy(c.key)}>
                        <span>{c.name}</span>
                        <Arrow aria-hidden />
                      </button>
                      <small title={c.summary}>{c.summary}</small>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ row, i }) => (
                <tr key={i} data-row={i} data-on={i === picked || undefined} onClick={() => setPicked(i === picked ? null : i)}>
                  <td>
                    <button
                      type="button"
                      aria-label={`Row ${i + 1}, show all of it`}
                      aria-expanded={i === picked}
                      onClick={(e: MouseEvent) => {
                        e.stopPropagation();
                        setPicked(i === picked ? null : i);
                      }}
                    >
                      {i + 1}
                    </button>
                  </td>
                  {columns.map((c) => {
                    const text = write(row[c.key], c);
                    return (
                      <td key={c.key} data-type={c.type} data-none={!text || undefined}>
                        {text ? <Marked text={text} find={find} /> : "Empty"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <div className="fddt-none">
              <p>{find ? `Nothing matches “${query.trim()}”${part ? " in these rows" : ""}.` : "There are no rows in it yet."}</p>
              {find && (
                <button type="button" className="fddt-btn" onClick={() => setQuery("")}>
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

      <footer className="fddt-foot">
        <p role="status">
          {said}
          {part && by && !find && `, sorted among themselves`}
        </p>
        {part && onLoadMore && (
          <button type="button" className="fddt-btn" onClick={() => onLoadMore(dataset)}>
            Show more rows
          </button>
        )}
      </footer>
    </div>
  );
}

/* ---------------------------------- Table --------------------------------- */

const COLUMNS: { key: DataTableSortKey | "holds"; label: string }[] = [
  { key: "name", label: "Dataset" },
  { key: "holds", label: "What’s in it" },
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
  const root = useRef<HTMLElement>(null);

  const ready = status === "ready";
  const wanted = openId !== undefined ? openId : own;
  const inside = datasets.find((d) => d.id === wanted && !d.problem) ?? (variant === "rows" ? datasets.find((d) => !d.problem) : undefined);
  const named = datasets.some((d) => d.addedBy);

  const go = (id: string | null) => {
    const from = inside?.id;
    setOwn(id);
    onOpenChange?.(id);
    // The button that was pressed is gone, so the keyboard carries on from the matching one.
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(id ? ".fddt-back" : `[data-set="${CSS.escape(from ?? "")}"] button`)?.focus({ preventScroll: true }));
  };

  const find = query.trim().toLowerCase();
  const holds = (d: DataSet) => d.columns.map((c) => c.name).join(", ");
  const flip = sort.down ? -1 : 1;
  const shown = datasets
    .filter((d) => !find || `${d.name}\n${d.format}\n${holds(d)}`.toLowerCase().includes(find))
    .sort((a, b) => {
      const order =
        sort.key === "name" ? a.name.localeCompare(b.name, "en") : sort.key === "addedAt" ? Date.parse(a.addedAt) - Date.parse(b.addedAt) : a[sort.key] - b[sort.key];
      return order * flip || a.name.localeCompare(b.name, "en");
    });
  const sortBy = (key: DataTableSortKey) => setSort((s) => ({ key, down: s.key === key ? !s.down : key !== "name" }));

  const message = status === "error" ? "error" : ready && !datasets.length ? "empty" : null;

  return (
    <section
      ref={root}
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
            <button type="button" className="fddt-btn" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onAdd && (
            <button type="button" className="fddt-btn" data-main onClick={onAdd}>
              <Plus aria-hidden />
              Add dataset
            </button>
          )}
        </div>
      ) : ready && inside ? (
        <Rows key={inside.id} dataset={inside} onBack={variant === "full" ? () => go(null) : undefined} onLoadMore={onLoadMore} />
      ) : ready && variant === "rows" ? (
        <p>{datasets[0].problem}</p>
      ) : (
        <>
          <header className="fddt-tools">
            <p className="fddt-title">{ready ? <strong>{many(datasets.length, "dataset")}</strong> : <span className="fddt-wait" />}</p>
            <SearchBox value={query} label="Search names and columns" disabled={!ready} onChange={setQuery} />
            {onAdd && variant === "full" && (
              <button type="button" className="fddt-btn" data-main disabled={!ready} onClick={onAdd}>
                <Plus aria-hidden />
                Add dataset
              </button>
            )}
          </header>
          <table className="fddt-list">
            {ready && (
              <thead>
                <tr>
                  {COLUMNS.map((c) => {
                    const key = c.key;
                    const on = sort.key === key;
                    const Arrow = on && !sort.down ? ArrowUp : ArrowDown;
                    return (
                      <th key={key} scope="col" data-col={key} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
                        {key === "holds" ? (
                          c.label
                        ) : (
                          <button type="button" data-on={on || undefined} onClick={() => sortBy(key)}>
                            {key === "addedAt" && named ? "Added by" : c.label}
                            <Arrow aria-hidden />
                          </button>
                        )}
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
                  <tr key={d.id} data-set={d.id} data-shut={!!d.problem || undefined} onClick={d.problem ? undefined : () => go(d.id)}>
                    <td data-col="name">
                      {d.problem ? (
                        <b>
                          <Marked text={d.name} find={find} />
                        </b>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            go(d.id);
                          }}
                        >
                          <Marked text={d.name} find={find} />
                        </button>
                      )}
                      <small>
                        <Marked text={d.format} find={find} />
                      </small>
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
                        <td data-col="holds">
                          <span title={holds(d)}>
                            <Marked text={holds(d)} find={find} />
                          </span>
                          <small>{many(d.columns.length, "column")}</small>
                        </td>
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
                        <p>
                          {d.addedBy && <span>{d.addedBy.name}</span>}
                          <small>{dayOf(d.addedAt)}</small>
                        </p>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {ready && !shown.length && (
            <div className="fddt-none">
              <p>No dataset or column is called “{query.trim()}”.</p>
              <button type="button" className="fddt-btn" onClick={() => setQuery("")}>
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
