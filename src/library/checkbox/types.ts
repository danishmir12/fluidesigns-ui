import type { InputHTMLAttributes, ReactNode } from "react";

/** "default": a box with an optional label. "card": a bordered, clickable tile. */
export type CheckboxVariant = "default" | "card";

export type CheckboxSize = "sm" | "md" | "lg";

export interface CheckboxTokens {
  /** Box edge in px. */
  boxSize: number;
  /** Box corner radius in px. */
  radius: number;
  /** Label size in px. */
  fontSize: number;
  /** Checked fill and focus ring. */
  accent: string;
  /** Unchecked box border. */
  borderColor: string;
  labelColor: string;
  descriptionColor: string;
  /** Border and message colour when invalid. */
  danger: string;
  /** Card variant: corner radius in px. */
  cardRadius: number;
}

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "checked" | "defaultChecked" | "onChange"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Shows a dash instead of a tick, e.g. for "some rows selected". */
  indeterminate?: boolean;
  label?: ReactNode;
  description?: ReactNode;
  /** Marks the field invalid and shows this message under the label. */
  error?: ReactNode;
  variant?: CheckboxVariant;
  size?: CheckboxSize;
  tokens?: Partial<CheckboxTokens>;
}
