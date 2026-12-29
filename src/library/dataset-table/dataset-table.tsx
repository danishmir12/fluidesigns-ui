"use client";

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUp, ChevronDown, Ellipsis, Plus, Search, X } from "lucide-react";
import type { Dataset, DatasetSample, DatasetSort, DatasetSortKey, DatasetTableProps, DatasetTableSize, DatasetTableTokens, DatasetTableVariant } from "./types";
import "./dataset-table.css";

export const DATASET_TABLE_BASE_TOKENS: DatasetTableTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 60,
  rowRadius: 9,
  thumbWidth: 64,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  labelledColor: "#7fc993",
  soundColor: "#d3ebf9",
  problemColor: "#c8321f",
};

export const DATASET_TABLE_SIZES: Record<DatasetTableSize, Partial<DatasetTableTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 50, thumbWidth: 52 },
  md: { padding: 18, fontSize: 13, rowHeight: 60, thumbWidth: 64 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 70, thumbWidth: 78 },
};

export const DATASET_TABLE_VARIANTS: Record<DatasetTableVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "Search, filters and a look inside each dataset" },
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
    "--fdds-bg": t.background,
    "--fdds-border": t.borderColor,
    "--fdds-text": t.textColor,
    "--fdds-muted": t.mutedColor,
    "--fdds-labelled": t.labelledColor,
    "--fdds-sound": t.soundColor,
    "--fdds-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. */
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const number = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** Rounded down, so 100% only ever means all of them. */
const percent = (share: number) => `${Math.floor(share * 100 + 1e-9)}%`;
const shareOf = (d: Dataset) => (d.count ? d.labelled / d.count : 0);
/** Sorts below everything that has started. */
const progress = (d: Dataset) => (d.problem ? -2 : d.importing !== undefined ? -1 : shareOf(d));

const COLUMNS: { key: DatasetSortKey; label: string }[] = [
  { key: "name", label: "Dataset" },
  { key: "count", label: "Items" },
  { key: "labelled", label: "Labelled" },
  { key: "updatedAt", label: "Last updated" },
];

