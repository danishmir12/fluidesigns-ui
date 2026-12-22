"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { AlertTriangle, ArrowRight, Check, ChevronLeft, ChevronRight, ListRestart, LoaderCircle, Timer } from "lucide-react";
import type { ReviewQueueBarProps, ReviewQueueBarSize, ReviewQueueBarTokens, ReviewQueueBarVariant } from "./types";
import "./review-queue-bar.css";

export const REVIEW_QUEUE_BAR_BASE_TOKENS: ReviewQueueBarTokens = {
  radius: 14,
  height: 36,
  fontSize: 13,
  background: "#ffffff",
  floatingBackground: "#14182b",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  accent: "#2a4bd7",
  acceptColor: "#12805c",
  fixColor: "#b86e00",
  rejectColor: "#cf3b2c",
};

export const REVIEW_QUEUE_BAR_SIZES: Record<ReviewQueueBarSize, Partial<ReviewQueueBarTokens>> = {
  sm: { height: 30, fontSize: 12, radius: 12 },
  md: { height: 36, fontSize: 13, radius: 14 },
  lg: { height: 42, fontSize: 14, radius: 16 },
};

export const REVIEW_QUEUE_BAR_VARIANTS: Record<ReviewQueueBarVariant, { label: string; description: string }> = {
  bar: { label: "Bar", description: "Full-width header for the review screen" },
  floating: { label: "Floating", description: "Dark pill floating over the work" },
  minimal: { label: "Minimal", description: "Progress and submit only" },
};

export function resolveReviewQueueBarTokens(size: ReviewQueueBarSize = "md", overrides?: Partial<ReviewQueueBarTokens>): ReviewQueueBarTokens {
  return { ...REVIEW_QUEUE_BAR_BASE_TOKENS, ...REVIEW_QUEUE_BAR_SIZES[size], ...overrides };
}

