import type { ReactNode } from "react";

export type ModalVariant =
  | "default"
  | "confirmation"
  | "alert"
  | "form"
  | "destructive"
  | "information"
  | "success";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

/** System state of the modal's primary task. */
export type ModalStatus = "idle" | "loading" | "error" | "success";

export type ModalAlign = "left" | "center";

export type ModalFooterAlign = "start" | "center" | "end" | "between" | "stretch";

export type ModalShadow = "none" | "sm" | "md" | "lg" | "xl";

export type ModalButtonVariant = "primary" | "secondary" | "destructive" | "ghost";

export interface ModalAction {
  label: string;
  onClick?: () => void;
  variant?: ModalButtonVariant;
  disabled?: boolean;
  /** Use "submit" together with `form` to submit a form inside the body. */
  type?: "button" | "submit";
  form?: string;
  /** Close the modal after onClick runs. Default: secondary actions close, primary does not. */
  closes?: boolean;
}

/** Fine-grained visual tokens. Each maps to a CSS custom property. */
export interface ModalTokens {
  /** Overrides the width implied by `size` (px). */
  width: number | null;
  /** Max height of the panel (px). null = fit content up to the viewport. */
  maxHeight: number | null;
  radius: number;
  background: string;
  borderColor: string;
  borderWidth: number;
  shadow: ModalShadow;
  backdropColor: string;
  backdropOpacity: number;
  backdropBlur: number;
  headerPadding: number;
  contentPadding: number;
  footerPadding: number;
  titleSize: number;
  titleWeight: number;
  bodySize: number;
  textColor: string;
  mutedColor: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  headerDivider: boolean;
  footerDivider: boolean;
  footerBackground: string;
  /** Corner radius of the footer buttons (px). 999 = pill. */
  buttonRadius: number;
}

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  variant?: ModalVariant;
  size?: ModalSize;
  status?: ModalStatus;
  tokens?: Partial<ModalTokens>;

  title: string;
  /** Small uppercase label above the title, e.g. the context or step. */
  eyebrow?: ReactNode;
  description?: string;
  /** Full-bleed artwork above the header (illustration, image). Replaces the icon slot visually. */
  media?: ReactNode;
  /** Custom icon. Pass `null` to hide; omit to use the variant's default icon. */
  icon?: ReactNode | null;
  showIcon?: boolean;
  align?: ModalAlign;
  footerAlign?: ModalFooterAlign;

  children?: ReactNode;
  primaryAction?: ModalAction;
  secondaryAction?: ModalAction;
  /** Optional extra content on the opposite side of the footer (e.g. a checkbox or a keyboard hint; `<kbd>` is styled). */
  footerExtra?: ReactNode;

  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;

  errorMessage?: string;
  successMessage?: string;
  loadingLabel?: string;

  /**
   * Render inside this element instead of document.body. Used for inline previews:
   * the modal is positioned within the container and does not trap focus.
   */
  container?: HTMLElement | null;
  className?: string;
}