function compare(a: Dataset, b: Dataset, key: DatasetSortKey) {
  if (key === "name") return a.name.localeCompare(b.name, "en");
  if (key === "updatedAt") return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
  return key === "count" ? a.count - b.count : progress(a) - progress(b);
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

/** The first item of the dataset, small. */
function Thumb({ sample }: { sample?: DatasetSample }) {
  return (
    <span className="fdds-thumb" data-type={sample?.type} aria-hidden>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {sample?.type === "pictures" && sample.items[0] && <img src={sample.items[0].src} alt="" loading="lazy" />}
      {sample?.type === "sound" && sample.items[0] && <Wave peaks={sample.items[0].peaks.slice(0, 18)} />}
      {sample?.type === "rows" &&
        (sample.columns.length > 2 ? (
          <span className="fdds-grid">
            {sample.rows.slice(0, 5).map((r, i) => (
              <span key={i}>
                {r.slice(0, 3).map((c, j) => (
                  <i key={j}>{c}</i>
                ))}
              </span>
            ))}
          </span>
        ) : (
          <span className="fdds-page">{sample.rows.map((r) => r[0]).join(" ")}</span>
        ))}
    </span>
  );
}

function Face({ person }: { person: { name: string; avatarUrl?: string } }) {
  // eslint-disable-next-line @next/next/no-img-element
  return person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : <i aria-hidden>{person.name.slice(0, 1)}</i>;
}

/** An item without a label says so, in the same place. */
const Label = ({ children }: { children?: string }) => <span data-none={!children || undefined}>{children || "No label yet"}</span>;

function Sample({ sample }: { sample: DatasetSample }) {
  if (sample.type === "pictures")
    return (
      <ul className="fdds-pictures">
        {sample.items.slice(0, 5).map((p, i) => (
          <li key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={p.alt} />
            <Label>{p.label}</Label>
          </li>
        ))}
      </ul>
    );
  if (sample.type === "sound")
    return (
      <ul className="fdds-sounds">
        {sample.items.slice(0, 4).map((s, i) => (
          <li key={i}>
            <b>{s.name}</b>
            <Wave peaks={s.peaks} />
            <span>{clock(s.seconds)}</span>
            <Label>{s.label}</Label>
          </li>
        ))}
      </ul>
    );
  return (
    <div className="fdds-scroll" tabIndex={0} role="group" aria-label="First rows">
      <table className="fdds-rows">
        <thead>
          <tr>
            {sample.columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sample.rows.slice(0, 5).map((r, i) => (
            <tr key={i}>
              {sample.columns.map((c, j) => (
                <td key={c}>{j === sample.columns.length - 1 ? <Label>{r[j]}</Label> : r[j]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CopyId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button type="button" className="fdds-btn" onClick={copy} title={id}>
      <span role="status">{copied ? "Copied" : "Copy ID"}</span>
    </button>
  );
}

export function DatasetTable({
  datasets,
  openId,
  defaultOpenId = null,
  onOpenChange,
  defaultSort = { key: "updatedAt", direction: "desc" },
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
  const [picked, setPicked] = useState<string | null>(null);

  const full = variant === "full";
  const ready = status === "ready";
  const menu = actions.length > 0;
  const named = datasets.some((d) => d.updatedBy);
  const span = COLUMNS.length + (menu ? 1 : 0);
  const opened = openId !== undefined ? openId : own;

  const kinds = [...new Set(datasets.map((d) => d.kind))].sort((a, b) => a.localeCompare(b, "en"));
  // A kind can disappear with its last dataset.
  const kind = full && picked !== null && kinds.includes(picked) ? picked : null;
  const words = full ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  const found = datasets.filter((d) => {
    const about = `${d.name} ${d.kind} ${d.description ?? ""} ${d.id}`.toLowerCase();
    return words.every((w) => about.includes(w));
  });
  const flip = sort.direction === "asc" ? 1 : -1;
  const shown = found.filter((d) => kind === null || d.kind === kind).sort((a, b) => compare(a, b, sort.key) * flip || a.name.localeCompare(b.name, "en"));

  const toggle = (id: string) => {
    const next = opened === id ? null : id;
    setOwn(next);
    onOpenChange?.(next);
  };
  // The whole row opens it; what is inside keeps its own click.
  const onRow = (e: MouseEvent, id: string) => {
    if (!(e.target as HTMLElement).closest("button, a, [role=menu]")) toggle(id);
  };
  const sortBy = (key: DatasetSortKey) =>
    setSort((s) => (s.key === key ? { key, direction: s.direction === "asc" ? "desc" : "asc" } : { key, direction: key === "name" ? "asc" : "desc" }));
  const clear = () => {
    setQuery("");
    setPicked(null);
  };
  const many = (d: Dataset, n: number) => `${number(n)} ${(d.unit ?? ["item", "items"])[n === 1 ? 0 : 1]}`;

  const message = status === "error" ? "error" : ready && !datasets.length ? "empty" : null;

  const progressOf = (d: Dataset) => {
    if (d.problem) return <span data-problem>Couldn’t copy in</span>;
    if (d.importing !== undefined) return <span>Copying in, {percent(d.importing)}</span>;
    if (!d.count) return <span>Nothing in it yet</span>;
    return (
      <>
        <span className="fdds-bar" aria-hidden>
          <span style={{ width: `${shareOf(d) * 100}%` }} />
        </span>
        <b>{percent(shareOf(d))}</b>
      </>
    );
  };

  const leftOf = (d: Dataset) => {
    if (d.problem) return d.problem;
    if (d.importing !== undefined) return "You can start labelling once everything is in.";
    if (!d.count) return "Add something to it to start labelling.";
    return d.labelled >= d.count ? `All ${many(d, d.count)} have a label.` : `${many(d, d.count - d.labelled)} still ${d.count - d.labelled === 1 ? "needs" : "need"} a label.`;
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
        <div className="fdds-tools">
          <div className="fdds-kinds" role="group" aria-label="Show">
            {ready &&
              [null, ...kinds].map((k) => (
                <button key={k ?? ""} type="button" aria-pressed={kind === k} onClick={() => setPicked(k)}>
                  {k ?? "All"} <span>{k === null ? found.length : found.filter((d) => d.kind === k).length}</span>
                </button>
              ))}
          </div>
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
            <button type="button" className="fdds-btn" data-main disabled={!ready} onClick={onCreate}>
              <Plus aria-hidden />
              New dataset
            </button>
          )}
        </div>
      )}

      {message && (
        <div className="fdds-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "Your datasets didn’t load" : "No datasets yet"}</strong>
            {message === "error" ? "Nothing is lost. Check your connection and try again." : "Bring in video, photos, calls, text or a table to start labelling."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdds-btn" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onCreate && (
            <button type="button" className="fdds-btn" data-main onClick={onCreate}>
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
              {COLUMNS.map((c) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" data-col={c.key} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} onClick={() => sortBy(c.key)}>
                      {c.key === "updatedAt" && named ? "Last updated by" : c.label}
                      <Arrow aria-hidden />
                    </button>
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
                    <tr className="fdds-row" data-open={open || undefined} onClick={(e) => onRow(e, d.id)}>
                      <td data-col="name">
                        <div>
                          {full && <Thumb sample={d.sample} />}
                          <p>
                            <button type="button" aria-expanded={open} aria-controls={open ? `${uid}-${d.id}` : undefined} onClick={() => toggle(d.id)}>
                              <span title={d.name}>{d.name}</span>
                              <ChevronDown aria-hidden />
                            </button>
                            <small>{d.kind}</small>
                          </p>
                        </div>
                      </td>
                      <td data-col="count">
                        <span>{number(d.count)}</span>
                      </td>
                      <td data-col="labelled">
                        <div>{progressOf(d)}</div>
                      </td>
                      <td data-col="updatedAt">
                        <div>
                          {d.updatedBy && <Face person={d.updatedBy} />}
                          <p>
                            {d.updatedBy && <span>{d.updatedBy.name}</span>}
                            <small>{dayOf(d.updatedAt)}</small>
                          </p>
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
                      <tr className="fdds-inside" id={`${uid}-${d.id}`}>
                        <td colSpan={span}>
                          <div>
                            <div>
                              {d.sample && <Sample sample={d.sample} />}
                              <div className="fdds-about">
                                <p>
                                  {d.description && <span>{d.description}</span>}
                                  <span data-problem={!!d.problem || undefined}>{leftOf(d)}</span>
                                </p>
                                <CopyId id={d.id} />
                                {d.problem && onRetry && (
                                  <button type="button" className="fdds-btn" data-main onClick={() => onRetry(d)}>
                                    Try again
                                  </button>
                                )}
                                {!d.problem && onOpenDataset && (
                                  <button type="button" className="fdds-btn" data-main onClick={() => onOpenDataset(d)}>
                                    Open dataset
                                  </button>
                                )}
                              </div>
                            </div>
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
                    Nothing matches{query.trim() && ` “${query.trim()}”`}
                    {kind && ` in ${kind}`}.
                  </p>
                  <button type="button" className="fdds-btn" onClick={clear}>
                    Show all datasets
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fdds-hidden" role="status">
        {ready && (words.length > 0 || kind) ? `${shown.length} ${shown.length === 1 ? "dataset" : "datasets"}` : ""}
      </span>
    </section>
  );
}