export function reviewQueueBarTokensToStyle(t: Partial<ReviewQueueBarTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdrq-radius": px(t.radius),
    "--fdrq-h": px(t.height),
    "--fdrq-font": px(t.fontSize),
    "--fdrq-bg": t.background,
    "--fdrq-float-bg": t.floatingBackground,
    "--fdrq-border": t.borderColor,
    "--fdrq-text": t.textColor,
    "--fdrq-muted": t.mutedColor,
    "--fdrq-accent": t.accent,
    "--fdrq-accept": t.acceptColor,
    "--fdrq-fix": t.fixColor,
    "--fdrq-reject": t.rejectColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** True while the person is typing: text fields, selects and editable regions. Checkboxes, switches and buttons don't count. */
const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) || (el instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|reset|range)$/.test(el.type)));
const noop = () => () => {};
/** "⌘" on Apple devices, "Ctrl" elsewhere (and on the server, so hydration matches). */
const useModKey = () => useSyncExternalStore(noop, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"), () => "Ctrl");

export function ReviewQueueBar({
  title,
  meta,
  index,
  total,
  counts,
  reviewer,
  elapsed,
  autoAdvance,
  onAutoAdvanceChange,
  onPrevious,
  onNext,
  onRequeue,
  onSubmit,
  hotkeys = true,
  errorMessage = "Couldn't submit. Your decisions are saved on this device.",
  variant = "bar",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ReviewQueueBarProps) {
  const t = resolveReviewQueueBarTokens(size, tokens);
  const mod = useModKey();
  const decided = counts.accepted + counts.fixed + counts.rejected;
  const complete = counts.total > 0 && decided >= counts.total;
  const busy = status === "submitting";
  const done = status === "submitted";
  const canSubmit = complete && !busy && !done && !!onSubmit;
  const share = (n: number) => `${counts.total ? (n / counts.total) * 100 : 0}%`;

  const keys = useRef({ canSubmit, onSubmit, onRequeue, busy });
  useEffect(() => {
    keys.current = { canSubmit, onSubmit, onRequeue, busy };
  });
  useEffect(() => {
    if (!hotkeys) return;
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && k.canSubmit) {
        e.preventDefault();
        k.onSubmit?.();
      } else if (e.key.toLowerCase() === "e" && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && k.onRequeue && !k.busy) {
        e.preventDefault();
        k.onRequeue();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkeys]);

  const Progress = (
    <div className="fdrq-progress">
      <div className="fdrq-progress-text">
        <strong>
          {decided} of {counts.total}
        </strong>{" "}
        decided
        <span className="fdrq-legend">
          {counts.accepted > 0 && (
            <span data-tone="accept">
              <i />
              {counts.accepted}
            </span>
          )}
          {counts.fixed > 0 && (
            <span data-tone="fix">
              <i />
              {counts.fixed}
            </span>
          )}
          {counts.rejected > 0 && (
            <span data-tone="reject">
              <i />
              {counts.rejected}
            </span>
          )}
        </span>
      </div>
      <div className="fdrq-meter" role="progressbar" aria-label="Segments decided" aria-valuemin={0} aria-valuemax={counts.total} aria-valuenow={decided}>
        <span data-tone="accept" style={{ width: share(counts.accepted) }} />
        <span data-tone="fix" style={{ width: share(counts.fixed) }} />
        <span data-tone="reject" style={{ width: share(counts.rejected) }} />
      </div>
    </div>
  );

  const Submit = onSubmit && (
    <button
      type="button"
      className="fdrq-submit"
      disabled={!canSubmit}
      onClick={onSubmit}
      data-done={done || undefined}
      title={hotkeys ? `${mod} + Enter` : undefined}
      aria-keyshortcuts={hotkeys ? "Control+Enter Meta+Enter" : undefined}
    >
      {busy ? <LoaderCircle className="fdrq-spin" aria-hidden /> : done ? <Check aria-hidden /> : null}
      {busy ? "Submitting" : done ? "Submitted" : autoAdvance ? "Submit and next" : "Submit"}
      {done && onNext && <ArrowRight aria-hidden />}
    </button>
  );

  return (
    <div
      className={className ? `fdrq ${className}` : "fdrq"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={reviewQueueBarTokensToStyle(t)}
      role="toolbar"
      aria-label="Review queue"
    >
      {variant !== "minimal" && (
        <div className="fdrq-item">
          <div className="fdrq-pager">
            <button type="button" className="fdrq-icon" onClick={onPrevious} disabled={!onPrevious || index <= 1} aria-label="Previous item">
              <ChevronLeft aria-hidden />
            </button>
            <span className="fdrq-pos">
              <b>{index}</b>
              <span>/ {total}</span>
            </span>
            <button type="button" className="fdrq-icon" onClick={onNext} disabled={!onNext || index >= total} aria-label="Next item">
              <ChevronRight aria-hidden />
            </button>
          </div>
          <div className="fdrq-titles">
            <span className="fdrq-title">{title}</span>
            {meta && variant === "bar" && <span className="fdrq-meta">{meta}</span>}
          </div>
        </div>
      )}

      {Progress}

      <div className="fdrq-actions">
        {variant === "bar" && (reviewer || elapsed !== undefined) && (
          <span className="fdrq-who">
            {reviewer && (
              <span className="fdrq-avatar" title={reviewer.name}>
                {/* Plain <img>: the library stays framework-free. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {reviewer.avatarUrl ? <img src={reviewer.avatarUrl} alt={reviewer.name} /> : reviewer.name.slice(0, 1)}
              </span>
            )}
            {elapsed !== undefined && (
              <span className="fdrq-elapsed" title="Time on this item">
                <Timer aria-hidden />
                {clock(elapsed)}
              </span>
            )}
          </span>
        )}
        {onAutoAdvanceChange && variant !== "minimal" && (
          <label className="fdrq-switch" title="Auto-advance">
            <input type="checkbox" role="switch" checked={!!autoAdvance} onChange={(e) => onAutoAdvanceChange(e.target.checked)} />
            <span className="fdrq-switch-ui" aria-hidden />
            <span className="fdrq-switch-text">Auto-advance</span>
          </label>
        )}
        {onRequeue && variant !== "minimal" && (
          <button
            type="button"
            className="fdrq-ghost"
            onClick={onRequeue}
            disabled={busy || done}
            title={hotkeys ? "Requeue (E)" : "Requeue"}
            aria-keyshortcuts={hotkeys ? "E" : undefined}
          >
            <ListRestart aria-hidden />
            <span className="fdrq-ghost-text">Requeue</span>
          </button>
        )}
        {Submit}
      </div>

      {status === "error" && (
        <p className="fdrq-error" role="alert">
          <AlertTriangle aria-hidden />
          {errorMessage}
        </p>
      )}
    </div>
  );
}
