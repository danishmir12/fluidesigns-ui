"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronDown, Download, Ellipsis, Plus, Search, UserRound, X } from "lucide-react";
import type { Dataset, DatasetLabel, DatasetPerson, DatasetPreview, DatasetSort, DatasetSortKey, DatasetTableProps, DatasetTableSize, DatasetTableTokens, DatasetTableVariant, DatasetTask } from "./types";
import "./dataset-table.css";

export const DATASET_TABLE_BASE_TOKENS: DatasetTableTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  rowRadius: 7,
  thumbWidth: 48,
  barHeight: 20,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  labelledColor: "#a5d8b0",
  problemColor: "#c8321f",
};

export const DATASET_TABLE_SIZES: Record<DatasetTableSize, Partial<DatasetTableTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, thumbWidth: 42, barHeight: 18 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, thumbWidth: 48, barHeight: 20 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54, thumbWidth: 56, barHeight: 24 },
};

export const DATASET_TABLE_VARIANTS: Record<DatasetTableVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "A heading, search and a small picture of each dataset" },
  compact: { label: "Compact", description: "The rows alone, for a page with its own search" },
};

export function resolveDatasetTableTokens(size: DatasetTableSize = "md", overrides?: Partial<DatasetTableTokens>): DatasetTableTokens {
  return { ...DATASET_TABLE_BASE_TOKENS, ...DATASET_TABLE_SIZES[size], ...overrides };
}

