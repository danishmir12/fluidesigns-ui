"use client";

import type { CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationProps, PaginationSize, PaginationTokens, PaginationVariant } from "./types";
import "./pagination.css";

export const PAGINATION_BASE_TOKENS: PaginationTokens = {
  height: 32,
  fontSize: 13,
  radius: 8,
  textColor: "#181d27",
  mutedColor: "#535862",
  borderColor: "#e4e4e7",
  activeBackground: "#ffffff",
  hoverBackground: "#f5f5f5",
  accent: "#2a4bd7",
};

export const PAGINATION_SIZES: Record<PaginationSize, Partial<PaginationTokens>> = {
  sm: { height: 28, fontSize: 12.5 },
  md: { height: 32, fontSize: 13 },
  lg: { height: 38, fontSize: 14 },
};

export const PAGINATION_VARIANTS: Record<PaginationVariant, { label: string; description: string }> = {
  numbered: { label: "Numbered", description: "Previous, pages with gaps, Next" },
  compact: { label: "Compact", description: "Icon arrows around the pages" },
  simple: { label: "Simple", description: "Arrows and “Page 3 of 12”" },
};

export function resolvePaginationTokens(size: PaginationSize = "md", overrides?: Partial<PaginationTokens>): PaginationTokens {
  return { ...PAGINATION_BASE_TOKENS, ...PAGINATION_SIZES[size], ...overrides };
}

export function paginationTokensToStyle(t: Partial<PaginationTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdpg-h": px(t.height),
    "--fdpg-fs": px(t.fontSize),
    "--fdpg-radius": px(t.radius),
    "--fdpg-fg": t.textColor,
    "--fdpg-muted": t.mutedColor,
    "--fdpg-border": t.borderColor,
    "--fdpg-active-bg": t.activeBackground,
    "--fdpg-hover-bg": t.hoverBackground,
    "--fdpg-accent": t.accent,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/**
 * Page numbers to show, with "gap" where pages are skipped.
 * Always shows the first and last page; keeps the length constant while paging
 * so the buttons don't jump around.
 */
export function paginationRange(page: number, pageCount: number, siblingCount = 1): (number | "gap")[] {
  const total = siblingCount * 2 + 5;
  if (pageCount <= total) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const left = Math.max(page - siblingCount, 1);
  const right = Math.min(page + siblingCount, pageCount);
  const showLeftGap = left > 3;
  const showRightGap = right < pageCount - 2;
  const span = siblingCount * 2 + 3;
  if (!showLeftGap) return [...Array.from({ length: span }, (_, i) => i + 1), "gap", pageCount];
  if (!showRightGap) return [1, "gap", ...Array.from({ length: span }, (_, i) => pageCount - span + i + 1)];
  return [1, "gap", ...Array.from({ length: right - left + 1 }, (_, i) => left + i), "gap", pageCount];
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  siblingCount = 1,
  variant = "numbered",
  size = "md",
  disabled = false,
  previousLabel = "Previous",
  nextLabel = "Next",
  tokens,
  className,
  "aria-label": ariaLabel = "Pagination",
}: PaginationProps) {
  const count = Math.max(1, pageCount);
  const current = Math.min(Math.max(1, page), count);
  const go = (p: number) => {
    if (!disabled && p >= 1 && p <= count && p !== current) onPageChange(p);
  };
  const labels = variant === "numbered";

  return (
    <nav
      className={className ? `fdpg ${className}` : "fdpg"}
      aria-label={ariaLabel}
      data-variant={variant}
      data-size={size}
      data-disabled={disabled || undefined}
      style={paginationTokensToStyle(tokens ?? {})}
    >
      <button
        type="button"
        className="fdpg-btn fdpg-step"
        onClick={() => go(current - 1)}
        disabled={disabled || current === 1}
        aria-label={labels ? undefined : previousLabel}
      >
        <ChevronLeft aria-hidden />
        {labels && <span>{previousLabel}</span>}
      </button>

      {variant === "simple" ? (
        <span className="fdpg-status" aria-live="polite">
          Page <strong>{current}</strong> of {count}
        </span>
      ) : (
        <ol className="fdpg-pages">
          {paginationRange(current, count, siblingCount).map((p, i) =>
            p === "gap" ? (
              <li key={`gap-${i}`} className="fdpg-gap" aria-hidden>
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  className="fdpg-btn fdpg-page"
                  aria-current={p === current ? "page" : undefined}
                  aria-label={`Page ${p}`}
                  disabled={disabled}
                  onClick={() => go(p)}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ol>
      )}

      <button
        type="button"
        className="fdpg-btn fdpg-step"
        onClick={() => go(current + 1)}
        disabled={disabled || current === count}
        aria-label={labels ? undefined : nextLabel}
      >
        {labels && <span>{nextLabel}</span>}
        <ChevronRight aria-hidden />
      </button>
    </nav>
  );
}
