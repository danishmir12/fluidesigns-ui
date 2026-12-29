"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUp, Check, ChevronDown, Ellipsis, Plus, Search, X } from "lucide-react";
import type { Dataset, DatasetPerson, DatasetPreview, DatasetSort, DatasetSortKey, DatasetTableProps, DatasetTableSize, DatasetTableTokens, DatasetTableVariant, DatasetTask } from "./types";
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
  full: { label: "Full", description: "Search, filters and a small picture of each dataset" },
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
/** Rounded down, so 100% only ever means all of them. */
const percent = (share: number) => `${Math.floor(share * 100 + 1e-9)}%`;
const shareOf = (d: Dataset) => (d.count ? d.labelled / d.count : 0);
const many = (d: Dataset, n: number) => `${number(n)} ${(d.unit ?? ["item", "items"])[n === 1 ? 0 : 1]}`;

/** What is left to do in a dataset, done tasks left out. */
export function datasetTasks(d: Dataset): DatasetTask[] {
  if (d.problem || d.importing !== undefined) return [];
  return (d.tasks ?? [{ id: "label", count: d.count - d.labelled, about: "without a label", action: "Label" }]).filter((t) => t.count > 0);
}
/** Datasets nobody can work on yet sort below the ones that are done. */
const left = (d: Dataset) => (d.problem || d.importing !== undefined || !d.count ? -1 : datasetTasks(d).reduce((n, t) => n + t.count, 0));

const COLUMNS: { key: DatasetSortKey; label: string }[] = [
  { key: "name", label: "Dataset" },
  { key: "labelled", label: "Labelled" },
  { key: "left", label: "Left to do" },
  { key: "updatedAt", label: "Last updated" },
];

function compare(a: Dataset, b: Dataset, key: DatasetSortKey) {
  if (key === "name") return a.name.localeCompare(b.name, "en");
  if (key === "updatedAt") return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
  return key === "left" ? left(a) - left(b) : shareOf(a) - shareOf(b);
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
      {preview?.type === "text" && <span className="fdds-page">{preview.text}</span>}
      {preview?.type === "rows" && (
        <span className="fdds-grid">
          {preview.rows.slice(0, 5).map((r, i) => (
            <span key={i}>
              {r.slice(0, 3).map((c, j) => (
                <i key={j}>{c}</i>
              ))}
            </span>
          ))}
        </span>
      )}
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
      <DropdownMenu.Trigger className="fdds-give" aria-label={person ? `${about}: given to ${person.name}` : `${about}: give to someone`}>
        {person && <Face person={person} />}
        <span>{person ? person.name.split(" ")[0] : "Give to"}</span>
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
              <span>Nobody</span>
            </DropdownMenu.RadioItem>
          )}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** How often each label was used, most used first. */
function Labels({ labels }: { labels: { name: string; count: number }[] }) {
  const sorted = [...labels].sort((a, b) => b.count - a.count);
  const top = sorted[0]?.count ?? 0;
  // Under a tenth of the most used label: too few to learn from beside it.
  const few = sorted.filter((l) => l.count < top / 10).map((l) => l.name);
  const names = few.length > 1 ? `${few.slice(0, -1).join(", ")} and ${few[few.length - 1]} have` : `${few[0]} has`;
  if (!top) return <p>No labels yet.</p>;
  return (
    <>
      <ul className="fdds-labels">
        {sorted.slice(0, 6).map((l) => (
          <li key={l.name}>
            <span title={l.name}>{l.name}</span>
            <span className="fdds-bar" aria-hidden>
              <span style={{ width: `${(l.count / top) * 100}%` }} />
            </span>
            <span>{number(l.count)}</span>
          </li>
        ))}
      </ul>
      {sorted.length > 6 && <p>And {sorted.length - 6} more.</p>}
      {few.length > 0 && <p>{names} far fewer examples than the rest.</p>}
    </>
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
  const [picked, setPicked] = useState<string | null>(null);

  // A row above that closes would pull the pressed one away from the pointer, so it is put back.
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);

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
  const clear = () => {
    setQuery("");
    setPicked(null);
  };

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
    const ready = !wait && !tasks.length;
    const download = onDownload && d.labelled > 0 && !wait;
    return (
      <>
        {!wait && (
          <div className="fdds-work">
            <div>
              <h4>Left to do</h4>
              {ready && <p>{d.labelled >= d.count ? `Nothing. All ${many(d, d.count)} have a label.` : "Nothing. It is ready to use."}</p>}
              {tasks.length > 0 && (
                <ul className="fdds-tasks">
                  {tasks.map((t, i) => (
                    <li key={t.id}>
                      <p>
                        <b>{many(d, t.count)}</b> {t.about}
                      </p>
                      {onAssign && people.length > 0 && <Assign people={people} value={t.assigneeId} about={`${many(d, t.count)} ${t.about}`} onChange={(id) => onAssign(t, id, d)} />}
                      {onStart && (
                        <button type="button" className="fdds-btn" data-main={i === 0 || undefined} onClick={() => onStart(t, d)}>
                          {t.action}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h4>Labels so far</h4>
              <Labels labels={d.labels ?? []} />
            </div>
          </div>
        )}
        <div className="fdds-about">
          <p>{wait ?? d.description}</p>
          {d.problem && onRetry && (
            <button type="button" className="fdds-btn" data-main onClick={() => onRetry(d)}>
              Try again
            </button>
          )}
          {!d.problem && onOpenDataset && (
            <button type="button" className="fdds-btn" onClick={() => onOpenDataset(d)}>
              Open dataset
            </button>
          )}
          {download && (
            <button type="button" className="fdds-btn" data-main={ready || undefined} onClick={() => onDownload(d)}>
              Download labels
            </button>
          )}
        </div>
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
                          {full && <Thumb preview={d.preview} />}
                          <p>
                            <button type="button" aria-expanded={open} aria-controls={open ? `${uid}-${d.id}` : undefined} onClick={(e) => toggle(d.id, e.currentTarget)}>
                              <span title={d.name}>{d.name}</span>
                              <ChevronDown aria-hidden />
                            </button>
                            <small>{d.count ? many(d, d.count) : d.kind}</small>
                          </p>
                        </div>
                      </td>
                      <td data-col="labelled">
                        <div>
                          <span className="fdds-bar" aria-hidden>
                            <span style={{ width: `${shareOf(d) * 100}%` }} />
                          </span>
                          <b>{percent(shareOf(d))}</b>
                        </div>
                      </td>
                      <td data-col="left">
                        <div>{leftOf(d)}</div>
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
                              {insideOf(d)}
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
