"use client";

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronDown, Download, Plus } from "lucide-react";
import type { DocumentReviewGridProps, DocumentReviewGridSize, DocumentReviewGridTokens, DocumentReviewGridVariant, GridAnswer, GridDocument, GridPlace, GridQuestion } from "./types";
import "./document-review-grid.css";

export const DOCUMENT_REVIEW_GRID_BASE_TOKENS: DocumentReviewGridTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 44,
  panelRadius: 7,
  columnWidth: 118,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  checkColor: "#f6a273",
  quoteColor: "#fae08a",
  attentionColor: "#a94a14",
  problemColor: "#c8321f",
};

export const DOCUMENT_REVIEW_GRID_SIZES: Record<DocumentReviewGridSize, Partial<DocumentReviewGridTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 38, columnWidth: 106 },
  md: { padding: 18, fontSize: 13, rowHeight: 44, columnWidth: 118 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 52, columnWidth: 134 },
};

export const DOCUMENT_REVIEW_GRID_VARIANTS: Record<DocumentReviewGridVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "A heading, and a button that goes to the next answer to check" },
  compact: { label: "Compact", description: "The grid alone, for a page with its own heading" },
};

export function resolveDocumentReviewGridTokens(size: DocumentReviewGridSize = "md", overrides?: Partial<DocumentReviewGridTokens>): DocumentReviewGridTokens {
  return { ...DOCUMENT_REVIEW_GRID_BASE_TOKENS, ...DOCUMENT_REVIEW_GRID_SIZES[size], ...overrides };
}

export function documentReviewGridTokensToStyle(t: Partial<DocumentReviewGridTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fddg-radius": px(t.radius),
    "--fddg-pad": px(t.padding),
    "--fddg-font": px(t.fontSize),
    "--fddg-row": px(t.rowHeight),
    "--fddg-panel": px(t.panelRadius),
    "--fddg-col": px(t.columnWidth),
    "--fddg-bg": t.background,
    "--fddg-border": t.borderColor,
    "--fddg-text": t.textColor,
    "--fddg-muted": t.mutedColor,
    "--fddg-primary": t.primaryColor,
    "--fddg-on-primary": t.primaryTextColor,
    "--fddg-check": t.checkColor,
    "--fddg-quote": t.quoteColor,
    "--fddg-attention": t.attentionColor,
    "--fddg-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than its heading: the name of a document. */
const ROOM: Record<string, number> = { name: 130 };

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
  return <span className="fddg-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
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
    heightOf: (id: string) => (heights[id] ? ({ "--fddg-row": `${heights[id]}px` } as CSSProperties) : undefined),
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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayNumber = (iso: string) => Math.floor(Date.parse(iso) / 864e5);
/** Written out by hand, so the server and the browser agree. */
function dayOf(iso: string, now?: string) {
  const d = new Date(iso);
  if (now && dayNumber(now) === dayNumber(iso)) return "Today";
  if (now && dayNumber(now) - dayNumber(iso) === 1) return "Yesterday";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const NONE = "Doesn’t say";
const toCheck = (a?: GridAnswer) => Boolean(a?.check && !a.checked);
const said = (text: string | null) => text ?? NONE;

/** What someone does with one answer: say it's right, or write a better one. Starts fresh for every answer. */
function CheckForm({ answer, label, onCheck }: { answer: GridAnswer; label: string; onCheck: (text: string | null) => void }) {
  const [text, setText] = useState(answer.text ?? "");
  const next = text.trim() || null;
  const changed = next !== answer.text;
  return (
    <form
      className="fddg-ask"
      onSubmit={(e) => {
        e.preventDefault();
        onCheck(next);
      }}
    >
      <input
        value={text}
        placeholder={NONE}
        aria-label={label}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !changed) return;
          // Puts the answer back first; the next Escape closes the row.
          e.stopPropagation();
          setText(answer.text ?? "");
        }}
      />
      <button type="submit" className="fddg-btn">
        {changed ? "Save answer" : "Looks right"}
      </button>
    </form>
  );
}

