"use client";

import { useId, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, CircleHelp } from "lucide-react";
import type { StepReasoningProps, StepReasoningSize, StepReasoningTokens, StepReasoningVariant } from "./types";
import "./step-reasoning.css";

export const STEP_REASONING_BASE_TOKENS: StepReasoningTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f5f7fc",
  borderColor: "#e4e7f0",
  textColor: "#1b1f2a",
  mutedColor: "#646b7d",
  markColor: "#ffe9a8",
  accentColor: "#3350c8",
};

export const STEP_REASONING_SIZES: Record<StepReasoningSize, Partial<StepReasoningTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const STEP_REASONING_VARIANTS: Record<StepReasoningVariant, { label: string; description: string }> = {
  note: { label: "Note", description: "A card, with arrows to move between steps" },
  margin: { label: "Margin", description: "No frame, for beside or under a step" },
  line: { label: "Line", description: "One sentence that opens" },
};

export function resolveStepReasoningTokens(size: StepReasoningSize = "md", overrides?: Partial<StepReasoningTokens>): StepReasoningTokens {
  return { ...STEP_REASONING_BASE_TOKENS, ...STEP_REASONING_SIZES[size], ...overrides };
}

export function stepReasoningTokensToStyle(t: Partial<StepReasoningTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdsr-radius": px(t.radius),
    "--fdsr-pad": px(t.padding),
    "--fdsr-font": px(t.fontSize),
    "--fdsr-bg": t.background,
    "--fdsr-surface": t.surface,
    "--fdsr-border": t.borderColor,
    "--fdsr-text": t.textColor,
    "--fdsr-muted": t.mutedColor,
    "--fdsr-mark": t.markColor,
    "--fdsr-accent": t.accentColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const PUNCTUATION = /^[.,;:!?]+/;

export function StepReasoning({
  reasons,
  reasonId,
  defaultReasonId,
  onReasonChange,
  onPick,
  variant = "note",
  size = "md",
  status = "ready",
  tokens,
  className,
}: StepReasoningProps) {
  const t = resolveStepReasoningTokens(size, tokens);
  const uid = useId();
  const [own, setOwn] = useState(defaultReasonId ?? reasons[0]?.id);
  /** Open source, kept with its step so moving on closes it. */
  const [source, setSource] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const at = Math.max(0, reasons.findIndex((r) => r.id === (reasonId ?? own)));
  const reason = reasons[at];

  const root = {
    className: className ? `fdsr ${className}` : "fdsr",
    "data-variant": variant,
    "data-size": size,
    style: stepReasoningTokensToStyle(t),
  };

  if (status === "loading" || !reason) {
    return (
      <section {...root} aria-busy={status === "loading"} aria-label="Reasoning">
        {status === "loading" ? (
          <div className="fdsr-skeleton">
            {[40, 96, 72].map((w) => (
              <span key={w} style={{ width: `${w}%` }} />
            ))}
          </div>
        ) : (
          <p className="fdsr-muted">No reasoning was recorded for this step.</p>
        )}
      </section>
    );
  }

  const move = (by: number) => {
    const next = reasons[at + by];
    if (!next) return;
    if (reasonId === undefined) setOwn(next.id);
    onReasonChange?.(next.id);
  };
  const openSource = reason.sources?.find((s) => `${reason.id}/${s.id}` === source);
  const sourceKey = (id: string) => `${reason.id}/${id}`;

  const because = (
    <p className="fdsr-because">
      {reason.because.map((part, i, all) =>
        typeof part === "string" ? (
          // A full stop or comma after marked words is drawn with them, below.
          i > 0 && typeof all[i - 1] !== "string" ? part.replace(PUNCTUATION, "") : part
        ) : (
          <span key={i} className="fdsr-keep">
            <button type="button" className="fdsr-fact" aria-expanded={source === sourceKey(part.source)} aria-controls={openSource ? `${uid}-source` : undefined} onClick={() => setSource(source === sourceKey(part.source) ? null : sourceKey(part.source))}>
              {part.text}
            </button>
            {typeof all[i + 1] === "string" && (all[i + 1] as string).match(PUNCTUATION)?.[0]}
          </span>
        ),
      )}
    </p>
  );

  const rest = (
    <>
      {openSource && (
        <figure className="fdsr-source" id={`${uid}-source`}>
          <blockquote>{openSource.quote}</blockquote>
          <figcaption>{openSource.name}</figcaption>
        </figure>
      )}
      {reason.options?.length ? (
        <ul className="fdsr-options" aria-label="Options it weighed">
          {reason.options.map((o) => {
            const picked = o.id === reason.pickedId;
            return (
              <li key={o.id} data-picked={picked || undefined}>
                <span className="fdsr-dot" aria-hidden />
                <div>
                  <p>
                    <strong>{o.label}</strong>
                    {picked && <span className="fdsr-picked">{reason.pickedBy ? `Picked by ${reason.pickedBy}` : "Picked"}</span>}
                  </p>
                  <p>{o.detail}</p>
                  <p className="fdsr-muted">{o.verdict}</p>
                </div>
                {!picked && onPick && (
                  <button type="button" className="fdsr-use" aria-label={`Use ${o.label} instead`} onClick={() => onPick(reason.id, o.id)}>
                    Use this
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      {reason.unsure && (
        <p className="fdsr-unsure">
          <CircleHelp aria-hidden />
          <span>
            <strong>Not sure:</strong> {reason.unsure}
          </span>
        </p>
      )}
    </>
  );

  if (variant === "line") {
    const more = Boolean(reason.options?.length || reason.unsure);
    return (
      <section {...root} aria-label={`Why: ${reason.step}`}>
        <div className="fdsr-line">
          {because}
          {more && (
            <button type="button" className="fdsr-more" aria-expanded={expanded} aria-label={expanded ? "Show less" : "Show the options it weighed"} onClick={() => setExpanded(!expanded)}>
              <ChevronDown aria-hidden />
            </button>
          )}
        </div>
        {expanded ? rest : openSource && (
          <figure className="fdsr-source" id={`${uid}-source`}>
            <blockquote>{openSource.quote}</blockquote>
            <figcaption>{openSource.name}</figcaption>
          </figure>
        )}
      </section>
    );
  }

  return (
    <section {...root} aria-label={`Why: ${reason.step}`}>
      <header className="fdsr-head">
        <div>
          <span className="fdsr-muted">Why</span>
          <h3>{reason.step}</h3>
        </div>
        {reasons.length > 1 && (
          <div className="fdsr-nav">
            <button type="button" aria-label="Previous step" disabled={at === 0} onClick={() => move(-1)}>
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" aria-label="Next step" disabled={at === reasons.length - 1} onClick={() => move(1)}>
              <ChevronRight aria-hidden />
            </button>
          </div>
        )}
      </header>
      {because}
      {rest}
    </section>
  );
}
