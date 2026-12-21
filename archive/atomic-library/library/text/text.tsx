"use client";

import type { CSSProperties } from "react";
import type { TextProps, TextSize, TextTokens, TextVariant } from "./types";
import "./text.css";

export const TEXT_BASE_TOKENS: TextTokens = {
  fontSize: null,
  fontWeight: null,
  fontFamily: "inherit",
  monoFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  color: "#181d27",
  mutedColor: "#535862",
  subtleColor: "#717680",
  accent: "#2a4bd7",
  success: "#157f3d",
  warning: "#a65a06",
  danger: "#c4302b",
};

/** The type scale: [font size, line height] in px per role and size, plus weight. Mirrors text.css. */
export const TEXT_SCALE: Record<TextVariant, { sizes: Record<TextSize, [number, number]>; weight: number; label: string; description: string }> = {
  display: { sizes: { sm: [24, 30], md: [28, 34], lg: [36, 42] }, weight: 600, label: "Display", description: "Page titles" },
  heading: { sizes: { sm: [15, 22], md: [18, 26], lg: [22, 30] }, weight: 600, label: "Heading", description: "Section and card titles" },
  body: { sizes: { sm: [13, 20], md: [14, 22], lg: [16, 26] }, weight: 400, label: "Body", description: "Paragraphs and descriptions" },
  label: { sizes: { sm: [12, 16], md: [13, 18], lg: [14, 20] }, weight: 500, label: "Label", description: "Form labels, table headers, buttons" },
  caption: { sizes: { sm: [11.5, 16], md: [12, 18], lg: [13, 18] }, weight: 400, label: "Caption", description: "Hints, timestamps, metadata" },
  overline: { sizes: { sm: [10.5, 14], md: [11, 16], lg: [12, 16] }, weight: 600, label: "Overline", description: "Uppercase group labels" },
  numeric: { sizes: { sm: [20, 26], md: [28, 34], lg: [36, 42] }, weight: 600, label: "Numeric", description: "Metrics, tabular figures" },
  code: { sizes: { sm: [12, 18], md: [13, 20], lg: [14, 22] }, weight: 400, label: "Code", description: "Inline code and keys" },
};

const DEFAULT_ELEMENT: Record<TextVariant, NonNullable<TextProps["as"]>> = {
  display: "h1",
  heading: "h2",
  body: "p",
  label: "span",
  caption: "span",
  overline: "span",
  numeric: "span",
  code: "code",
};

export function textTokensToStyle(t: Partial<TextTokens>): CSSProperties {
  const style: Record<string, string | number | undefined> = {
    "--fdtext-fs": t.fontSize == null ? undefined : `${t.fontSize}px`,
    "--fdtext-weight": t.fontWeight == null ? undefined : t.fontWeight,
    "--fdtext-font": t.fontFamily,
    "--fdtext-mono": t.monoFamily,
    "--fdtext-color": t.color,
    "--fdtext-muted": t.mutedColor,
    "--fdtext-subtle": t.subtleColor,
    "--fdtext-accent": t.accent,
    "--fdtext-success": t.success,
    "--fdtext-warning": t.warning,
    "--fdtext-danger": t.danger,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function Text({
  variant = "body",
  size = "md",
  tone = "default",
  as,
  truncate = false,
  lines,
  loading = false,
  tokens,
  className,
  style,
  children,
  ...rest
}: TextProps) {
  const El = as ?? DEFAULT_ELEMENT[variant];
  return (
    <El
      className={className ? `fdtext ${className}` : "fdtext"}
      data-variant={variant}
      data-size={size}
      data-tone={tone}
      data-truncate={truncate || undefined}
      data-clamp={lines ? "" : undefined}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      style={{ ...textTokensToStyle(tokens ?? {}), ...(lines ? { WebkitLineClamp: lines } : null), ...style }}
      {...rest}
    >
      {children}
    </El>
  );
}
