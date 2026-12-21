import type { HTMLAttributes, ReactNode } from "react";

/** The role of the text. Each role has its own scale, weight and default element. */
export type TextVariant = "display" | "heading" | "body" | "label" | "caption" | "overline" | "numeric" | "code";

export type TextSize = "sm" | "md" | "lg";

export type TextTone = "default" | "muted" | "subtle" | "accent" | "success" | "warning" | "danger";

export interface TextTokens {
  /** Overrides the role's size in px. `null` uses the scale. */
  fontSize: number | null;
  /** Overrides the role's weight. `null` uses the scale. */
  fontWeight: number | null;
  fontFamily: string;
  monoFamily: string;
  color: string;
  mutedColor: string;
  subtleColor: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
}

export interface TextProps extends HTMLAttributes<HTMLElement> {
  variant?: TextVariant;
  size?: TextSize;
  tone?: TextTone;
  /** Element to render. Defaults by role: display → h1, heading → h2, body → p, code → code, others → span. */
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div" | "label" | "code" | "strong";
  /** Cut to one line with an ellipsis. */
  truncate?: boolean;
  /** Clamp to this many lines with an ellipsis. */
  lines?: number;
  /** Shows a skeleton bar the width of the text instead of the text. */
  loading?: boolean;
  tokens?: Partial<TextTokens>;
  children?: ReactNode;
}
