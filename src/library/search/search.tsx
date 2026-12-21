"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import type { SearchFieldProps, SearchSize, SearchTokens, SearchVariant } from "./types";
import "./search.css";

export const SEARCH_BASE_TOKENS: SearchTokens = {
  height: 34,
  fontSize: 13,
  radius: 8,
  width: null,
  background: "#ffffff",
  filledBackground: "#f4f5f7",
  borderColor: "#e4e4e7",
  textColor: "#181d27",
  placeholderColor: "#a4a7ae",
  accent: "#2a4bd7",
  danger: "#c4302b",
};

export const SEARCH_SIZES: Record<SearchSize, Partial<SearchTokens>> = {
  sm: { height: 28, fontSize: 12.5 },
  md: { height: 34, fontSize: 13 },
  lg: { height: 42, fontSize: 14.5 },
};

export const SEARCH_VARIANTS: Record<SearchVariant, { label: string; description: string }> = {
  outline: { label: "Outline", description: "Bordered, for toolbars and forms" },
  filled: { label: "Filled", description: "Tinted, for headers and sidebars" },
  pill: { label: "Pill", description: "Fully rounded" },
};

export function resolveSearchTokens(size: SearchSize = "md", overrides?: Partial<SearchTokens>): SearchTokens {
  return { ...SEARCH_BASE_TOKENS, ...SEARCH_SIZES[size], ...overrides };
}

export function searchTokensToStyle(t: Partial<SearchTokens>): CSSProperties {
  const px = (v: number | null | undefined) => (v == null ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdsearch-h": px(t.height),
    "--fdsearch-fs": px(t.fontSize),
    "--fdsearch-radius": px(t.radius),
    "--fdsearch-width": t.width === null ? "100%" : px(t.width),
    "--fdsearch-bg": t.background,
    "--fdsearch-filled": t.filledBackground,
    "--fdsearch-border": t.borderColor,
    "--fdsearch-fg": t.textColor,
    "--fdsearch-placeholder": t.placeholderColor,
    "--fdsearch-accent": t.accent,
    "--fdsearch-danger": t.danger,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function SearchField({
  value,
  defaultValue,
  onValueChange,
  shortcut,
  loading = false,
  error,
  variant = "outline",
  size = "md",
  tokens,
  disabled,
  placeholder = "Search",
  className,
  style,
  id,
  onKeyDown,
  ...rest
}: SearchFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const ref = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;
  const set = (v: string) => {
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };

  return (
    <div
      className={className ? `fdsearch-wrap ${className}` : "fdsearch-wrap"}
      style={{ ...searchTokensToStyle(tokens ?? {}), ...style }}
    >
      <div
        className="fdsearch"
        data-variant={variant}
        data-size={size}
        data-disabled={disabled || undefined}
        data-invalid={error ? "" : undefined}
        onMouseDown={(e) => {
          // Clicking the padding or icon focuses the input.
          if (e.target === e.currentTarget) {
            e.preventDefault();
            ref.current?.focus();
          }
        }}
      >
        <Search className="fdsearch-icon" aria-hidden />
        <input
          ref={ref}
          id={inputId}
          type="search"
          className="fdsearch-input"
          value={current}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-err` : undefined}
          aria-busy={loading || undefined}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && current) {
              e.preventDefault();
              set("");
            }
            onKeyDown?.(e);
          }}
          {...rest}
        />
        {loading ? (
          <LoaderCircle className="fdsearch-spinner" aria-hidden />
        ) : current && !disabled ? (
          <button
            type="button"
            className="fdsearch-clear"
            aria-label="Clear search"
            onClick={() => {
              set("");
              ref.current?.focus();
            }}
          >
            <X aria-hidden />
          </button>
        ) : shortcut ? (
          <kbd className="fdsearch-kbd">{shortcut}</kbd>
        ) : null}
      </div>
      {error && (
        <p className="fdsearch-error" id={`${inputId}-err`}>
          {error}
        </p>
      )}
    </div>
  );
}
