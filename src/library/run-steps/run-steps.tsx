"use client";

import { useId, useState, type CSSProperties } from "react";
import { Check, ChevronDown, ChevronUp, CornerDownRight, FileText, Lightbulb, PenLine, RotateCcw, Scale, Search, Send, X } from "lucide-react";
import type { RunStep, RunStepKind, RunStepsProps, RunStepsSize, RunStepsTokens, RunStepsVariant, RunToolCall } from "./types";
import "./run-steps.css";

export const RUN_STEPS_BASE_TOKENS: RunStepsTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  nodeSize: 28,
  background: "#ffffff",
  surface: "#f5f7fc",
  borderColor: "#e4e7f0",
  textColor: "#1b1f2a",
  mutedColor: "#646b7d",
  agentColor: "#3350c8",
  personColor: "#b4531f",
  failedColor: "#b3352e",
};

export const RUN_STEPS_SIZES: Record<RunStepsSize, Partial<RunStepsTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, nodeSize: 24 },
  md: { fontSize: 13, padding: 18, radius: 14, nodeSize: 28 },
  lg: { fontSize: 14, padding: 24, radius: 16, nodeSize: 32 },
};

export const RUN_STEPS_VARIANTS: Record<RunStepsVariant, { label: string; description: string }> = {
  thread: { label: "Thread", description: "Steps on one line, which loops where the agent tried again" },
  table: { label: "Table", description: "Dense rows with time and cost" },
  now: { label: "Now", description: "Only the step in hand, with the one before and after" },
};

export function resolveRunStepsTokens(size: RunStepsSize = "md", overrides?: Partial<RunStepsTokens>): RunStepsTokens {
  return { ...RUN_STEPS_BASE_TOKENS, ...RUN_STEPS_SIZES[size], ...overrides };
}

