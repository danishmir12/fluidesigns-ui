"use client";

import { useState, type CSSProperties } from "react";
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
  height: 34,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f8f8fa",
  borderColor: "#e8e8ed",
  textColor: "#1b1f2a",
  mutedColor: "#7a7f8c",
  acceptColor: "#2f855a",
  fixColor: "#b7791f",
  rejectColor: "#c53030",
};

export const REVIEW_DECISION_SIZES: Record<ReviewDecisionSize, Partial<ReviewDecisionTokens>> = {
  sm: { height: 30, fontSize: 12, radius: 8 },
  md: { height: 34, fontSize: 13, radius: 10 },
  lg: { height: 40, fontSize: 14, radius: 12 },
};

export const REVIEW_DECISION_VARIANTS: Record<ReviewDecisionVariant, { label: string; description: string }> = {
  buttons: { label: "Buttons", description: "Three compact buttons in a row; Accept shows its label" },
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

const ACTIONS: { type: ReviewVerdict; verb: string; Icon: typeof Check }[] = [
  { type: "accepted", verb: "Accept", Icon: Check },
  { type: "fixed", verb: "Fix", Icon: PencilLine },
  { type: "rejected", verb: "Reject", Icon: X },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function ReviewDecision({
  labels,
  currentLabel,
  value,
  onDecide,
  onUndo,
  rejectReasons = DEFAULT_REJECT_REASONS,
  showNote = true,
  reviewer,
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

  const labelName = (id?: string) => labels.find((l) => l.id === id)?.name ?? id;
  const decidedLabel = labels.find((l) => l.id === decision?.label);
  const verb = decision && { accepted: "Accepted as", fixed: "Fixed to", rejected: "Rejected" }[decision.type];

  return (
    <div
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
          <span className="fdrd-stamp" aria-hidden>
            {decision.type === "accepted" ? <Check /> : decision.type === "fixed" ? <PencilLine /> : <X />}
          </span>
          <span className="fdrd-outcome-text">
            <span className="fdrd-outcome-line">
              {verb}
              {decision.type === "rejected"
                ? decision.reason && <span className="fdrd-outcome-reason">{decision.reason}</span>
                : decidedLabel && (
                    <span className="fdrd-pill" style={{ ["--seg" as string]: decidedLabel.color }}>
                      <i aria-hidden />
                      {decidedLabel.name}
                    </span>
                  )}
              {decision.type !== "rejected" && !decidedLabel && labelName(decision.label)}
            </span>
            <span className="fdrd-by">
              {reviewer && (
                <span className="fdrd-avatar" aria-hidden>
                  {/* Plain <img>: the library stays framework-free. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {reviewer.avatarUrl ? <img src={reviewer.avatarUrl} alt="" /> : initials(reviewer.name)}
                </span>
              )}
              {reviewer ? reviewer.name : "You"} · just now
            </span>
            {decision.note && <em className="fdrd-outcome-note">“{decision.note}”</em>}
          </span>
          <button type="button" className="fdrd-undo" onClick={undo} disabled={status === "saving"}>
            {status === "saving" ? <LoaderCircle className="fdrd-spin" aria-hidden /> : <Undo2 aria-hidden />}
            {status === "saving" ? "Saving" : "Undo"}
          </button>
        </div>
      ) : (
        <>
          <div className="fdrd-actions">
            {ACTIONS.map(({ type, verb, Icon }) => (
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
                title={variant === "compact" ? verb : undefined}
              >
                <span className="fdrd-btn-icon" aria-hidden>
                  {status === "saving" && type === "accepted" ? <LoaderCircle className="fdrd-spin" /> : <Icon />}
                </span>
                {variant !== "compact" && <span className="fdrd-btn-text">{verb}</span>}
                {type === "accepted" && current && variant === "buttons" && (
                  <span className="fdrd-pill" style={{ ["--seg" as string]: current.color }} title={current.name}>
                    <i aria-hidden />
                    <span className="fdrd-pill-text">{current.name}</span>
                  </span>
                )}
              </button>
            ))}
          </div>

          {mode === "fix" && (
            <div className="fdrd-drawer">
              <div className="fdrd-drawer-head">
                {current ? (
                  <>
                    Change
                    <span className="fdrd-pill" style={{ ["--seg" as string]: current.color }}>
                      <i aria-hidden />
                      {current.name}
                    </span>
                    to…
                  </>
                ) : (
                  "People split. Pick the right label"
                )}
              </div>
              <div className="fdrd-labels">
                {labels.map((l) => (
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
                    {l.id === currentLabel && <span className="fdrd-label-now">now</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "reject" && (
            <div className="fdrd-drawer">
              <div className="fdrd-drawer-head">What’s wrong with it?</div>
              <div className="fdrd-reasons">
                {rejectReasons.map((r) => (
                  <button key={r} type="button" className="fdrd-reason" aria-pressed={reason === r} onClick={() => setReason(r)}>
                    {r}
                  </button>
                ))}
              </div>
              <button type="button" className="fdrd-confirm" disabled={!reason} onClick={() => decide({ type: "rejected", reason })}>
                <X aria-hidden />
                Reject segment
              </button>
            </div>
          )}

          {showNote && mode !== "idle" && (
            <textarea className="fdrd-note" rows={2} placeholder="A word for the annotators (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </>
      )}
    </div>
  );
}
