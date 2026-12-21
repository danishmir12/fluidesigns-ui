"use client";

import { forwardRef, type CSSProperties } from "react";
import { LoaderCircle } from "lucide-react";
import type { ButtonProps, ButtonSize, ButtonTokens, ButtonVariant } from "./types";
import "./button.css";

export const BUTTON_BASE_TOKENS: ButtonTokens = {
  height: 32,
  paddingX: 12,
  fontSize: 13,
  fontWeight: 500,
  radius: 8,
  accent: "#2a4bd7",
  onAccent: "#ffffff",
  danger: "#c4302b",
  textColor: "#181d27",
  background: "#ffffff",
  borderColor: "#e4e4e7",
};

/** Size presets: token values each size sets. */
export const BUTTON_SIZES: Record<ButtonSize, Partial<ButtonTokens>> = {
  sm: { height: 28, paddingX: 10, fontSize: 12.5 },
  md: { height: 32, paddingX: 12, fontSize: 13 },
  lg: { height: 40, paddingX: 16, fontSize: 14 },
};

/** Variants are colour recipes built from the tokens (see button.css). */
export const BUTTON_VARIANTS: Record<ButtonVariant, { label: string; description: string }> = {
  primary: { label: "Primary", description: "The main action on a surface" },
  secondary: { label: "Secondary", description: "Bordered, for supporting actions" },
  soft: { label: "Soft", description: "Tinted, for actions that need presence without weight" },
  ghost: { label: "Ghost", description: "No chrome, for toolbars and dense UI" },
  destructive: { label: "Destructive", description: "Deletes or ends something" },
};

export function resolveButtonTokens(size: ButtonSize = "md", overrides?: Partial<ButtonTokens>): ButtonTokens {
  return { ...BUTTON_BASE_TOKENS, ...BUTTON_SIZES[size], ...overrides };
}

export function buttonTokensToStyle(t: Partial<ButtonTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | number | undefined> = {
    "--fdbtn-h": px(t.height),
    "--fdbtn-px": px(t.paddingX),
    "--fdbtn-fs": px(t.fontSize),
    "--fdbtn-weight": t.fontWeight,
    "--fdbtn-radius": px(t.radius),
    "--fdbtn-accent": t.accent,
    "--fdbtn-on-accent": t.onAccent,
    "--fdbtn-danger": t.danger,
    "--fdbtn-fg": t.textColor,
    "--fdbtn-bg": t.background,
    "--fdbtn-border": t.borderColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    iconLeft,
    iconRight,
    iconOnly = false,
    fullWidth = false,
    tokens,
    className,
    style,
    disabled,
    type = "button",
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={className ? `fdbtn ${className}` : "fdbtn"}
      data-variant={variant}
      data-size={size}
      data-icon-only={iconOnly || undefined}
      data-full={fullWidth || undefined}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      style={{ ...buttonTokensToStyle(tokens ?? {}), ...style }}
      {...rest}
    >
      {loading ? <LoaderCircle className="fdbtn-spinner" aria-hidden /> : iconLeft}
      {children !== undefined && children !== null && <span className="fdbtn-label">{children}</span>}
      {!loading && iconRight}
    </button>
  );
});
