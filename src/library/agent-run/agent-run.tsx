"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { AgentRunData, AgentRunProps, AgentRunSize, AgentRunTokens, AgentRunVariant, RunStep } from "./types";
import "./agent-run.css";

export const AGENT_RUN_BASE_TOKENS: AgentRunTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  blockHeight: 14,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  doneColor: "#a5d8b0",
  failedColor: "#f6a273",
  problemColor: "#c8321f",
};

export const AGENT_RUN_SIZES: Record<AgentRunSize, Partial<AgentRunTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42, blockHeight: 12 },
  md: { padding: 18, fontSize: 13, rowHeight: 48, blockHeight: 14 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 56, blockHeight: 18 },
};

export const AGENT_RUN_VARIANTS: Record<AgentRunVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "What it needs from you, and its steps" },
  steps: { label: "Steps only", description: "For a page that has its own heading" },
};

export function resolveAgentRunTokens(size: AgentRunSize = "md", overrides?: Partial<AgentRunTokens>): AgentRunTokens {
  return { ...AGENT_RUN_BASE_TOKENS, ...AGENT_RUN_SIZES[size], ...overrides };
}

export function agentRunTokensToStyle(t: Partial<AgentRunTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdar-radius": px(t.radius),
    "--fdar-pad": px(t.padding),
    "--fdar-font": px(t.fontSize),
    "--fdar-row": px(t.rowHeight),
    "--fdar-panel": px(t.panelRadius),
    "--fdar-block": px(t.blockHeight),
    "--fdar-bg": t.background,
    "--fdar-border": t.borderColor,
    "--fdar-text": t.textColor,
    "--fdar-muted": t.mutedColor,
    "--fdar-primary": t.primaryColor,
    "--fdar-on-primary": t.primaryTextColor,
    "--fdar-done": t.doneColor,
    "--fdar-failed": t.failedColor,
    "--fdar-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a sentence, and a row of blocks. */
const ROOM: Record<string, number> = { name: 180, when: 120 };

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
  return <span className="fdar-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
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
    heightOf: (id: string) => (heights[id] ? ({ "--fdar-row": `${heights[id]}px` } as CSSProperties) : undefined),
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

const lasted = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const money = (n: number) => `$${n < 1 ? n.toFixed(3) : n.toFixed(2)}`;
const ran = (s: RunStep) => s.start !== undefined && s.seconds !== undefined && (s.status === "running" || s.status === "done" || s.status === "failed");
/** The step it is on, or the next one. */
const currentOf = (run: AgentRunData) => run.steps.find((s) => s.status !== "done" && s.status !== "skipped");

/** What someone is asked for. A new question starts over, so give it a key. */
function useAnswers(step: RunStep | undefined) {
  const [own, setOwn] = useState<{ id: string; values: Record<string, string> } | null>(null);
  const facts = step?.ask?.facts ?? [];
  const changed = own && own.id === step?.id ? own.values : {};
  const values = Object.fromEntries(facts.map((f) => [f.id, changed[f.id] ?? f.value]));
  return {
    values,
    /** The question with what someone changed in it, so nobody approves another amount than they read. */
    question: facts.reduce((q, f) => (f.editable && values[f.id].trim() ? q?.replace(f.value, () => values[f.id].trim()) : q), step?.ask?.question),
    isChanged: (id: string) => values[id] !== facts.find((f) => f.id === id)?.value,
    filled: facts.every((f) => !f.editable || values[f.id].trim()),
    set: (id: string, value: string) => step && setOwn({ id: step.id, values: { ...changed, [id]: value } }),
  };
}

export function AgentRun({
  run,
  openId,
  onOpenChange,
  onApprove,
  onDecline,
  onPause,
  onResume,
  onStop,
  onRetry,
  onTakeOver,
  onHandBack,
  onAgain,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AgentRunProps) {
  const uid = useId();
  const sizes = useSizes();
  const current = currentOf(run);
  const needs = current && (run.status === "waiting" || run.status === "yours" || run.status === "failed") ? current.id : null;
  /** The row someone opened, and what the agent needed at the time. A new question opens its own row. */
  const [own, setOwn] = useState<{ id: string | null; during: string | null } | null>(null);
  const value = openId !== undefined ? openId : own && (own.during === needs || !needs) ? own.id : needs;
  const { opened, toggle } = useOpenRow(value, null, (id) => {
    setOwn({ id, during: needs });
    onOpenChange?.(id);
  });
  const answers = useAnswers(current);

  const ready = status === "ready";
  const end = Math.max(1, ...run.steps.filter(ran).map((s) => s.start! + s.seconds!));
  // The width stands for a round number of seconds, so the blocks don't shrink all the time while it works.
  const unit = end > 600 ? 300 : end > 120 ? 60 : 15;
  const span = run.status === "done" ? end : Math.ceil(end / unit) * unit;
  const spent = run.steps.reduce((n, s) => n + (ran(s) ? (s.cost ?? 0) : 0), 0);

  const btn = (label: string, onClick: (() => void) | undefined, kind?: "primary" | "link", disabled?: boolean) =>
    onClick && (
      <button type="button" className="fdar-btn" data-kind={kind} disabled={disabled} onClick={onClick}>
        {label}
      </button>
    );
  const about = `${run.agent}, ${run.task}`;
  const did = <>Took {lasted(end)} and cost {money(spent)}</>;
  const step = current;
  const heads: Record<AgentRunData["status"], { title: string; quiet: ReactNode; actions: ReactNode }> = {
    waiting: {
      title: answers.question ?? step?.todo ?? run.task,
      quiet: about,
      actions: step && (
        <>
          {btn("Decline", onDecline && (() => onDecline(step)))}
          {btn(step.ask?.approve ?? "Approve", onApprove && (() => onApprove(step, answers.values)), "primary", !answers.filled)}
        </>
      ),
    },
    yours: {
      title: `Over to you: ${step?.todo.charAt(0).toLowerCase()}${step?.todo.slice(1)}`,
      quiet: `${run.agent} carries on when you’re done`,
      actions: step && (
        <>
          {btn("Give it back", onHandBack && (() => onHandBack(step, false)))}
          {btn("Done, carry on", onHandBack && (() => onHandBack(step, true)), "primary")}
        </>
      ),
    },
    working: {
      title: step?.todo ?? run.task,
      quiet: about,
      actions: (
        <>
          {btn("Stop", onStop)}
          {btn("Pause", onPause)}
        </>
      ),
    },
    paused: {
      title: `Paused at step ${run.steps.findIndex((s) => s === step) + 1} of ${run.steps.length}`,
      quiet: about,
      actions: (
        <>
          {btn("Stop", onStop)}
          {btn("Resume", onResume, "primary")}
        </>
      ),
    },
    failed: {
      title: `Couldn’t ${step?.todo.charAt(0).toLowerCase()}${step?.todo.slice(1)}`,
      quiet: about,
      actions: step && (
        <>
          {btn("Stop", onStop)}
          {btn("Try again", onRetry && (() => onRetry(step)), "primary")}
        </>
      ),
    },
    stopped: { title: `Stopped at step ${run.steps.findIndex((s) => s === step) + 1} of ${run.steps.length}`, quiet: "What it did before that stays done", actions: btn("Run again", onAgain) },
    done: { title: "All done", quiet: did, actions: btn("Run again", onAgain) },
  };
  const head = heads[run.status];

  const blocks = (s: RunStep) => {
    const parts = s.calls?.length ? s.calls : [{ seconds: s.seconds!, failed: s.status === "failed", asked: "" }];
    const sum = parts.reduce((n, p) => n + p.seconds, 0) || 1;
    return (
      <span className="fdar-block" style={{ left: `${(s.start! / span) * 100}%`, width: `${(s.seconds! / span) * 100}%` }}>
        {parts.map((p, i) => (
          <i key={i} title={`${p.asked ? `${p.asked}, ` : ""}${lasted(p.seconds)}${p.failed ? ", didn’t work" : ""}`} data-failed={p.failed || undefined} data-now={(s.status === "running" && i === parts.length - 1) || undefined} style={{ flexGrow: p.seconds / sum }} />
        ))}
      </span>
    );
  };
  const took = (s: RunStep) => {
    if (ran(s)) return lasted(s.seconds!);
    if (s.status === "waiting") return "Waits for you";
    if (s.status === "yours") return "Done by you";
    if (s.status === "skipped") return "Skipped";
    return s.status === "done" ? "Done by you" : "";
  };

  const insideOf = (s: RunStep) => {
    const asks = s.ask && s.status === "waiting";
    return (
      <>
        {(s.why || s.answer) && (
          <div className="fdar-why">
            {s.why && <p data-problem={s.status === "failed" || undefined}>{s.why}</p>}
            {s.answer && <p data-quiet>{s.answer}</p>}
          </div>
        )}
        {s.ask && (
          <div className="fdar-panel">
            <header>
              <h4>{asks ? "What it is about to do" : "What it asked for"}</h4>
              {asks && onTakeOver && btn("Do it myself", () => onTakeOver(s), "link")}
            </header>
            <dl>
              {s.ask.facts.map((f) => (
                <div key={f.id}>
                  <dt>{f.label}</dt>
                  <dd>
                    {asks && f.editable ? (
                      <>
                        <input value={answers.values[f.id]} aria-label={f.label} onChange={(e) => answers.set(f.id, e.target.value)} />
                        {answers.isChanged(f.id) && (
                          <span>
                            It asked for {f.value}.{" "}
                            <button type="button" className="fdar-btn" data-kind="link" onClick={() => answers.set(f.id, f.value)}>
                              Put back
                            </button>
                          </span>
                        )}
                      </>
                    ) : (
                      f.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        {Boolean(s.calls?.length) && (
          <ul className="fdar-list">
            <li aria-hidden>
              <span>Used</span>
              <span>Asked for</span>
              <span>Got</span>
              <span>Took</span>
            </li>
            {s.calls!.map((c, i) => (
              <li key={i}>
                <b>{c.tool}</b>
                <span>{c.asked}</span>
                <span data-problem={c.failed || undefined}>{c.got}</span>
                <span>{lasted(c.seconds)}</span>
              </li>
            ))}
          </ul>
        )}
        {s.status === "failed" && onTakeOver && <div>{btn("Do it myself", () => onTakeOver(s), "link")}</div>}
        {!s.why && !s.answer && !s.ask && !s.calls?.length && <p data-quiet>{s.status === "todo" ? "It hasn’t come to this yet." : "Nothing more to show."}</p>}
      </>
    );
  };

  return (
    <section
      className={className ? `fdar ${className}` : "fdar"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-run={run.status}
      style={agentRunTokensToStyle(resolveAgentRunTokens(size, tokens))}
      aria-label={`${run.agent}: ${run.task}`}
      aria-busy={status === "loading" || undefined}
    >
      {status === "error" ? (
        <div className="fdar-message" role="alert">
          <p>
            <strong>This run didn’t load</strong>
            The agent isn’t affected. Check your connection and try again.
          </p>
          {btn("Try again", onReload, "primary")}
        </div>
      ) : (
        <>
          {variant === "full" && (
            <header className="fdar-head">
              <p aria-live="polite">
                {ready ? (
                  <>
                    <strong>{head.title}</strong>
                    {head.quiet}
                  </>
                ) : (
                  <span className="fdar-title-wait" />
                )}
              </p>
              {ready && head.actions}
            </header>
          )}
          <table className="fdar-table">
            <thead>
              <tr>
                {[
                  ["name", "Step"],
                  ["when", "When it ran"],
                  ["took", "Took"],
                  ["cost", "Cost"],
                ].map(([key, label], i) => (
                  <th key={key} scope="col" data-col={key} style={sizes.widthOf(key)}>
                    <button type="button" data-still="" onKeyDown={sizes.onHeadKey}>
                      <span>{label}</span>
                    </button>
                    {i < 3 && sizes.colEdge}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!ready &&
                [0, 1, 2, 3].map((i) => (
                  <tr key={i} className="fdar-wait">
                    <td colSpan={4}>
                      <span />
                    </td>
                  </tr>
                ))}
              {ready &&
                run.steps.map((s, i) => {
                  const open = opened === s.id;
                  return (
                    <Fragment key={s.id}>
                      <tr
                        className="fdar-row"
                        data-step={s.id}
                        data-state={s.status}
                        data-open={open || undefined}
                        aria-current={s === current && run.status !== "stopped" ? "step" : undefined}
                        style={sizes.heightOf(s.id)}
                        onClick={(e) => {
                          if (!(e.target as HTMLElement).closest("button")) toggle(s.id, e.currentTarget);
                        }}
                      >
                        <td data-col="name">
                          <div>
                            <span className="fdar-count" aria-hidden>
                              {i + 1}
                            </span>
                            <button type="button" className="fdar-name" aria-expanded={open} aria-controls={open ? `${uid}-${s.id}` : undefined} onClick={(e) => toggle(s.id, e.currentTarget)} onKeyDown={(e) => sizes.onRowKey(e, s.id)}>
                              <span title={s.status === "done" ? s.title : s.todo}>{s.status === "done" ? s.title : s.todo}</span>
                              <ChevronDown aria-hidden />
                            </button>
                          </div>
                          {sizes.rowEdge(s.id)}
                        </td>
                        <td data-col="when">
                          <div>{ran(s) && blocks(s)}</div>
                        </td>
                        <td data-col="took">
                          <div>{took(s)}</div>
                        </td>
                        <td data-col="cost">
                          <div>{ran(s) && s.cost !== undefined && money(s.cost)}</div>
                        </td>
                      </tr>
                      {open && (
                        <tr className="fdar-inside" id={`${uid}-${s.id}`}>
                          <td colSpan={4}>
                            <div>
                              <div>{insideOf(s)}</div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
