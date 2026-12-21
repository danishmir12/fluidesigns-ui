import type { ButtonHTMLAttributes, ReactNode } from "react";

/** Visual treatment. Independent of size and state. */
export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "destructive";

export type ButtonSize = "sm" | "md" | "lg";

/** Every visual value of the button. Each maps to a CSS custom property. */
export interface ButtonTokens {
  /** Height in px. */
  height: number;
  /** Horizontal padding in px. */
  paddingX: number;
  fontSize: number;
  fontWeight: number;
  radius: number;
  /** Fill of primary buttons, tint of soft buttons, focus ring. */
  accent: string;
  /** Text on accent and destructive fills. */
  onAccent: string;
  /** Fill of destructive buttons. */
  danger: string;
  /** Text of secondary and ghost buttons. */
  textColor: string;
  /** Fill of secondary buttons. */
  background: string;
  /** Border of secondary buttons. */
  borderColor: string;
}

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner, sets aria-busy and blocks clicks. The label stays so the width doesn't jump. */
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Square button with only an icon. Pass `aria-label`. */
  iconOnly?: boolean;
  fullWidth?: boolean;
  tokens?: Partial<ButtonTokens>;
  children?: ReactNode;
}
