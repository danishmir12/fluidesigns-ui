"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, LoaderCircle, PencilLine, Undo2, X } from "lucide-react";
import type {
  ReviewDecisionProps,
  ReviewDecisionSize,
  ReviewDecisionTokens,
  ReviewDecisionValue,
  ReviewDecisionVariant,
  ReviewVerdict,
} from "./types";
import "./review-decision.css";

export const REVIEW_DECISION_BASE_TOKENS: ReviewDecisionTokens = {
  radius: 10,
  height: 38,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f5f6f8",
  borderColor: "#e4e5e9",
  textColor: "#181d27",
  mutedColor: "#717680",
  acceptColor: "#12805c",
  fixColor: "#b86e00",
  rejectColor: "#cf3b2c",
};

export const REVIEW_DECISION_SIZES: Record<ReviewDecisionSize, Partial<ReviewDecisionTokens>> = {
  sm: { height: 32, fontSize: 12, radius: 8 },
  md: { height: 38, fontSize: 13, radius: 10 },
  lg: { height: 44, fontSize: 14, radius: 12 },
};

export const REVIEW_DECISION_VARIANTS: Record<ReviewDecisionVariant, { label: string; description: string }> = {
  buttons: { label: "Buttons", description: "Three outlined buttons with key hints" },
  segmented: { label: "Segmented", description: "One joined control, like a rating bar" },
  compact: { label: "Compact", description: "Icon buttons for rows and toolbars" },
};

export const DEFAULT_REJECT_REASONS = ["Wrong boundaries", "Not in the guidelines", "Unusable media", "Privacy issue"];

export function resolveReviewDecisionTokens(size: ReviewDecisionSize = "md", overrides?: Partial<ReviewDecisionTokens>): ReviewDecisionTokens {
  return { ...REVIEW_DECISION_BASE_TOKENS, ...REVIEW_DECISION_SIZES[size], ...overrides };
}

export function reviewDecisionTokensToStyle(t: Partial<ReviewDecisionTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdrd-radius": px(t.radius),
    "--fdrd-h": px(t.height),
    "--fdrd-font": px(t.fontSize),
    "--fdrd-bg": t.background,
    "--fdrd-surface": t.surface,
    "--fdrd-border": t.borderColor,
    "--fdrd-text": t.textColor,
    "--fdrd-muted": t.mutedColor,
    "--fdrd-accept": t.acceptColor,
    "--fdrd-fix": t.fixColor,
    "--fdrd-reject": t.rejectColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ACTIONS: { type: ReviewVerdict; verb: string; key: string; Icon: typeof Check }[] = [
  { type: "accepted", verb: "Accept", key: "A", Icon: Check },
  { type: "fixed", verb: "Fix", key: "F", Icon: PencilLine },
  { type: "rejected", verb: "Reject", key: "R", Icon: X },
];

/** True while the person is typing: text fields, selects and editable regions. Checkboxes, switches and buttons don't count. */
const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || /^(TEXTAREA|SELECT)$/.test(el.tagName) || (el instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|reset|range)$/.test(el.type)));

function KeyHint({ show, k }: { show: boolean; k: string }) {
  return show ? (
    <kbd className="fdrd-kbd" aria-hidden>
      {k}
    </kbd>
  ) : null;
}