export function datasetTableTokensToStyle(t: Partial<DatasetTableTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdds-radius": px(t.radius),
    "--fdds-pad": px(t.padding),
    "--fdds-font": px(t.fontSize),
    "--fdds-row": px(t.rowHeight),
    "--fdds-row-radius": px(t.rowRadius),
    "--fdds-thumb": px(t.thumbWidth),
    "--fdds-block": px(t.barHeight),
    "--fdds-bg": t.background,
    "--fdds-border": t.borderColor,
    "--fdds-text": t.textColor,
    "--fdds-muted": t.mutedColor,
    "--fdds-primary": t.primaryColor,
    "--fdds-on-primary": t.primaryTextColor,
    "--fdds-labelled": t.labelledColor,
    "--fdds-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. The year only when it isn't the newest one in the list. */
const dayOf = (iso: string, year?: number) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${d.getUTCFullYear() === year ? "" : ` ${d.getUTCFullYear()}`}`;
};
const firstName = (name: string) => name.split(" ")[0];
const number = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Whole blocks out of ten. The last one only fills when everything is done, and the first as soon as something is. */
const blocksOf = (d: Dataset) => (d.labelled > 0 ? Math.max(1, Math.floor(shareOf(d) * 10 + 1e-9)) : 0);
/** Rounded down, so 100% only ever means all of them. */
const percent = (share: number) => `${Math.floor(share * 100 + 1e-9)}%`;
const shareOf = (d: Dataset) => (d.count ? d.labelled / d.count : 0);
const many = (d: Dataset, n: number) => `${number(n)} ${(d.unit ?? ["item", "items"])[n === 1 ? 0 : 1]}`;

/** What is left to do in a dataset, done tasks left out. */
export function datasetTasks(d: Dataset): DatasetTask[] {
  if (d.problem || d.importing !== undefined) return [];
  return (d.tasks ?? [{ id: "label", count: d.count - d.labelled, about: "without a label", action: "Start labelling" }]).filter((t) => t.count > 0);
}
/** Datasets nobody can work on yet sort below the ones that are done. */
const left = (d: Dataset) => (d.problem || d.importing !== undefined || !d.count ? -1 : datasetTasks(d).reduce((n, t) => n + t.count, 0));

const COLUMNS: { key: DatasetSortKey; label: string }[] = [
  { key: "name", label: "Dataset" },
  { key: "count", label: "Items" },
  { key: "labelled", label: "Labelled" },
  { key: "left", label: "Left to do" },
  { key: "updatedAt", label: "Last updated" },
];

function compare(a: Dataset, b: Dataset, key: DatasetSortKey) {
  if (key === "name") return a.name.localeCompare(b.name, "en");
  if (key === "updatedAt") return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
  if (key === "count") return a.count - b.count;
  return key === "left" ? left(a) - left(b) : shareOf(a) - shareOf(b);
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
      className="fdds-edge"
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

/** What these hold is wider than their heading: a picture with a name, blocks with a percentage. */
const ROOM: Record<string, number> = { name: 150, labelled: 138 };

/** Widths of a list that always fills its frame: what one column gains, the next one gives. In percent, so they keep when the frame changes. */
function shareWidths(el: HTMLElement, set: (w: Record<string, number>) => void) {
  const th = el.closest("th")!;
  const cells = ([...th.parentElement!.children] as HTMLElement[]).filter((c) => c.dataset.col !== "menu");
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

function Wave({ peaks }: { peaks: number[] }) {
  return (
    <svg className="fdds-wave" viewBox={`0 0 ${peaks.length * 3 - 1} 40`} preserveAspectRatio="none" aria-hidden>
      {peaks.map((p, i) => {
        const h = Math.max(2, p * 40);
        return <rect key={i} x={i * 3} y={20 - h / 2} width={2} height={h} />;
      })}
    </svg>
  );
}

function Thumb({ preview }: { preview?: DatasetPreview }) {
  return (
    <span className="fdds-thumb" data-type={preview?.type} aria-hidden>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview?.type === "picture" && <img src={preview.src} alt="" loading="lazy" />}
      {preview?.type === "sound" && <Wave peaks={preview.peaks.slice(0, 18)} />}
      {preview?.type === "text" && <span>{preview.text}</span>}
      {preview?.type === "rows" && <span>{preview.rows.slice(0, 4).map((r) => r.join("  ")).join("\n")}</span>}
    </span>
  );
}

function Face({ person }: { person: { name: string; avatarUrl?: string } }) {
  // eslint-disable-next-line @next/next/no-img-element
  return person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : <i aria-hidden>{person.name.slice(0, 1)}</i>;
}

/** Who is doing a task, and the way to give it to someone else. */
function Assign({ people, value, about, onChange }: { people: DatasetPerson[]; value?: string; about: string; onChange: (id: string | null) => void }) {
  const person = people.find((p) => p.id === value);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdds-give" aria-label={person ? `${about}: assigned to ${person.name}` : `${about}: assigned to no one yet`}>
        {person ? <Face person={person} /> : <UserRound aria-hidden />}
        <span>
          <small>Assigned to </small>
          <b data-none={!person || undefined}>{person ? firstName(person.name) : "No one yet"}</b>
        </span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content className="fdds-menu" align="start" sideOffset={4} collisionPadding={8}>
        <DropdownMenu.RadioGroup value={value ?? ""} onValueChange={(v) => onChange(v || null)}>
          {people.map((p) => (
            <DropdownMenu.RadioItem key={p.id} value={p.id}>
              <Face person={p} />
              <span>{p.name}</span>
              <DropdownMenu.ItemIndicator>
                <Check aria-hidden />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          ))}
          {person && (
            <DropdownMenu.RadioItem value="">
              <span>No one</span>
            </DropdownMenu.RadioItem>
          )}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** The same soft colours as the label timelines. */
const PALETTE = ["#bce3f8", "#fae08a", "#c1e7bb", "#d8cbfb", "#fbc8b6", "#fab9d3", "#b4e6dc", "#f8cd96", "#c9d3fb", "#e2d5c3"];

/** How often each label was used, most used first. */
function Labels({ labels, unit, children }: { labels: DatasetLabel[]; unit: (n: number) => string; children?: ReactNode }) {
  const sorted = labels
    .map((l, i) => ({ ...l, color: l.color ?? PALETTE[i % PALETTE.length] }))
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count);
  if (!sorted.length && !children) return null;
  return (
    <div className="fdds-labels">
      <header>
        <h4>Labels so far</h4>
        {children}
      </header>
      <ul>
        {sorted.map((l) => (
          <li key={l.name} title={`${l.name}, ${unit(l.count)}`}>
            <span>{l.name}</span>
            <p>
              <i style={{ "--share": l.count / sorted[0].count, background: l.color } as CSSProperties} />
              {number(l.count)}
              {/* Under a tenth of the most used label: too few to learn from beside it. */}
              {l.count < sorted[0].count / 10 && <span>Too few</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The nearest thing around it that scrolls, or the page. */
function scroller(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return window;
}

export function DatasetTable({
  datasets,
  openId,
  defaultOpenId = null,
  onOpenChange,
  defaultSort = { key: "updatedAt", direction: "desc" },
  people = [],
  onAssign,
  onStart,
  onDownload,
  onOpenDataset,
  onCreate,
  onRetry,
  onReload,
  actions = [],
  onAction,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: DatasetTableProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | null>(defaultOpenId);
  const [sort, setSort] = useState<DatasetSort>(defaultSort);
  const [query, setQuery] = useState("");
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});

  // A row above that closes would pull the pressed one away from the pointer, so it is put back.
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);

  const full = variant === "full";
  const ready = status === "ready";
  const menu = actions.length > 0;
  const named = datasets.some((d) => d.updatedBy);
  const span = COLUMNS.length + (menu ? 1 : 0);
  const opened = openId !== undefined ? openId : own;

  const words = full ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  const found = datasets.filter((d) => {
    const about = `${d.name} ${d.kind} ${d.description ?? ""} ${d.id}`.toLowerCase();
    return words.every((w) => about.includes(w));
  });
  const flip = sort.direction === "asc" ? 1 : -1;
  const shown = found.sort((a, b) => compare(a, b, sort.key) * flip || a.name.localeCompare(b.name, "en"));

  useLayoutEffect(() => {
    if (!held.current) return;
    const { row, top } = held.current;
    held.current = null;
    const moved = row.getBoundingClientRect().top - top;
    if (row.isConnected && Math.abs(moved) > 1) scroller(row).scrollBy({ top: moved, behavior: "instant" });
  }, [opened]);

  const toggle = (id: string, el: HTMLElement) => {
    const row = el.closest("tr");
    if (row) held.current = { row, top: row.getBoundingClientRect().top };
    const next = opened === id ? null : id;
    setOwn(next);
    onOpenChange?.(next);
  };
  // The whole row opens it; what is inside keeps its own click.
  const onRow = (e: MouseEvent<HTMLElement>, id: string) => {
    if (!(e.target as HTMLElement).closest("button, a, [role=menu]")) toggle(id, e.currentTarget);
  };
  const sortBy = (key: DatasetSortKey) =>
    setSort((s) => (s.key === key ? { key, direction: s.direction === "asc" ? "desc" : "asc" } : { key, direction: key === "name" ? "asc" : "desc" }));
  // The picture grows with its row.
  const heightOf = (id: string) => (heights[id] ? ({ "--fdds-row": `${heights[id]}px`, "--fdds-thumb": `${between((heights[id] - 18) * 1.6, 32, 150)}px` } as CSSProperties) : undefined);
  const pullRow = (el: HTMLElement, id: string) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [id]: between(from + by, 34, 200) }));
  };
  const onRowKey = (e: KeyboardEvent<HTMLElement>, id: string) => {
    if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    pullRow(e.currentTarget, id)(e.key === "ArrowDown" ? 8 : -8);
  };
  const onHeadKey = (e: KeyboardEvent<HTMLElement>) => {
    if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    shareWidths(e.currentTarget, setWidths)(e.key === "ArrowRight" ? 16 : -16);
  };
  const newest = Math.max(...datasets.map((d) => new Date(d.updatedAt).getUTCFullYear()));

  const done = datasets.filter((d) => left(d) === 0).length;

  const message = status === "error" ? "error" : ready && !datasets.length ? "empty" : null;

  const leftOf = (d: Dataset) => {
    if (d.problem) return <span data-problem>Couldn’t copy in</span>;
    if (d.importing !== undefined) return <span data-quiet>Copying in, {percent(d.importing)}</span>;
    if (!d.count) return <span data-quiet>Nothing in it yet</span>;
    return left(d) ? <span>{many(d, left(d))}</span> : <span>Ready to use</span>;
  };

  /** Why there is nothing to do here yet. */
  const waitOf = (d: Dataset) => {
    if (d.problem) return <span data-problem>{d.problem}</span>;
    if (d.importing !== undefined) return "You can start labelling once everything is in.";
    return d.count ? null : "Add something to it to start labelling.";
  };

  const insideOf = (d: Dataset) => {
    const tasks = datasetTasks(d);
    const wait = waitOf(d);
    const download = onDownload && d.labelled > 0 && !wait;
    return (
      <>
        <div className="fdds-about">
          <p>{wait ?? d.description}</p>
          {d.problem && onRetry && (
            <button type="button" className="fdds-btn" onClick={() => onRetry(d)}>
              Try again
            </button>
          )}
          {!d.problem && onOpenDataset && (
            <button type="button" className="fdds-btn" data-kind="link" onClick={() => onOpenDataset(d)}>
              Open dataset
              <ArrowUpRight aria-hidden />
            </button>
          )}
        </div>
        {!wait && (
          <>
            {tasks.length > 0 && (
              <ul className="fdds-tasks" data-assign={(onAssign && people.length > 0) || undefined}>
                <li aria-hidden>
                  <span>To do</span>
                  {onAssign && people.length > 0 && <span>Assigned to</span>}
                  {onStart && <span>Action</span>}
                </li>
                {tasks.map((t) => (
                  <li key={t.id}>
                    <p>
                      <b>{many(d, t.count)}</b> {t.about}
                    </p>
                    {onAssign && people.length > 0 && <Assign people={people} value={t.assigneeId} about={`${many(d, t.count)} ${t.about}`} onChange={(id) => onAssign(t, id, d)} />}
                    {onStart && (
                      <button type="button" className="fdds-btn" onClick={() => onStart(t, d)}>
                        {t.action}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Labels labels={d.labels ?? []} unit={(n) => many(d, n)}>
              {download && (
                <button type="button" className="fdds-btn" data-kind="link" onClick={() => onDownload(d)}>
                  <Download aria-hidden />
                  Download labels
                </button>
              )}
            </Labels>
          </>
        )}
      </>
    );
  };

  return (
    <section
      className={className ? `fdds ${className}` : "fdds"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-menu={menu || undefined}
      style={datasetTableTokensToStyle(resolveDatasetTableTokens(size, tokens))}
      aria-label="Datasets"
      aria-busy={status === "loading" || undefined}
    >
      {full && !message && (
        <header className="fdds-head">
          <p>
            {ready ? (
              <>
                <strong>
                  {done} of {datasets.length === 1 ? "1 dataset" : `${datasets.length} datasets`} ready to use
                </strong>
              </>
            ) : (
              <span className="fdds-title-wait" />
            )}
          </p>
          <label className="fdds-search">
            <Search aria-hidden />
            <input
              type="text"
              value={query}
              placeholder="Search datasets"
              aria-label="Search datasets"
              disabled={!ready}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                <X aria-hidden />
              </button>
            )}
          </label>
          {onCreate && (
            <button type="button" className="fdds-btn" data-kind="primary" disabled={!ready} onClick={onCreate}>
              <Plus aria-hidden />
              New dataset
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdds-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "Your datasets didn’t load" : "No datasets yet"}</strong>
            {message === "error" ? "Nothing is lost. Check your connection and try again." : "Bring in video, photos, calls, text or a table to start labelling."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdds-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onCreate && (
            <button type="button" className="fdds-btn" data-kind="primary" onClick={onCreate}>
              <Plus aria-hidden />
              New dataset
            </button>
          )}
        </div>
      )}

      {!message && (
        <table className="fdds-table">
          <thead>
            <tr>
              {COLUMNS.map((c, i) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={widths[c.key] ? ({ "--w": `${widths[c.key]}%` } as CSSProperties) : undefined} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} onClick={() => sortBy(c.key)} onKeyDown={onHeadKey}>
                      <span>{c.key === "updatedAt" && named ? "Last updated by" : c.label}</span>
                      <Arrow aria-hidden />
                    </button>
                    {i < COLUMNS.length - 1 && <Edge along="x" onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />}
                  </th>
                );
              })}
              {menu && (
                <th data-col="menu">
                  <span className="fdds-hidden">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="fdds-wait">
                  <td colSpan={span}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              shown.map((d) => {
                const open = opened === d.id;
                return (
                  <Fragment key={d.id}>
                    <tr className="fdds-row" data-open={open || undefined} style={heightOf(d.id)} onClick={(e) => onRow(e, d.id)}>
                      <td data-col="name">
                        <div>
                          {full && <Thumb preview={d.preview} />}
                          <button type="button" aria-expanded={open} aria-controls={open ? `${uid}-${d.id}` : undefined} onClick={(e) => toggle(d.id, e.currentTarget)} onKeyDown={(e) => onRowKey(e, d.id)}>
                            <span title={d.name}>{d.name}</span>
                            <ChevronDown aria-hidden />
                          </button>
                        </div>
                        <Edge along="y" onStart={(el) => pullRow(el, d.id)} onReset={() => setHeights((h) => ({ ...h, [d.id]: 0 }))} />
                      </td>
                      <td data-col="count">
                        <span>{d.count ? many(d, d.count) : "None yet"}</span>
                      </td>
                      <td data-col="labelled">
                        <div>
                          <span className="fdds-bar" aria-hidden>
                            <span style={{ width: `${blocksOf(d) * 10}%` }} />
                          </span>
                          <span>{percent(shareOf(d))}</span>
                        </div>
                      </td>
                      <td data-col="left">
                        <div>{leftOf(d)}</div>
                      </td>
                      <td data-col="updatedAt">
                        <div>
                          {d.updatedBy && <Face person={d.updatedBy} />}
                          {d.updatedBy && <span title={d.updatedBy.name}>{firstName(d.updatedBy.name)}</span>}
                          <time dateTime={d.updatedAt}>{dayOf(d.updatedAt, newest)}</time>
                        </div>
                      </td>
                      {menu && (
                        <td data-col="menu">
                          <DropdownMenu.Root modal={false}>
                            <DropdownMenu.Trigger className="fdds-more" aria-label={`Actions for ${d.name}`}>
                              <Ellipsis aria-hidden />
                            </DropdownMenu.Trigger>
                            <DropdownMenu.Content className="fdds-menu" align="end" sideOffset={4} collisionPadding={8}>
                              {actions.map((a) => (
                                <DropdownMenu.Item key={a.id} data-danger={a.danger || undefined} onSelect={() => onAction?.(a.id, d)}>
                                  {a.label}
                                </DropdownMenu.Item>
                              ))}
                            </DropdownMenu.Content>
                          </DropdownMenu.Root>
                        </td>
                      )}
                    </tr>
                    {open && (
                      <tr className="fdds-inside" id={`${uid}-${d.id}`} style={heightOf(d.id)}>
                        <td colSpan={span}>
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
              <tr className="fdds-none">
                <td colSpan={span}>
                  <p>
                    Nothing matches “{query.trim()}”.
                  </p>
                  <button type="button" className="fdds-btn" data-kind="link" onClick={() => setQuery("")}>
                    Show all datasets
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fdds-hidden" role="status">
        {ready && words.length > 0 ? `${shown.length} ${shown.length === 1 ? "dataset" : "datasets"}` : ""}
      </span>
    </section>
  );
}
