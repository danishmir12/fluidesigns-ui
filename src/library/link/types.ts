import type { AnchorHTMLAttributes, ReactNode } from "react";

/**
 * "inline": inside running text, underlined.
 * "subtle": quiet, for metadata and footers.
 * "standalone": on its own line, with an arrow that nudges on hover.
 * "external": opens a new tab and says so with an icon.
 */
export type LinkVariant = "inline" | "subtle" | "standalone" | "external";

export type LinkSize = "sm" | "md" | "lg";

export interface LinkTokens {
  fontSize: number;
  fontWeight: number;
  color: string;
  hoverColor: string;
  /** Colour of the "subtle" variant. */
  subtleColor: string;
  /** Underline thickness in px. */
  underlineThickness: number;
  /** Gap between text and underline in px. */
  underlineOffset: number;
  /** Underline opacity at rest, 0–1. It reaches 1 on hover. */
  underlineOpacity: number;
}

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> {
  variant?: LinkVariant;
  size?: LinkSize;
  /** Renders without href and with aria-disabled, so it can't be followed. */
  disabled?: boolean;
  tokens?: Partial<LinkTokens>;
  children?: ReactNode;
}
