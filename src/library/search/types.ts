import type { InputHTMLAttributes, ReactNode } from "react";

/** "outline": bordered. "filled": tinted, no border until focus. "pill": fully rounded. */
export type SearchVariant = "outline" | "filled" | "pill";

export type SearchSize = "sm" | "md" | "lg";

export interface SearchTokens {
  height: number;
  fontSize: number;
  radius: number;
  /** Fixed width in px. `null` fills the container. */
  width: number | null;
  background: string;
  /** Fill of the "filled" variant. */
  filledBackground: string;
  borderColor: string;
  textColor: string;
  placeholderColor: string;
  /** Focus border and ring. */
  accent: string;
  danger: string;
}

export interface SearchFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "value" | "defaultValue" | "onChange" | "type"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Keyboard hint shown on the right while the field is empty, e.g. "⌘K". */
  shortcut?: ReactNode;
  /** Shows a spinner on the right, e.g. while results load. */
  loading?: boolean;
  /** Marks the field invalid and shows this message under it. */
  error?: ReactNode;
  variant?: SearchVariant;
  size?: SearchSize;
  tokens?: Partial<SearchTokens>;
}