export function DocumentReviewGrid({
  documents,
  questions,
  noun = ["document", "documents"],
  now,
  open,
  defaultOpen = null,
  onOpenChange,
  onCheck,
  onUndo,
  onAddQuestion,
  onOpenDocument,
  onDownload,
  onAddDocuments,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: DocumentReviewGridProps) {
  const uid = useId();
  const [own, setOwn] = useState<GridPlace | null>(defaultOpen);
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  /** The answer that gets the focus once it is on the page. */
  const goTo = useRef<GridPlace | null>(null);
  const sizes = useSizes();

  const full = variant === "full";
  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !documents.length ? "empty" : null;
  const place = open !== undefined ? open : own;

  const valueOf = (d: GridDocument, key: string) => (key === "name" ? d.name : (d.answers[key]?.text ?? ""));
  const shown = sort
    ? [...documents].sort((a, b) => {
        const [x, y] = [valueOf(a, sort.key), valueOf(b, sort.key)];
        // What a document doesn't say stays at the end, whichever way it is sorted.
        if (!x || !y) return x ? -1 : y ? 1 : 0;
        return x.localeCompare(y, "en", { numeric: true }) * (sort.direction === "asc" ? 1 : -1);
      })
    : documents;
  const waiting = shown.flatMap((d) => questions.filter((q) => toCheck(d.answers[q.id])).map((q): GridPlace => ({ document: d.id, question: q.id })));
  const reading = documents.reduce((n, d) => n + questions.filter((q) => !d.answers[q.id]).length, 0);

  const show = (next: GridPlace | null) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const cellAt = (p: GridPlace) => [...(grid.current?.querySelectorAll<HTMLElement>("[data-place]") ?? [])].find((c) => c.dataset.place === `${p.document}/${p.question}`);
  useEffect(() => {
    if (!goTo.current) return;
    const cell = cellAt(goTo.current);
    goTo.current = null;
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  /** From the open answer on, and round to the first again. */
  const checkNext = () => {
    const order = shown.flatMap((d) => questions.map((q) => `${d.id}/${q.id}`));
    const at = place ? order.indexOf(`${place.document}/${place.question}`) : -1;
    const next = waiting.find((p) => order.indexOf(`${p.document}/${p.question}`) > at) ?? waiting[0];
    if (!next) return;
    goTo.current = next;
    show(next);
  };

  const cellKey = (e: KeyboardEvent<HTMLElement>, row: number, col: number) => {
    if (e.key === "Escape" && place) show(null);
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!step || e.shiftKey) return;
    e.preventDefault();
    const d = shown[between(row + step[0], 0, shown.length - 1)];
    const q = questions[between(col + step[1], 0, questions.length - 1)];
    const next = { document: d.id, question: q.id };
    const cell = cellAt(next);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // With an answer open, the arrows look through the others.
    if (place) show(next);
  };

  const ask = () => {
    if (!asking?.trim()) return;
    onAddQuestion?.(asking.trim());
    setAsking(null);
  };

  const insideOf = (d: GridDocument, q: GridQuestion) => {
    const a = d.answers[q.id];
    if (!a) return <p data-quiet>Still reading this one.</p>;
    const changed = a.before !== undefined;
    return (
      <div className="fddg-check">
        <div className="fddg-panel fddg-page">
          <header>
            <h4>{a.quote ? `Page ${a.quote.page}${d.pages ? ` of ${d.pages}` : ""}` : d.pages ? `${d.pages} pages` : "The document"}</h4>
            {onOpenDocument && (
              <button type="button" className="fddg-btn" data-kind="link" onClick={() => onOpenDocument(d, a.quote?.page)}>
                {a.quote ? "Open page" : "Open document"}
                <ArrowUpRight aria-hidden />
              </button>
            )}
          </header>
          {a.quote ? (
            <blockquote>
              {a.quote.before} <mark>{a.quote.text}</mark> {a.quote.after}
            </blockquote>
          ) : (
            <blockquote>Nothing in it is about this.</blockquote>
          )}
        </div>
        <div className="fddg-panel fddg-verdict">
          <header>
            <h4>{q.ask ?? q.label}</h4>
          </header>
          {a.checked || !onCheck ? (
            <div className="fddg-ask">
              <p>
                <b data-quiet={a.text === null || undefined}>{said(a.text)}</b>
              </p>
              {a.checked && onUndo && (
                <button type="button" className="fddg-btn" data-kind="link" onClick={() => onUndo(d, q)}>
                  Undo
                </button>
              )}
            </div>
          ) : (
            <CheckForm
              key={`${d.id}/${q.id}`}
              answer={a}
              label={q.ask ?? q.label}
              onCheck={(text) => {
                goTo.current = { document: d.id, question: q.id };
                onCheck(d, q, text);
              }}
            />
          )}
          <p className="fddg-why" data-attention={toCheck(a) || undefined}>
            {a.checked ? (
              <>
                {a.checked.by} {changed ? "changed it" : "checked it"}, {dayOf(a.checked.at, now)}.{changed && ` It said: ${said(a.before!)}.`}
              </>
            ) : (
              (a.check ?? "Read straight from the text.")
            )}
          </p>
        </div>
      </div>
    );
  };

  const columns = [{ id: "name", label: noun[0][0].toUpperCase() + noun[0].slice(1) }, ...questions];
  const answers = documents.length * questions.length;

  return (
    <section
      className={className ? `fddg ${className}` : "fddg"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={documentReviewGridTokensToStyle(resolveDocumentReviewGridTokens(size, tokens))}
      aria-label="Document review"
      aria-busy={status === "loading" || undefined}
    >
      {full && !message && (
        <header className="fddg-head">
          <p>
            {ready ? (
              <>
                <strong>{waiting.length ? `${waiting.length} of ${answers} answers to check` : "Nothing left to check"}</strong>
                {reading > 0 ? `Reading ${reading} more` : `${documents.length} ${noun[documents.length === 1 ? 0 : 1]}, ${questions.length} ${questions.length === 1 ? "question" : "questions"}`}
              </>
            ) : (
              <span className="fddg-title-wait" />
            )}
          </p>
          {onDownload && (
            <button type="button" className="fddg-btn" data-kind="link" disabled={!ready} onClick={onDownload}>
              <Download aria-hidden />
              Download answers
            </button>
          )}
          {onAddQuestion && (
            <button type="button" className="fddg-btn" disabled={!ready || asking !== null} onClick={() => setAsking("")}>
              <Plus aria-hidden />
              Add question
            </button>
          )}
          <button type="button" className="fddg-btn" data-kind="primary" disabled={!ready || !waiting.length} onClick={checkNext}>
            Check next
          </button>
        </header>
      )}

      {message && (
        <div className="fddg-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? `Your ${noun[1]} didn’t load` : `No ${noun[1]} yet`}</strong>
            {message === "error" ? "Nothing is lost. Check your connection and try again." : "Add some, and every question is answered for each of them."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fddg-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
          {message === "empty" && onAddDocuments && (
            <button type="button" className="fddg-btn" data-kind="primary" onClick={onAddDocuments}>
              <Plus aria-hidden />
              Add {noun[1]}
            </button>
          )}
        </div>
      )}

      {full && ready && !message && asking !== null && (
        <form
          className="fddg-new"
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
          onKeyDown={(e) => e.key === "Escape" && setAsking(null)}
        >
          <input autoFocus value={asking} placeholder={`Ask every ${noun[0]} the same thing, such as: Who pays for delivery?`} aria-label="New question" onChange={(e) => setAsking(e.target.value)} />
          <button type="button" className="fddg-btn" onClick={() => setAsking(null)}>
            Cancel
          </button>
          <button type="submit" className="fddg-btn" disabled={!asking.trim()}>
            Ask all {documents.length}
          </button>
        </form>
      )}

      {!message && (
        <div className="fddg-scroll" ref={grid}>
          <table className="fddg-table" style={{ "--n": questions.length } as CSSProperties}>
            <thead>
              <tr>
                {columns.map((c, i) => {
                  const on = sort?.key === c.id;
                  const Arrow = on && sort.direction === "desc" ? ArrowDown : ArrowUp;
                  return (
                    <th key={c.id} scope="col" data-col={c.id} style={sizes.widthOf(c.id)} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                      <button
                        type="button"
                        data-on={on || undefined}
                        disabled={!ready}
                        title={"ask" in c ? c.ask : undefined}
                        onClick={() => setSort(!on ? { key: c.id, direction: "asc" } : sort.direction === "asc" ? { key: c.id, direction: "desc" } : null)}
                        onKeyDown={sizes.onHeadKey}
                      >
                        <span>{c.label}</span>
                        <Arrow aria-hidden />
                      </button>
                      {i < columns.length - 1 && sizes.colEdge}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {status === "loading" &&
                [0, 1, 2, 3, 4].map((i) => (
                  <tr key={i} className="fddg-wait">
                    <td colSpan={columns.length}>
                      <span />
                    </td>
                  </tr>
                ))}
              {ready &&
                shown.map((d, row) => {
                  const here = place?.document === d.id ? questions.find((q) => q.id === place.question) : undefined;
                  const first = questions.find((q) => toCheck(d.answers[q.id])) ?? questions[0];
                  return (
                    <Fragment key={d.id}>
                      <tr className="fddg-row" data-document={d.id} data-open={here ? "" : undefined} style={sizes.heightOf(d.id)}>
                        <td data-col="name">
                          <div>
                            <button type="button" className="fddg-name" aria-expanded={Boolean(here)} aria-controls={here ? `${uid}-${d.id}` : undefined} onClick={() => first && show(here ? null : { document: d.id, question: first.id })} onKeyDown={(e) => sizes.onRowKey(e, d.id)}>
                              <span title={d.name}>{d.name}</span>
                              <ChevronDown aria-hidden />
                            </button>
                          </div>
                          {sizes.rowEdge(d.id)}
                        </td>
                        {questions.map((q, col) => {
                          const a = d.answers[q.id];
                          const picked = here?.id === q.id;
                          return (
                            <td key={q.id} data-col={q.id}>
                              <button
                                type="button"
                                className="fddg-cell"
                                data-place={`${d.id}/${q.id}`}
                                data-check={toCheck(a) || undefined}
                                aria-expanded={picked}
                                tabIndex={picked || (!place && row === 0 && col === 0) || (place && !shown.some((x) => x.id === place.document) && row === 0 && col === 0) ? 0 : -1}
                                onClick={() => show(picked ? null : { document: d.id, question: q.id })}
                                onKeyDown={(e) => cellKey(e, row, col)}
                              >
                                <span title={a?.text ?? undefined} data-quiet={!a || a.text === null || undefined}>
                                  {a ? said(a.text) : "Reading"}
                                </span>
                                {toCheck(a) && <span className="fddg-hidden">, to check</span>}
                                {a?.checked && <Check aria-label="Checked" />}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                      {here && (
                        <tr
                          className="fddg-inside"
                          id={`${uid}-${d.id}`}
                          onKeyDown={(e) => {
                            if (e.key !== "Escape") return;
                            goTo.current = place;
                            show(null);
                          }}
                        >
                          <td colSpan={columns.length}>
                            <div>
                              <div>{insideOf(d, here)}</div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
