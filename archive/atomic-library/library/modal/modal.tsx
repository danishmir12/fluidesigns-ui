"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import {
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Info,
  LoaderCircle,
  TriangleAlert,
  X,
} from "lucide-react";
import type {
  ModalAction,
  ModalProps,
  ModalShadow,
  ModalSize,
  ModalTokens,
  ModalVariant,
} from "./types";
import "./modal.css";

/* -------------------------------------------------------------------------- */
/*                                   Tokens                                   */
/* -------------------------------------------------------------------------- */

export const MODAL_SIZE_WIDTHS: Record<ModalSize, number | null> = {
  sm: 400,
  md: 520,
  lg: 680,
  xl: 880,
  full: null,
};

export const MODAL_BASE_TOKENS: ModalTokens = {
  width: null,
  maxHeight: null,
  radius: 12,
  background: "#ffffff",
  borderColor: "#e5e5e1",
  borderWidth: 1,
  shadow: "lg",
  backdropColor: "#111318",
  backdropOpacity: 0.4,
  backdropBlur: 2,
  headerPadding: 24,
  contentPadding: 24,
  footerPadding: 16,
  titleSize: 16,
  titleWeight: 600,
  bodySize: 13.5,
  textColor: "#111318",
  mutedColor: "#5b606b",
  primaryColor: "#111318",
  accentColor: "#2a4bd7",
  fontFamily: "inherit",
  headerDivider: false,
  footerDivider: true,
  footerBackground: "#fafaf9",
  buttonRadius: 7,
};

const SHADOWS: Record<ModalShadow, string> = {
  none: "none",
  sm: "0 1px 2px rgb(17 19 24 / 0.06), 0 2px 6px rgb(17 19 24 / 0.06)",
  md: "0 2px 4px rgb(17 19 24 / 0.04), 0 8px 24px rgb(17 19 24 / 0.10)",
  lg: "0 4px 8px rgb(17 19 24 / 0.04), 0 20px 48px rgb(17 19 24 / 0.16)",
  xl: "0 8px 16px rgb(17 19 24 / 0.06), 0 32px 80px rgb(17 19 24 / 0.24)",
};

type Tone = "neutral" | "accent" | "warning" | "danger" | "success";

export const MODAL_VARIANTS: Record<
  ModalVariant,
  { tone: Tone; icon: ReactNode | null; primary: ModalAction["variant"] }
> = {
  default: { tone: "neutral", icon: null, primary: "primary" },
  form: { tone: "neutral", icon: null, primary: "primary" },
  confirmation: { tone: "accent", icon: <CircleHelp size={20} />, primary: "primary" },
  information: { tone: "accent", icon: <Info size={20} />, primary: "primary" },
  alert: { tone: "warning", icon: <TriangleAlert size={20} />, primary: "primary" },
  destructive: { tone: "danger", icon: <CircleAlert size={20} />, primary: "destructive" },
  success: { tone: "success", icon: <CircleCheck size={20} />, primary: "primary" },
};

export function resolveModalTokens(overrides: Partial<ModalTokens> = {}): ModalTokens {
  return { ...MODAL_BASE_TOKENS, ...overrides };
}

export function modalTokensToStyle(t: ModalTokens, size: ModalSize): CSSProperties {
  const width = t.width ?? MODAL_SIZE_WIDTHS[size];
  return {
    "--fdm-width": width ? `${width}px` : "100%",
    "--fdm-max-height": t.maxHeight ? `${t.maxHeight}px` : "100%",
    "--fdm-radius": `${t.radius}px`,
    "--fdm-bg": t.background,
    "--fdm-border": t.borderColor,
    "--fdm-border-width": `${t.borderWidth}px`,
    "--fdm-shadow": SHADOWS[t.shadow],
    "--fdm-header-p": `${t.headerPadding}px`,
    "--fdm-content-p": `${t.contentPadding}px`,
    "--fdm-footer-p": `${t.footerPadding}px`,
    "--fdm-title-size": `${t.titleSize}px`,
    "--fdm-title-weight": t.titleWeight,
    "--fdm-body-size": `${t.bodySize}px`,
    "--fdm-fg": t.textColor,
    "--fdm-muted": t.mutedColor,
    "--fdm-primary": t.primaryColor,
    "--fdm-accent": t.accentColor,
    "--fdm-font-family": t.fontFamily,
    "--fdm-footer-bg": t.footerBackground,
    "--fdm-btn-radius": `${t.buttonRadius}px`,
  } as CSSProperties;
}

function backdropStyle(t: ModalTokens): CSSProperties {
  return {
    "--fdm-backdrop": `color-mix(in srgb, ${t.backdropColor} ${Math.round(t.backdropOpacity * 100)}%, transparent)`,
    "--fdm-backdrop-blur": `${t.backdropBlur}px`,
  } as CSSProperties;
}

/* -------------------------------------------------------------------------- */
/*                                   Button                                   */
/* -------------------------------------------------------------------------- */