export function runStepsTokensToStyle(t: Partial<RunStepsTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdrs-radius": px(t.radius),
    "--fdrs-pad": px(t.padding),
    "--fdrs-font": px(t.fontSize),
    "--fdrs-node": px(t.nodeSize),
    "--fdrs-bg": t.background,
    "--fdrs-surface": t.surface,
    "--fdrs-border": t.borderColor,
    "--fdrs-text": t.textColor,
    "--fdrs-muted": t.mutedColor,
    "--fdrs-agent": t.agentColor,
    "--fdrs-person": t.personColor,
    "--fdrs-failed": t.failedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ICONS: Record<RunStepKind, typeof Check> = { read: FileText, search: Search, compare: Scale, think: Lightbulb, write: PenLine, message: Send };

const time = (s: number) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`);
/** Times the agent had to try something again inside a step that carried on. */
const retries = (s: RunStep) => (s.state === "failed" ? 0 : (s.calls?.filter((c) => c.state === "failed").length ?? 0));

function Call({ call }: { call: RunToolCall }) {
  return (
    <li data-state={call.state}>
      <span className="fdrs-call-mark" aria-hidden>
        {call.state === "done" ? <Check /> : call.state === "failed" ? <X /> : null}
      </span>
      <div>
        <p>
          <strong>{call.tool}</strong> {call.asked}
        </p>
        {call.got && (
          <p className="fdrs-got">
            <CornerDownRight aria-hidden />
            {call.got}
          </p>
        )}
      </div>
      {call.seconds !== undefined && call.state !== "waiting" && <span className="fdrs-call-time">{time(call.seconds)}</span>}
    </li>
  );
}

export function RunSteps({
  steps,
  title = "Steps",
  currency = "$",
  openId,
  defaultOpenId = null,
  onOpenChange,
  onMarkDone,
  onRetry,
  variant = "thread",
  size = "md",
  status = "running",
  tokens,
  className,
}: RunStepsProps) {
  const t = resolveRunStepsTokens(size, tokens);
  const uid = useId();
  const [own, setOwn] = useState<string | null>(defaultOpenId);
  const open = openId === undefined ? own : openId;
  /** "now" variant: how far the reader has moved from the step in hand. */
  const [offset, setOffset] = useState(0);

  const setOpen = (id: string | null) => {
    if (openId === undefined) setOwn(id);
    onOpenChange?.(id);
  };

  const root = {
    className: className ? `fdrs ${className}` : "fdrs",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: runStepsTokensToStyle(t),
  };

  if (status === "loading" || !steps.length) {
    return (
      <section {...root} aria-busy={status === "loading"} aria-label={title}>
        <header className="fdrs-head">
          <h3>{title}</h3>
        </header>
        {status === "loading" ? (
          <div className="fdrs-skeleton">
            {[62, 48, 70, 40].map((w) => (
              <span key={w} style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : (
          <p className="fdrs-empty">No steps yet. They appear here as the agent works.</p>
        )}
      </section>
    );
  }

  const done = steps.filter((s) => s.state === "done").length;
  const label = (s: RunStep) =>
    s.state === "failed"
      ? "Failed"
      : s.state === "skipped"
        ? s.calls?.some((c) => c.state === "done")
          ? "Partly done"
          : "Not done"
        : s.state === "current"
          ? status === "person"
            ? "You"
            : status === "paused"
              ? "Paused"
              : "Now"
          : null;

  const node = (s: RunStep) => {
    const Icon = s.state === "failed" ? X : ICONS[s.kind];
    return (
      <span className="fdrs-node" aria-hidden>
        <Icon />
      </span>
    );
  };

  const detail = (s: RunStep) => (
    <div className="fdrs-detail" id={`${uid}-${s.id}`}>
      {s.calls?.length ? (
        <ul>
          {s.calls.map((c) => (
            <Call key={c.id} call={c} />
          ))}
        </ul>
      ) : (
        <p className="fdrs-none">No tools used. The agent worked from what it already had.</p>
      )}
    </div>
  );

  const action = (s: RunStep) =>
    s.state === "current" && status === "person" && onMarkDone ? (
      <button type="button" className="fdrs-action" data-kind="done" onClick={() => onMarkDone(s.id)}>
        <Check aria-hidden />
        Mark as done
      </button>
    ) : s.state === "failed" && onRetry ? (
      <button type="button" className="fdrs-action" onClick={() => onRetry(s.id)}>
        <RotateCcw aria-hidden />
        Try again
      </button>
    ) : null;

  const figures = (s: RunStep) => (
    <>
      <span className="fdrs-time">{s.seconds ? time(s.seconds) : ""}</span>
      {variant === "table" && <span className="fdrs-cost">{s.cost ? `${currency}${s.cost.toFixed(2)}` : ""}</span>}
    </>
  );

  const words = (s: RunStep) => {
    const again = retries(s);
    const tag = label(s);
    return (
      <span className="fdrs-words">
        <span className="fdrs-title">
          <strong>{s.title}</strong>
          {tag && <span className="fdrs-tag">{tag}</span>}
        </span>
        {variant !== "table" && (s.doneBy || s.reason) && (
          <small>
            {s.doneBy ? `Done by ${s.doneBy}. ` : ""}
            {!s.doneBy && s.reason}
          </small>
        )}
        {variant === "table" && s.doneBy && <small>{s.doneBy}</small>}
        {again > 0 && <em>{again === 1 ? "Tried again once" : `Tried again ${again} times`}</em>}
      </span>
    );
  };

  const head = (
    <header className="fdrs-head">
      <h3>{title}</h3>
      <p>
        {done} of {steps.length} done
      </p>
    </header>
  );

  if (variant === "now") {
    const found = steps.findIndex((s) => s.state === "current" || s.state === "failed");
    const here = found >= 0 ? found : Math.max(0, done - 1);
    const at = Math.min(steps.length - 1, Math.max(0, here + offset));
    const s = steps[at];
    const near = (i: number, where: "before" | "after") => {
      const n = steps[i];
      if (!n) return <span className="fdrs-near" data-where={where} />;
      return (
        <button type="button" className="fdrs-near" data-where={where} data-state={n.state} onClick={() => setOffset(i - here)}>
          {where === "before" ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
          <span>{n.title}</span>
          <span className="fdrs-time">{n.seconds ? time(n.seconds) : ""}</span>
        </button>
      );
    };
    return (
      <section {...root} aria-label={title}>
        {near(at - 1, "before")}
        <div className="fdrs-focus" data-state={s.state} data-by={s.doneBy ? "person" : undefined}>
          <div className="fdrs-focus-row">
            {node(s)}
            {words(s)}
            <span className="fdrs-figures">{figures(s)}</span>
          </div>
          {detail(s)}
          {action(s)}
        </div>
        {near(at + 1, "after")}
        <footer className="fdrs-foot">
          <span>
            Step {at + 1} of {steps.length}
          </span>
          {at !== here && (
            <button type="button" onClick={() => setOffset(0)}>
              Back to the current step
            </button>
          )}
        </footer>
      </section>
    );
  }

  return (
    <section {...root} aria-label={title}>
      {head}
      <ol className="fdrs-list">
        {steps.map((s) => {
          const isOpen = open === s.id;
          return (
            <li key={s.id} data-state={s.state} data-open={isOpen || undefined} data-by={s.doneBy ? "person" : undefined}>
              {node(s)}
              {variant === "thread" && retries(s) > 0 && (
                <svg className="fdrs-loop" viewBox="0 0 24 44" aria-hidden>
                  <path d="M20 41C4 41 2 32 2 22S5 4 17 4" />
                  <path d="m13 .8 4.6 3.2L13.6 8" />
                </svg>
              )}
              <div className="fdrs-body">
                <button type="button" className="fdrs-row" aria-expanded={isOpen} aria-controls={isOpen ? `${uid}-${s.id}` : undefined} onClick={() => setOpen(isOpen ? null : s.id)}>
                  {words(s)}
                  {figures(s)}
                  <ChevronDown className="fdrs-chev" aria-hidden />
                </button>
                {isOpen && detail(s)}
                {action(s)}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
