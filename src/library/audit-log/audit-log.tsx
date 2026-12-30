"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { DropdownMenu } from "radix-ui";
import { Check, ChevronDown, ChevronRight, Download, KeyRound, Search, X } from "lucide-react";
import type { AuditActor, AuditEvent, AuditLogProps, AuditLogSize, AuditLogTokens, AuditLogVariant } from "./types";
import "./audit-log.css";

export const AUDIT_LOG_BASE_TOKENS: AuditLogTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 44,
  panelRadius: 7,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  attentionColor: "#a94a14",
};

export const AUDIT_LOG_SIZES: Record<AuditLogSize, Partial<AuditLogTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 40 },
  md: { padding: 18, fontSize: 13, rowHeight: 44 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 50 },
};

export const AUDIT_LOG_VARIANTS: Record<AuditLogVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "A heading, search and what is left to check" },
  compact: { label: "Compact", description: "The rows alone, for a page with its own heading" },
};

export function resolveAuditLogTokens(size: AuditLogSize = "md", overrides?: Partial<AuditLogTokens>): AuditLogTokens {
  return { ...AUDIT_LOG_BASE_TOKENS, ...AUDIT_LOG_SIZES[size], ...overrides };
}

export function auditLogTokensToStyle(t: Partial<AuditLogTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdal-radius": px(t.radius),
    "--fdal-pad": px(t.padding),
    "--fdal-font": px(t.fontSize),
    "--fdal-row": px(t.rowHeight),
    "--fdal-panel": px(t.panelRadius),
    "--fdal-bg": t.background,
    "--fdal-border": t.borderColor,
    "--fdal-text": t.textColor,
    "--fdal-muted": t.mutedColor,
    "--fdal-primary": t.primaryColor,
    "--fdal-on-primary": t.primaryTextColor,
    "--fdal-attention": t.attentionColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a sentence, a face with a name. */
const ROOM: Record<string, number> = { name: 200, by: 96 };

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
  return <span className="fdal-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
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
    heightOf: (id: string) => (heights[id] ? ({ "--fdal-row": `${heights[id]}px` } as CSSProperties) : undefined),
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
    <label className="fdal-search">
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

type Option = { value: string; label: string; disabled?: boolean };

function Options({ value, options, onChange }: { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Content className="fdal-menu" align="start" sideOffset={4} collisionPadding={8}>
      <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
        {options.map((o) => (
          <DropdownMenu.RadioItem key={o.value} value={o.value} disabled={o.disabled}>
            <span>{o.label}</span>
            <DropdownMenu.ItemIndicator>
              <Check aria-hidden />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  );
}

const firstName = (a: AuditActor) => (a.machine ? a.name : a.name.split(" ")[0]);
const waiting = (e: AuditEvent) => Boolean(e.check && !e.checked);

function Face({ actor }: { actor: AuditActor }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (actor.avatarUrl) return <img className="fdal-face" src={actor.avatarUrl} alt="" />;
  return (
    <i className="fdal-face" aria-hidden>
      {actor.machine ? <KeyRound /> : actor.name.slice(0, 1)}
    </i>
  );
}

const DAYS = [
  { value: "", label: "Any time" },
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
];
type Column = "name" | "by" | "area" | "at";
const NO_FILTER = { by: "", area: "", at: "" };

export function AuditLog({
  events,
  now,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onCheck,
  onDownload,
  onMore,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AuditLogProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(NO_FILTER);
  const { opened, show, toggle } = useOpenRow(openId, defaultOpenId, onOpenChange);
  const sizes = useSizes();

  const full = variant === "full";
  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !events.length ? "empty" : null;

  const people = [...new Map(events.map((e) => [e.by.id, e.by])).values()].sort((a, b) => Number(a.machine ?? false) - Number(b.machine ?? false) || a.name.localeCompare(b.name, "en"));
  const areas = [...new Set(events.map((e) => e.area))].sort((a, b) => a.localeCompare(b, "en"));
  const today = now ?? events[0]?.at;
  const words = full ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  const shown = events.filter((e) => {
    if (filter.by && e.by.id !== filter.by) return false;
    if (filter.area && e.area !== filter.area) return false;
    if (filter.at && today && dayNumber(today) - dayNumber(e.at) >= Number(filter.at)) return false;
    const about = `${e.did} ${e.to} ${e.by.name} ${e.area} ${e.place ?? ""} ${e.address ?? ""} ${(e.changes ?? []).map((c) => `${c.what} ${c.before ?? ""} ${c.after ?? ""}`).join(" ")}`.toLowerCase();
    return words.every((w) => about.includes(w));
  });
  const left = events.filter(waiting);
  const narrowed = words.length > 0 || Boolean(filter.by || filter.area || filter.at);
  const showAll = () => {
    setQuery("");
    setFilter(NO_FILTER);
  };

  /** The next one after the open row, round to the top again. */
  const checkNext = () => {
    const at = events.findIndex((e) => e.id === opened);
    const next = [...events.slice(at + 1), ...events.slice(0, at + 1)].find(waiting);
    if (!next) return;
    if (!shown.includes(next)) showAll();
    show(next.id);
    requestAnimationFrame(() => {
      const button = root.current?.querySelector<HTMLElement>(".fdal-row[data-open] .fdal-name");
      button?.focus({ preventScroll: true });
      button?.closest("tr")?.scrollIntoView({ block: "nearest" });
    });
  };

  const COLUMNS: { key: Column; label: string; options?: Option[] }[] = [
    { key: "name", label: "Change" },
    { key: "by", label: "By", options: [{ value: "", label: "Everyone" }, ...people.map((p) => ({ value: p.id, label: p.name }))] },
    { key: "area", label: "Area", options: [{ value: "", label: "Every area" }, ...areas.map((a) => ({ value: a, label: a }))] },
    { key: "at", label: "When", options: DAYS },
  ];

  const timeOf = (iso: string) => `${dayOf(iso, today)}, ${clockOf(iso)}`;

  const insideOf = (e: AuditEvent) => {
    const from = [e.device, e.place, e.address].filter(Boolean);
    return (
      <>
        <div className="fdal-about">
          <p>
            {e.check && <span>{e.check}</span>}
            {from.length > 0 && <span data-quiet>From {from.join(", ")}</span>}
          </p>
          {filter.by !== e.by.id && (
            <button type="button" className="fdal-btn" data-kind="link" onClick={() => setFilter({ ...NO_FILTER, by: e.by.id })}>
              Everything {firstName(e.by)} did
              <ChevronRight aria-hidden />
            </button>
          )}
        </div>
        {Boolean(e.changes?.length) && (
          <ul className="fdal-list" style={{ "--cols": "minmax(0, 1.1fr) minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
            <li aria-hidden>
              <span>What changed</span>
              <span>Before</span>
              <span>After</span>
            </li>
            {e.changes!.map((c) => (
              <li key={c.what}>
                <b>{c.what}</b>
                <span data-quiet data-none={!c.before || undefined}>
                  <span className="fdal-hidden">Before: </span>
                  {c.before ?? "Nothing"}
                </span>
                <span data-none={!c.after || undefined}>
                  <span className="fdal-hidden">After: </span>
                  {c.after ?? "Nothing"}
                </span>
              </li>
            ))}
          </ul>
        )}
        {e.check && (onCheck || e.checked) && (
          <div className="fdal-panel fdal-ask">
            {e.checked ? (
              <>
                <p>
                  <Check aria-hidden />
                  <b>{e.checked.result === "fine" ? "Looks right" : "Put back as it was"}</b>
                  <span data-quiet>
                    {e.checked.by}, {timeOf(e.checked.at)}
                  </span>
                </p>
                {onCheck && (
                  <button type="button" className="fdal-btn" data-kind="link" onClick={() => onCheck(e, null)}>
                    Undo
                  </button>
                )}
              </>
            ) : (
              <>
                <p>Is this right?</p>
                {e.canUndo && (
                  <button type="button" className="fdal-btn" onClick={() => onCheck?.(e, "undone")}>
                    Undo change
                  </button>
                )}
                <button type="button" className="fdal-btn" onClick={() => onCheck?.(e, "fine")}>
                  Looks right
                </button>
              </>
            )}
          </div>
        )}
      </>
    );
  };

  return (
    <section
      ref={root}
      className={className ? `fdal ${className}` : "fdal"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={auditLogTokensToStyle(resolveAuditLogTokens(size, tokens))}
      aria-label="Audit log"
      aria-busy={status === "loading" || undefined}
    >
      {full && !message && (
        <header className="fdal-head">
          <p>{ready ? <strong>{left.length ? `${left.length} of ${events.length} changes to check` : `Nothing to check in ${events.length} changes`}</strong> : <span className="fdal-title-wait" />}</p>
          {onDownload && (
            <button type="button" className="fdal-btn" data-kind="link" disabled={!ready || !shown.length} onClick={() => onDownload(shown)}>
              <Download aria-hidden />
              Download log
            </button>
          )}
          <SearchField value={query} label="Search changes" disabled={!ready} onChange={setQuery} />
          {onCheck && (
            <button type="button" className="fdal-btn" data-kind="primary" disabled={!ready || !left.length} onClick={checkNext}>
              Check next
              <ChevronRight aria-hidden />
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdal-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "The log didn’t load" : "Nothing has changed yet"}</strong>
            {message === "error" ? "Changes are still being recorded. Check your connection and try again." : "What people and keys do here is written down from now on."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdal-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {!message && (
        <table className="fdal-table">
          <thead>
            <tr>
              {COLUMNS.map((c, i) => {
                const value = c.key === "name" ? "" : filter[c.key];
                const text = value ? (c.key === "by" ? firstName(people.find((p) => p.id === value) ?? { id: "", name: "By" }) : c.options!.find((o) => o.value === value)?.label) : c.label;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)}>
                    {c.options ? (
                      <DropdownMenu.Root modal={false}>
                        <DropdownMenu.Trigger data-on={Boolean(value) || undefined} disabled={!ready} aria-label={`${c.label}: ${value ? text : c.options[0].label}. Filter`} onKeyDown={sizes.onHeadKey}>
                          <span>{text}</span>
                          <ChevronDown aria-hidden />
                        </DropdownMenu.Trigger>
                        <Options value={value} options={c.options} onChange={(v) => setFilter((f) => ({ ...f, [c.key]: v }))} />
                      </DropdownMenu.Root>
                    ) : (
                      c.label
                    )}
                    {i < COLUMNS.length - 1 && sizes.colEdge}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3, 4, 5, 6].map((i) => (
                <tr key={i} className="fdal-wait">
                  <td colSpan={4}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              shown.map((e) => {
                const open = opened === e.id;
                return (
                  <Fragment key={e.id}>
                    <tr
                      className="fdal-row"
                      data-event={e.id}
                      data-open={open || undefined}
                      style={sizes.heightOf(e.id)}
                      onClick={(ev) => {
                        if (!(ev.target as HTMLElement).closest("button")) toggle(e.id, ev.currentTarget);
                      }}
                    >
                      <td data-col="name">
                        <div>
                          <button type="button" className="fdal-name" aria-expanded={open} aria-controls={open ? `${uid}-${e.id}` : undefined} onClick={(ev) => toggle(e.id, ev.currentTarget)} onKeyDown={(ev) => sizes.onRowKey(ev, e.id)}>
                            <span title={`${e.did} ${e.to}`}>
                              {e.did} <b>{e.to}</b>
                            </span>
                            <ChevronDown aria-hidden />
                          </button>
                          {waiting(e) && <span className="fdal-todo">To check</span>}
                        </div>
                        {sizes.rowEdge(e.id)}
                      </td>
                      <td data-col="by">
                        <div className="fdal-who">
                          <Face actor={e.by} />
                          <span title={e.by.name}>{firstName(e.by)}</span>
                        </div>
                      </td>
                      <td data-col="area">
                        <div data-quiet>{e.area}</div>
                      </td>
                      <td data-col="at">
                        <time dateTime={e.at}>{timeOf(e.at)}</time>
                      </td>
                    </tr>
                    {open && (
                      <tr className="fdal-inside" id={`${uid}-${e.id}`}>
                        <td colSpan={4}>
                          <div>
                            <div>{insideOf(e)}</div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            {ready && shown.length > 0 && onMore && !narrowed && (
              <tr className="fdal-end">
                <td colSpan={4}>
                  <button type="button" className="fdal-btn" data-kind="link" onClick={onMore}>
                    Show earlier changes
                  </button>
                </td>
              </tr>
            )}
            {ready && !shown.length && (
              <tr className="fdal-none">
                <td colSpan={4}>
                  <p>{words.length ? `Nothing matches “${query.trim()}”.` : "Nothing changed here."}</p>
                  <button type="button" className="fdal-btn" data-kind="link" onClick={showAll}>
                    Show all changes
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fdal-hidden" role="status">
        {ready && narrowed ? `${shown.length} ${shown.length === 1 ? "change" : "changes"}` : ""}
      </span>
    </section>
  );
}