export function ModalButton({
  action,
  fallbackVariant,
  loading,
  loadingLabel,
  onClose,
}: {
  action: ModalAction;
  fallbackVariant: NonNullable<ModalAction["variant"]>;
  loading?: boolean;
  loadingLabel?: string;
  onClose?: () => void;
}) {
  const variant = action.variant ?? fallbackVariant;
  return (
    <button
      type={action.type ?? "button"}
      form={action.form}
      className="fdm-btn"
      data-variant={variant}
      data-loading={loading || undefined}
      disabled={action.disabled || loading}
      aria-busy={loading || undefined}
      onClick={() => {
        action.onClick?.();
        if (action.closes) onClose?.();
      }}
    >
      {loading && <LoaderCircle size={14} className="fdm-spin" aria-hidden />}
      {loading && loadingLabel ? loadingLabel : action.label}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*                                    Modal                                   */
/* -------------------------------------------------------------------------- */

export function Modal({
  open,
  onOpenChange,
  variant = "default",
  size = "md",
  status = "idle",
  tokens: tokenOverrides,
  title,
  eyebrow,
  description,
  media,
  icon,
  showIcon = true,
  align = "left",
  footerAlign = "end",
  children,
  primaryAction,
  secondaryAction,
  footerExtra,
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEscape = true,
  errorMessage = "Something went wrong. Please try again.",
  successMessage = "Your changes have been saved.",
  loadingLabel,
  container,
  className,
}: ModalProps) {
  const tokens = useMemo(() => resolveModalTokens(tokenOverrides), [tokenOverrides]);
  const config = MODAL_VARIANTS[variant];
  const resolvedIcon = icon === undefined ? config.icon : icon;
  const contained = container !== undefined;
  const close = () => onOpenChange(false);
  const hasFooter = Boolean(primaryAction || secondaryAction || footerExtra);

  const content = (
    <Dialog.Content
      className={["fdm", className].filter(Boolean).join(" ")}
      style={modalTokensToStyle(tokens, size)}
      data-size={size}
      data-variant={variant}
      data-align={align}
      data-tone={config.tone}
      data-contained={contained || undefined}
      aria-modal={contained ? undefined : true}
      data-header-divider={tokens.headerDivider || undefined}
      data-footer-divider={tokens.footerDivider || undefined}
      data-media={media ? true : undefined}
      {...(description ? {} : { "aria-describedby": undefined })}
      onOpenAutoFocus={contained ? (e) => e.preventDefault() : undefined}
      onEscapeKeyDown={(e) => {
        if (!closeOnEscape) e.preventDefault();
      }}
      onPointerDownOutside={(e) => {
        if (contained || !closeOnBackdrop) e.preventDefault();
      }}
      onInteractOutside={(e) => {
        if (contained || !closeOnBackdrop) e.preventDefault();
      }}
    >
      {media && (
        <div className="fdm-media" aria-hidden>
          {media}
        </div>
      )}
      <div className="fdm-header">
        {showIcon && !media && resolvedIcon && (
          <span className="fdm-icon" aria-hidden>
            {resolvedIcon}
          </span>
        )}
        <div className="fdm-heading">
          {eyebrow && <div className="fdm-eyebrow">{eyebrow}</div>}
          <Dialog.Title className="fdm-title">{title}</Dialog.Title>
          {description ? (
            <Dialog.Description className="fdm-description">{description}</Dialog.Description>
          ) : null}
        </div>
      </div>

      {(children || status === "error" || status === "success") && (
        <div className="fdm-body">
          {status === "error" && (
            <div className="fdm-banner" data-tone="danger" role="alert">
              <CircleAlert size={15} aria-hidden />
              <span>{errorMessage}</span>
            </div>
          )}
          {status === "success" && (
            <div className="fdm-banner" data-tone="success" role="status">
              <CircleCheck size={15} aria-hidden />
              <span>{successMessage}</span>
            </div>
          )}
          {children}
        </div>
      )}

      {hasFooter && (
        <div className="fdm-footer" data-align={footerAlign}>
          {footerExtra && <div className="fdm-footer-extra">{footerExtra}</div>}
          <div className="fdm-actions">
            {secondaryAction && (
              <ModalButton
                action={{ closes: true, ...secondaryAction }}
                fallbackVariant="secondary"
                onClose={close}
              />
            )}
            {primaryAction && (
              <ModalButton
                action={primaryAction}
                fallbackVariant={config.primary ?? "primary"}
                loading={status === "loading"}
                loadingLabel={loadingLabel}
                onClose={close}
              />
            )}
          </div>
        </div>
      )}

      {showCloseButton && (
        <Dialog.Close className="fdm-close" aria-label="Close">
          <X size={16} aria-hidden />
        </Dialog.Close>
      )}
    </Dialog.Content>
  );

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={!contained}>
      <Dialog.Portal container={container ?? undefined}>
        {contained ? (
          open && (
            <div className="fdm-layer" data-contained style={backdropStyle(tokens)}>
              <div
                className="fdm-backdrop"
                aria-hidden
                onClick={closeOnBackdrop ? close : undefined}
              />
              {content}
            </div>
          )
        ) : (
          <>
            <Dialog.Overlay className="fdm-backdrop" style={backdropStyle(tokens)} />
            <div className="fdm-layer" style={backdropStyle(tokens)}>
              {content}
            </div>
          </>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Form field helper                             */
/* -------------------------------------------------------------------------- */

export function ModalField({
  label,
  hint,
  error,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="fdm-field" data-invalid={error ? true : undefined}>
      <label className="fdm-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? <span className="fdm-error">{error}</span> : hint ? <span className="fdm-hint">{hint}</span> : null}
    </div>
  );
}
