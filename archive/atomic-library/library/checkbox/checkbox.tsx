"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { CheckboxProps, CheckboxSize, CheckboxTokens, CheckboxVariant } from "./types";
import "./checkbox.css";

export const CHECKBOX_BASE_TOKENS: CheckboxTokens = {
  boxSize: 16,
  radius: 4,
  fontSize: 13.5,
  accent: "#2a4bd7",
  borderColor: "#d4d4d4",
  labelColor: "#181d27",
  descriptionColor: "#717680",
  danger: "#c4302b",
  cardRadius: 10,
};

export const CHECKBOX_SIZES: Record<CheckboxSize, Partial<CheckboxTokens>> = {
  sm: { boxSize: 14, radius: 3.5, fontSize: 12.5 },
  md: { boxSize: 16, radius: 4, fontSize: 13.5 },
  lg: { boxSize: 20, radius: 5, fontSize: 15 },
};

export const CHECKBOX_VARIANTS: Record<CheckboxVariant, { label: string; description: string }> = {
  default: { label: "Default", description: "Box with an optional label" },
  card: { label: "Card", description: "Bordered tile; the whole tile toggles" },
};

export function resolveCheckboxTokens(size: CheckboxSize = "md", overrides?: Partial<CheckboxTokens>): CheckboxTokens {
  return { ...CHECKBOX_BASE_TOKENS, ...CHECKBOX_SIZES[size], ...overrides };
}

export function checkboxTokensToStyle(t: Partial<CheckboxTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdcb-box": px(t.boxSize),
    "--fdcb-radius": px(t.radius),
    "--fdcb-fs": px(t.fontSize),
    "--fdcb-accent": t.accent,
    "--fdcb-border": t.borderColor,
    "--fdcb-fg": t.labelColor,
    "--fdcb-muted": t.descriptionColor,
    "--fdcb-danger": t.danger,
    "--fdcb-card-radius": px(t.cardRadius),
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

export function Checkbox({
  checked,
  defaultChecked,
  onCheckedChange,
  indeterminate = false,
  label,
  description,
  error,
  variant = "default",
  size = "md",
  tokens,
  disabled,
  id,
  className,
  style,
  ...rest
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const ref = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultChecked ?? false);
  const isChecked = checked ?? inner;

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const describedBy = [description ? `${inputId}-desc` : null, error ? `${inputId}-err` : null].filter(Boolean).join(" ") || undefined;

  return (
    <label
      htmlFor={inputId}
      className={className ? `fdcb ${className}` : "fdcb"}
      data-variant={variant}
      data-size={size}
      data-checked={isChecked || indeterminate || undefined}
      data-invalid={error ? "" : undefined}
      data-disabled={disabled || undefined}
      style={{ ...checkboxTokensToStyle(tokens ?? {}), ...style }}
    >
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        className="fdcb-input"
        checked={isChecked}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          if (checked === undefined) setInner(e.target.checked);
          onCheckedChange?.(e.target.checked);
        }}
        {...rest}
      />
      {(label || description || error) && (
        <span className="fdcb-text">
          {label && <span className="fdcb-label">{label}</span>}
          {description && (
            <span className="fdcb-description" id={`${inputId}-desc`}>
              {description}
            </span>
          )}
          {error && (
            <span className="fdcb-error" id={`${inputId}-err`}>
              {error}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