export function ReviewDecision({
  labels,
  currentLabel,
  value,
  onDecide,
  onUndo,
  rejectReasons = DEFAULT_REJECT_REASONS,
  showNote = true,
  showShortcuts = true,
  hotkeys = true,
  variant = "buttons",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ReviewDecisionProps) {
  const t = resolveReviewDecisionTokens(size, tokens);
  const [own, setOwn] = useState<ReviewDecisionValue | null>(null);
  const decision = value === undefined ? own : value;
  const [mode, setMode] = useState<"idle" | "fix" | "reject">("idle");
  const [reason, setReason] = useState<string>();
  const [note, setNote] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const current = labels.find((l) => l.id === currentLabel);
  const busy = status !== "ready";

  const decide = (d: ReviewDecisionValue) => {
    const full = note.trim() ? { ...d, note: note.trim() } : d;
    if (value === undefined) setOwn(full);
    setMode("idle");
    setReason(undefined);
    setNote("");
    onDecide?.(full);
  };
  const undo = () => {
    if (value === undefined) setOwn(null);
    onUndo?.();
  };
  const start = (type: ReviewVerdict) => {
    if (busy) return;
    if (type === "accepted") {
      if (current) decide({ type, label: current.id });
      else setMode("fix");
    } else setMode(type === "fixed" ? "fix" : "reject");
  };

  // A / F / R decide, 1–9 pick a label while fixing, U undoes, Esc backs out.
  const keys = useRef({ start, decide, undo, mode, decision, busy, labels });
  useEffect(() => {
    keys.current = { start, decide, undo, mode, decision, busy, labels };
  });
  useEffect(() => {
    if (!hotkeys) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = keys.current;
      if (k.busy) return;
      const key = e.key.toLowerCase();
      if (k.decision) {
        if (key === "u") k.undo();
        return;
      }
      if (key === "escape" && k.mode !== "idle") setMode("idle");
      else if (k.mode === "fix" && /^[1-9]$/.test(key)) {
        const l = k.labels.find((x) => x.key === key) ?? k.labels[Number(key) - 1];
        if (l) k.decide({ type: "fixed", label: l.id });
      } else if (key === "a") k.start("accepted");
      else if (key === "f") k.start("fixed");
      else if (key === "r") k.start("rejected");
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkeys]);


  const labelName = (id?: string) => labels.find((l) => l.id === id)?.name ?? id;
  const outcome = decision && {
    accepted: `Accepted as ${labelName(decision.label)}`,
    fixed: `Fixed to ${labelName(decision.label)}`,
    rejected: `Rejected${decision.reason ? `: ${decision.reason}` : ""}`,
  }[decision.type];

  return (
    <div
      ref={root}
      className={className ? `fdrd ${className}` : "fdrd"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-mode={mode}
      style={reviewDecisionTokensToStyle(t)}
      role="group"
      aria-label="Review decision"
    >
      {decision ? (
        <div className="fdrd-outcome" data-decision={decision.type} role="status">
          {decision.type === "accepted" ? <Check aria-hidden /> : decision.type === "fixed" ? <PencilLine aria-hidden /> : <X aria-hidden />}
          <span className="fdrd-outcome-text">
            {outcome}
            {decision.note && <em>“{decision.note}”</em>}
          </span>
          <button type="button" className="fdrd-undo" onClick={undo} disabled={status === "saving"}>
            {status === "saving" ? <LoaderCircle className="fdrd-spin" aria-hidden /> : <Undo2 aria-hidden />}
            {status === "saving" ? "Saving" : "Undo"}
            {status !== "saving" && <KeyHint show={showShortcuts} k="U" />}
          </button>
        </div>
      ) : (
        <>
          <div className="fdrd-actions">
            {ACTIONS.map(({ type, verb, key, Icon }) => (
              <button
                key={type}
                type="button"
                className="fdrd-btn"
                data-tone={type}
                data-active={(mode === "fix" && type === "fixed") || (mode === "reject" && type === "rejected") || undefined}
                disabled={busy}
                onClick={() => (mode !== "idle" && ((mode === "fix" && type === "fixed") || (mode === "reject" && type === "rejected")) ? setMode("idle") : start(type))}
                aria-label={variant === "compact" ? `${verb}${type === "accepted" && current ? ` as ${current.name}` : ""}` : undefined}
                aria-expanded={type === "accepted" ? undefined : (type === "fixed" ? mode === "fix" : mode === "reject")}
                title={variant === "compact" ? `${verb} (${key})` : undefined}
              >
                {status === "saving" && type === "accepted" ? <LoaderCircle className="fdrd-spin" aria-hidden /> : <Icon aria-hidden />}
                {variant !== "compact" && (
                  <span className="fdrd-btn-text">
                    {verb}
                    {type === "accepted" && current && variant === "buttons" && <span className="fdrd-btn-sub"> {current.name}</span>}
                  </span>
                )}
                {variant !== "compact" && <KeyHint show={showShortcuts} k={key} />}
              </button>
            ))}
          </div>

          {mode === "fix" && (
            <div className="fdrd-drawer">
              <div className="fdrd-drawer-head">
                {current ? (
                  <>
                    Change <b style={{ ["--seg" as string]: current.color }}>{current.name}</b> to
                  </>
                ) : (
                  "People split. Pick the right label"
                )}
              </div>
              <div className="fdrd-labels">
                {labels.map((l, i) => (
                  <button
                    key={l.id}
                    type="button"
                    className="fdrd-label"
                    style={{ ["--seg" as string]: l.color }}
                    data-current={l.id === currentLabel || undefined}
                    onClick={() => decide({ type: l.id === currentLabel ? "accepted" : "fixed", label: l.id })}
                  >
                    <i aria-hidden />
                    {l.name}
                    <KeyHint show={showShortcuts} k={l.key ?? String(i + 1)} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "reject" && (
            <div className="fdrd-drawer">
              <div className="fdrd-drawer-head">Why is it wrong?</div>
              <div className="fdrd-reasons">
                {rejectReasons.map((r) => (
                  <button key={r} type="button" className="fdrd-reason" aria-pressed={reason === r} onClick={() => setReason(r)}>
                    {r}
                  </button>
                ))}
              </div>
              <button type="button" className="fdrd-confirm" disabled={!reason} onClick={() => decide({ type: "rejected", reason })}>
                Reject segment
              </button>
            </div>
          )}

          {showNote && mode !== "idle" && (
            <textarea className="fdrd-note" rows={2} placeholder="Note for the annotators (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </>
      )}
    </div>
  );
}
