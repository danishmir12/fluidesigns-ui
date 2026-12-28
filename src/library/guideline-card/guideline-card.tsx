"use client";

import { useId, useState, type CSSProperties } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, CircleCheck, CircleX, History } from "lucide-react";
import type { GuidelineCardProps, GuidelineCardSize, GuidelineCardTokens, GuidelineCardVariant } from "./types";
import "./guideline-card.css";

export const GUIDELINE_CARD_BASE_TOKENS: GuidelineCardTokens = {
  radius: 12,
  padding: 14,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f7f7f9",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  doColor: "#12805c",
  dontColor: "#cf3b2c",
  warnColor: "#b86e00",
};

export const GUIDELINE_CARD_SIZES: Record<GuidelineCardSize, Partial<GuidelineCardTokens>> = {
  sm: { padding: 10, fontSize: 12, radius: 10 },
  md: { padding: 14, fontSize: 13, radius: 12 },
  lg: { padding: 18, fontSize: 14, radius: 14 },
};

export const GUIDELINE_CARD_VARIANTS: Record<GuidelineCardVariant, { label: string; description: string }> = {
  card: { label: "Card", description: "Bordered card with do and don't examples" },
  inline: { label: "Inline", description: "Flat, sits in a side panel" },
  callout: { label: "Callout", description: "Tinted with the label colour" },
};

export function resolveGuidelineCardTokens(size: GuidelineCardSize = "md", overrides?: Partial<GuidelineCardTokens>): GuidelineCardTokens {
  return { ...GUIDELINE_CARD_BASE_TOKENS, ...GUIDELINE_CARD_SIZES[size], ...overrides };
}

export function guidelineCardTokensToStyle(t: Partial<GuidelineCardTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdgc-radius": px(t.radius),
    "--fdgc-pad": px(t.padding),
    "--fdgc-font": px(t.fontSize),
    "--fdgc-bg": t.background,
    "--fdgc-surface": t.surface,
    "--fdgc-border": t.borderColor,
    "--fdgc-text": t.textColor,
    "--fdgc-muted": t.mutedColor,
    "--fdgc-do": t.doColor,
    "--fdgc-dont": t.dontColor,
    "--fdgc-warn": t.warnColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function GuidelineCard({
  label,
  rule,
  version,
  body,
  examples = [],
  href,
  changeNote = "Updated after this item was labelled. Annotators followed the previous version.",
  collapsible = false,
  variant = "card",
  size = "md",
  status = "ready",
  tokens,
  className,
}: GuidelineCardProps) {
  const t = resolveGuidelineCardTokens(size, tokens);
  const [open, setOpen] = useState(!collapsible);
  const id = useId();
  const loading = status === "loading";

  return (
    <aside
      className={className ? `fdgc ${className}` : "fdgc"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={{ ...guidelineCardTokensToStyle(t), ["--seg" as string]: label.color }}
      aria-label={`Guideline for ${label.name}`}
      aria-busy={loading || undefined}
    >
      <header className="fdgc-head">
        <span className="fdgc-icon" aria-hidden>
          <BookOpen />
        </span>
        <span className="fdgc-title">
          <span className="fdgc-eyebrow">
            Guideline{rule && <b>{rule}</b>}
          </span>
          <span className="fdgc-label">
            <i aria-hidden />
            {label.name}
          </span>
        </span>
        {version && <span className="fdgc-version">{version}</span>}
      </header>

      {status === "changed" && (
        <p className="fdgc-changed" role="note">
          <History aria-hidden />
          {changeNote}
        </p>
      )}

      {loading ? (
        <div className="fdgc-skel-group">
          <span className="fdgc-skel" />
          <span className="fdgc-skel" />
          <span className="fdgc-skel fdgc-skel--short" />
        </div>
      ) : (
        <p className="fdgc-body">{body}</p>
      )}

      {examples.length > 0 && !loading && (
        <>
          {collapsible && (
            <button type="button" className="fdgc-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
              <ChevronDown aria-hidden />
              {open ? "Hide examples" : `${examples.length} examples`}
            </button>
          )}
          {open && (
            <ul className="fdgc-examples" id={id}>
              {examples.map((e, i) => (
                <li key={i} data-kind={e.kind}>
                  {e.kind === "do" ? <CircleCheck aria-hidden /> : <CircleX aria-hidden />}
                  <span>
                    <b>{e.kind === "do" ? "Do" : "Don't"}</b>
                    {e.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {href && (
        <a className="fdgc-link" href={href} target="_blank" rel="noreferrer">
          Open full guidelines
          <ArrowUpRight aria-hidden />
        </a>
      )}
    </aside>
  );
}
