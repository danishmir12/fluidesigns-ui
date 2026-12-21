"use client";

import type { CSSProperties } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { LinkProps, LinkSize, LinkTokens, LinkVariant } from "./types";
import "./link.css";

export const LINK_BASE_TOKENS: LinkTokens = {
  fontSize: 14,
  fontWeight: 500,
  color: "#2a4bd7",
  hoverColor: "#1e3aa8",
  subtleColor: "#535862",
  underlineThickness: 1,
  underlineOffset: 3,
  underlineOpacity: 0.35,
};

export const LINK_SIZES: Record<LinkSize, Partial<LinkTokens>> = {
  sm: { fontSize: 12.5 },
  md: { fontSize: 14 },
  lg: { fontSize: 16 },
};

export const LINK_VARIANTS: Record<LinkVariant, { label: string; description: string }> = {
  inline: { label: "Inline", description: "Inside running text, underlined" },
  subtle: { label: "Subtle", description: "Quiet, for metadata and footers" },
  standalone: { label: "Standalone", description: "On its own, with an arrow" },
  external: { label: "External", description: "Opens a new tab" },
};

export function resolveLinkTokens(size: LinkSize = "md", overrides?: Partial<LinkTokens>): LinkTokens {
  return { ...LINK_BASE_TOKENS, ...LINK_SIZES[size], ...overrides };
}

export function linkTokensToStyle(t: Partial<LinkTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | number | undefined> = {
    "--fdlink-fs": px(t.fontSize),
    "--fdlink-weight": t.fontWeight,
    "--fdlink-color": t.color,
    "--fdlink-hover": t.hoverColor,
    "--fdlink-subtle": t.subtleColor,
    "--fdlink-thickness": px(t.underlineThickness),
    "--fdlink-offset": px(t.underlineOffset),
    "--fdlink-underline": t.underlineOpacity === undefined ? undefined : `${Math.round(t.underlineOpacity * 100)}%`,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function Link({ variant = "inline", size = "md", disabled = false, tokens, className, style, href, target, rel, children, ...rest }: LinkProps) {
  const external = variant === "external";
  return (
    <a
      className={className ? `fdlink ${className}` : "fdlink"}
      data-variant={variant}
      data-size={size}
      href={disabled ? undefined : href}
      aria-disabled={disabled || undefined}
      target={external ? (target ?? "_blank") : target}
      rel={external ? (rel ?? "noopener noreferrer") : rel}
      style={{ ...linkTokensToStyle(tokens ?? {}), ...style }}
      {...rest}
    >
      <span className="fdlink-text">{children}</span>
      {variant === "standalone" && <ArrowRight className="fdlink-icon" aria-hidden />}
      {external && (
        <>
          <ArrowUpRight className="fdlink-icon" aria-hidden />
          <span className="fdlink-sr">(opens in a new tab)</span>
        </>
      )}
    </a>
  );
}
