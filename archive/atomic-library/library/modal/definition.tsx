"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, RotateCcw } from "lucide-react";
import type { CodeTab, ComponentDefinition } from "@/registry/types";
import { SOURCES } from "@/generated/sources";
import { hasValue } from "@/lib/axis";
import { byText } from "@/lib/demo";
import { cssBlock, diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { MODAL_BASE_TOKENS, MODAL_SIZE_WIDTHS, Modal, ModalField, modalTokensToStyle } from "./modal";
import type {
  ModalAlign,
  ModalButtonVariant,
  ModalFooterAlign,
  ModalShadow,
  ModalSize,
  ModalTokens,
  ModalVariant,
} from "./types";

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

export type ModalState = "hover" | "focus" | "disabled" | "loading" | "error" | "success";

export type ModalConfig = {
  variant: ModalVariant;
  size: ModalSize;
  /** Comma-separated states ("" = default), e.g. "focus,disabled". */
  state: string;
  align: ModalAlign;
  footerAlign: ModalFooterAlign;
  showIcon: boolean;
  showDescription: boolean;
  showCloseButton: boolean;
  showSecondary: boolean;
  closeOnBackdrop: boolean;
  closeOnEscape: boolean;
  primaryVariant: "auto" | ModalButtonVariant;
  secondaryVariant: ModalButtonVariant;
  longContent: boolean;
  showEyebrow: boolean;
  showMedia: boolean;
  showHint: boolean;
  /* tokens (0 = automatic for width / maxHeight) */
  width: number;
  maxHeight: number;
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
  buttonRadius: number;
};

const TOKEN_KEYS = Object.keys(MODAL_BASE_TOKENS) as (keyof ModalTokens)[];

export const MODAL_DEFAULTS: ModalConfig = {
  variant: "confirmation",
  size: "md",
  state: "",
  align: "left",
  footerAlign: "end",
  showIcon: true,
  showDescription: true,
  showCloseButton: true,
  showSecondary: true,
  closeOnBackdrop: true,
  closeOnEscape: true,
  primaryVariant: "auto",
  secondaryVariant: "secondary",
  longContent: false,
  showEyebrow: true,
  showMedia: true,
  showHint: true,
  ...MODAL_BASE_TOKENS,
  width: 0,
  maxHeight: 0,
};

const has = hasValue;

function taskState(c: ModalConfig): "loading" | "error" | "success" | undefined {
  return (["loading", "error", "success"] as const).find((s) => has(c.state, s));
}

function tokensOf(c: ModalConfig): ModalTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  t.width = c.width > 0 ? c.width : null;
  t.maxHeight = c.maxHeight > 0 ? c.maxHeight : null;
  return t as unknown as ModalTokens;
}

export function modalTokenOverrides(c: ModalConfig): Partial<ModalTokens> {
  return diff(tokensOf(c), MODAL_BASE_TOKENS, TOKEN_KEYS);
}

/* -------------------------------------------------------------------------- */
/*                              Variant examples                              */
/* -------------------------------------------------------------------------- */

interface Example {
  component: string;
  title: string;
  description: string;
  primary: string;
  secondary?: string;
  loadingLabel: string;
  successMessage: string;
  errorMessage: string;
  /** Body as JSX for the preview and as source for the export. */
  body?: (ctx: { confirmText: string; setConfirmText: (v: string) => void }) => ReactNode;
  bodySource?: string;
  bodyHtml?: string;
  /** Small uppercase context label above the title. */
  eyebrow?: string;
  /** Footer hint as HTML (only `<kbd>` tags); shown on the left of the footer. */
  hint?: string;
  /** Header artwork (SVG markup valid as JSX and HTML). */
  media?: string;
}

/**
 * Header artwork for the success example. The markup is valid as both JSX and
 * HTML so the same string feeds the preview and every export.
 */
const SUCCESS_ART = `<svg viewBox="0 0 520 164" width="520" height="164" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="311.8" y1="86.7" x2="409.4" y2="95.5" stroke="#157f3d" opacity="0.22" /><line x1="310.7" y1="105.8" x2="366.8" y2="132.2" stroke="#157f3d" opacity="0.12" /><line x1="296.7" y1="118.9" x2="365.8" y2="188.4" stroke="#157f3d" opacity="0.22" /><line x1="283.5" y1="132.8" x2="309.6" y2="189.1" stroke="#157f3d" opacity="0.12" /><line x1="264.4" y1="133.8" x2="272.7" y2="231.5" stroke="#157f3d" opacity="0.22" /><line x1="245.4" y1="136.1" x2="229.1" y2="195.9" stroke="#157f3d" opacity="0.12" /><line x1="230.1" y1="124.5" x2="173.6" y2="204.6" stroke="#157f3d" opacity="0.22" /><line x1="214.0" y1="114.0" x2="163.2" y2="149.4" stroke="#157f3d" opacity="0.12" /><line x1="209.7" y1="95.3" x2="115.0" y2="120.4" stroke="#157f3d" opacity="0.22" /><line x1="204.2" y1="77.0" x2="142.5" y2="71.4" stroke="#157f3d" opacity="0.12" /><line x1="212.9" y1="59.9" x2="124.2" y2="18.2" stroke="#157f3d" opacity="0.22" /><line x1="220.5" y1="42.3" x2="176.8" y2="-1.7" stroke="#157f3d" opacity="0.12" /><line x1="238.2" y1="34.8" x2="197.0" y2="-54.1" stroke="#157f3d" opacity="0.22" /><line x1="255.3" y1="26.2" x2="250.0" y2="-35.6" stroke="#157f3d" opacity="0.12" /><line x1="273.6" y1="31.8" x2="299.2" y2="-62.8" stroke="#157f3d" opacity="0.22" /><line x1="292.2" y1="36.2" x2="327.9" y2="-14.5" stroke="#157f3d" opacity="0.12" /><line x1="302.7" y1="52.3" x2="383.1" y2="-3.7" stroke="#157f3d" opacity="0.22" /><line x1="314.1" y1="67.7" x2="374.1" y2="51.8" stroke="#157f3d" opacity="0.12" /><rect x="150" y="34" width="10" height="4" rx="2" fill="#f5b93a" transform="rotate(-24 155 36)" /><rect x="372" y="44" width="12" height="4" rx="2" fill="#6f8cf4" transform="rotate(32 378 46)" /><rect x="176" y="118" width="12" height="4" rx="2" fill="#f08aa6" transform="rotate(18 182 120)" /><rect x="346" y="122" width="10" height="4" rx="2" fill="#f5b93a" transform="rotate(-40 351 124)" /><circle cx="204" cy="30" r="3" fill="#6f8cf4" /><circle cx="330" cy="26" r="2.5" fill="#f08aa6" /><circle cx="402" cy="96" r="3" fill="#157f3d" opacity="0.5" /><circle cx="120" cy="88" r="2.5" fill="#f5b93a" /><circle cx="232" cy="140" r="2" fill="#157f3d" opacity="0.5" /><rect x="226" y="48" width="68" height="68" rx="18" fill="#157f3d" /><rect x="226" y="48" width="68" height="68" rx="18" fill="#ffffff" opacity="0.08" /><polygon points="243,82 250,75 256,81 271,66 278,73 256,95" fill="#ffffff" /></svg>`;

const EXAMPLES: Record<ModalVariant, Example> = {
  default: {
    eyebrow: "Atlas Redesign · Sharing",
    component: "ShareProjectModal",
    title: "Share “Atlas Redesign”",
    description: "Anyone with the link can view. Only workspace members can edit.",
    primary: "Copy link",
    secondary: "Cancel",
    loadingLabel: "Copying…",
    successMessage: "Link copied to clipboard.",
    errorMessage: "We couldn’t create a share link. Try again.",
    body: () => (
      <div className="fdm-field">
        <label className="fdm-label" htmlFor="share-link">Project link</label>
        <input id="share-link" className="fdm-input" readOnly value="https://fluidesigns.app/p/atlas-redesign" />
      </div>
    ),
    bodySource: `<div className="fdm-field">
          <label className="fdm-label" htmlFor="share-link">Project link</label>
          <input id="share-link" className="fdm-input" readOnly value="https://fluidesigns.app/p/atlas-redesign" />
        </div>`,
    bodyHtml: `<div class="fdm-field">
          <label class="fdm-label" for="share-link">Project link</label>
          <input id="share-link" class="fdm-input" readonly value="https://fluidesigns.app/p/atlas-redesign" />
        </div>`,
  },
  confirmation: {
    eyebrow: "Production · 14 changes",
    component: "PublishModal",
    title: "Publish changes to production?",
    description: "14 changes will go live on fluidesigns.com. Visitors see the new version within a minute.",
    primary: "Publish",
    secondary: "Cancel",
    loadingLabel: "Publishing…",
    successMessage: "Published. The new version is live.",
    errorMessage: "Publishing failed: the build step timed out. Your changes are safe; try again.",
  },
  alert: {
    eyebrow: "Security",
    component: "SessionExpiryModal",
    title: "Your session is about to expire",
    description: "You’ve been inactive for 25 minutes. Unsaved changes will be lost in 5 minutes.",
    primary: "Stay signed in",
    secondary: "Sign out",
    loadingLabel: "Refreshing…",
    successMessage: "Session extended for another 30 minutes.",
    errorMessage: "We couldn’t refresh your session. Save your work and sign in again.",
  },
  form: {
    eyebrow: "Northwind workspace",
    component: "InviteMembersModal",
    hint: "Press <kbd>↵</kbd> to send",
    title: "Invite team members",
    description: "Invitees get access to every project in this workspace.",
    primary: "Send invite",
    secondary: "Cancel",
    loadingLabel: "Sending…",
    successMessage: "Invite sent to the new team member.",
    errorMessage: "That email already belongs to a workspace member.",
    body: () => (
      <form id="invite-form" className="fdm-form" onSubmit={(e) => e.preventDefault()} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <ModalField label="Email address" htmlFor="invite-email" hint="Separate multiple addresses with commas.">
          <input id="invite-email" className="fdm-input" type="email" placeholder="name@company.com" defaultValue="aiko@brightline.studio" />
        </ModalField>
        <div className="fdm-row">
          <ModalField label="Role" htmlFor="invite-role">
            <select id="invite-role" className="fdm-select" defaultValue="editor">
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </ModalField>
          <ModalField label="Team" htmlFor="invite-team">
            <select id="invite-team" className="fdm-select" defaultValue="design">
              <option value="design">Design</option>
              <option value="engineering">Engineering</option>
            </select>
          </ModalField>
        </div>
        <ModalField label="Personal note" htmlFor="invite-note">
          <textarea id="invite-note" className="fdm-textarea" placeholder="Optional" />
        </ModalField>
      </form>
    ),
    bodySource: `<form id="invite-form" onSubmit={(e) => e.preventDefault()} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <ModalField label="Email address" htmlFor="invite-email" hint="Separate multiple addresses with commas.">
            <input id="invite-email" className="fdm-input" type="email" placeholder="name@company.com" />
          </ModalField>
          <ModalField label="Role" htmlFor="invite-role">
            <select id="invite-role" className="fdm-select" defaultValue="editor">
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </ModalField>
          <ModalField label="Personal note" htmlFor="invite-note">
            <textarea id="invite-note" className="fdm-textarea" placeholder="Optional" />
          </ModalField>
        </form>`,
    bodyHtml: `<form id="invite-form" method="dialog" style="display:flex;flex-direction:column;gap:14px">
          <div class="fdm-field">
            <label class="fdm-label" for="invite-email">Email address</label>
            <input id="invite-email" class="fdm-input" type="email" placeholder="name@company.com" required />
            <span class="fdm-hint">Separate multiple addresses with commas.</span>
          </div>
          <div class="fdm-field">
            <label class="fdm-label" for="invite-role">Role</label>
            <select id="invite-role" class="fdm-select"><option>Viewer</option><option selected>Editor</option><option>Admin</option></select>
          </div>
        </form>`,
  },
  destructive: {
    eyebrow: "Danger zone",
    component: "DeleteProjectModal",
    title: "Delete “Atlas Redesign”?",
    description: "This permanently deletes the project, its 48 components and all version history. This can’t be undone.",
    primary: "Delete project",
    secondary: "Cancel",
    loadingLabel: "Deleting…",
    successMessage: "Project deleted.",
    errorMessage: "Only workspace owners can delete projects.",
    body: ({ confirmText, setConfirmText }) => (
      <ModalField label="Type DELETE to confirm" htmlFor="confirm-delete">
        <input
          id="confirm-delete"
          className="fdm-input"
          autoComplete="off"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="DELETE"
        />
      </ModalField>
    ),
    bodySource: `<ModalField label="Type DELETE to confirm" htmlFor="confirm-delete">
          <input
            id="confirm-delete"
            className="fdm-input"
            autoComplete="off"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
          />
        </ModalField>`,
    bodyHtml: `<div class="fdm-field">
          <label class="fdm-label" for="confirm-delete">Type DELETE to confirm</label>
          <input id="confirm-delete" class="fdm-input" autocomplete="off" placeholder="DELETE" />
        </div>`,
  },
  information: {
    eyebrow: "Release notes · Dec 2026",
    component: "WhatsNewModal",
    title: "What’s new in Fluidesigns 2.4",
    description: "A few improvements shipped this week.",
    primary: "Got it",
    loadingLabel: "Loading…",
    successMessage: "You’re all caught up.",
    errorMessage: "Release notes couldn’t be loaded.",
    body: () => (
      <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, color: "var(--fdm-muted)", textAlign: "left" }}>
        <li>Data tables support expandable rows and sticky headers.</li>
        <li>Every component exports React, HTML, CSS and Tailwind code.</li>
        <li>Design tokens now drive spacing, radius and elevation.</li>
      </ul>
    ),
    bodySource: `<ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
          <li>Data tables support expandable rows and sticky headers.</li>
          <li>Every component exports React, HTML, CSS and Tailwind code.</li>
          <li>Design tokens now drive spacing, radius and elevation.</li>
        </ul>`,
    bodyHtml: `<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px">
          <li>Data tables support expandable rows and sticky headers.</li>
          <li>Every component exports React, HTML, CSS and Tailwind code.</li>
          <li>Design tokens now drive spacing, radius and elevation.</li>
        </ul>`,
  },
  success: {
    media: SUCCESS_ART,
    component: "PaymentSuccessModal",
    title: "Payment received",
    description: "Invoice INV-2041 for $1,240.00 is paid. A receipt was sent to billing@northwind.io.",
    primary: "View receipt",
    secondary: "Close",
    loadingLabel: "Opening…",
    successMessage: "Receipt downloaded.",
    errorMessage: "The receipt couldn’t be generated.",
  },
};

const LONG_TEXT = [
  "Fluidesigns stores project files in the region you selected when the workspace was created. Backups are kept for 30 days and encrypted at rest.",
  "Members with the Editor role can change components, tokens and documentation. Viewers can browse, copy code and leave comments but cannot publish.",
  "When a project is archived it becomes read-only. Archived projects don’t count towards your plan’s project limit and can be restored at any time.",
  "Exports include the component source, its stylesheet and a usage example. Generated code reflects the configuration selected in the playground.",
  "Audit logs record who changed what and when. Workspace owners can export the log as CSV from Settings → Security.",
  "If you need help, contact support from the Help menu. Enterprise customers have a dedicated success manager and a 4-hour response target.",
];

/* -------------------------------------------------------------------------- */
/*                                   Preview                                  */
/* -------------------------------------------------------------------------- */

function primaryVariantFor(c: ModalConfig): ModalButtonVariant | undefined {
  return c.primaryVariant === "auto" ? undefined : c.primaryVariant;
}

function ModalPreview({ config: c, infoSlot }: { config: ModalConfig; infoSlot?: HTMLElement | null }) {
  const hosted = infoSlot !== undefined;
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [stageOpen, setStageOpen] = useState(true);
  const [liveOpen, setLiveOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [log, setLog] = useState<string | null>(null);
  const ex = EXAMPLES[c.variant];
  const overrides = useMemo(() => modalTokenOverrides(c), [c]);

  // Reopen the inline preview and clear typed input when the variant changes.
  const [prevVariant, setPrevVariant] = useState(c.variant);
  if (prevVariant !== c.variant) {
    setPrevVariant(c.variant);
    setStageOpen(true);
    setConfirmText("");
  }

  const status = taskState(c) ?? "idle";
  const destructiveLocked = c.variant === "destructive" && confirmText !== "DELETE";

  const render = useCallback(
    (open: boolean, onOpenChange: (o: boolean) => void, container?: HTMLElement | null) => (
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        container={container}
        variant={c.variant}
        size={c.size}
        status={status}
        tokens={overrides}
        title={ex.title}
        description={c.showDescription ? ex.description : undefined}
        eyebrow={c.showEyebrow ? ex.eyebrow : undefined}
        media={c.showMedia && ex.media ? <div dangerouslySetInnerHTML={{ __html: ex.media }} /> : undefined}
        footerExtra={c.showHint && ex.hint ? <span dangerouslySetInnerHTML={{ __html: ex.hint }} /> : undefined}
        showIcon={c.showIcon}
        align={c.align}
        footerAlign={c.footerAlign}
        showCloseButton={c.showCloseButton}
        closeOnBackdrop={c.closeOnBackdrop}
        closeOnEscape={c.closeOnEscape}
        loadingLabel={ex.loadingLabel}
        successMessage={ex.successMessage}
        errorMessage={ex.errorMessage}
        primaryAction={{
          label: ex.primary,
          variant: primaryVariantFor(c),
          disabled: has(c.state, "disabled") || (c.variant === "destructive" && !c.state && destructiveLocked),
          type: c.variant === "form" ? "submit" : "button",
          form: c.variant === "form" ? "invite-form" : undefined,
          onClick: () => setLog(`${ex.primary} clicked`),
        }}
        secondaryAction={
          c.showSecondary && ex.secondary
            ? { label: ex.secondary, variant: c.secondaryVariant, onClick: () => setLog(`${ex.secondary} clicked (closes)`) }
            : undefined
        }
      >
        {ex.body?.({ confirmText, setConfirmText })}
        {c.longContent && LONG_TEXT.concat(LONG_TEXT).map((p, i) => <p key={i}>{p}</p>)}
      </Modal>
    ),
    [c, ex, overrides, status, confirmText, destructiveLocked],
  );

  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"]
    .filter(Boolean)
    .join(" ");

  const stageEl = (
    <div
      ref={setStage}
      className={`relative isolate overflow-hidden bg-[radial-gradient(circle_at_1px_1px,#e3e3df_1px,transparent_0)] [background-size:16px_16px] ${hosted ? "" : "rounded-lg border border-line"} ${stateClass ?? ""}`}
      style={{ height: c.size === "full" ? 640 : c.longContent ? 600 : 540 }}
    >
      <FakeApp />
      {!stageOpen && (
        <div className="absolute inset-0 z-10 grid place-items-center">
          <div className="flex flex-col items-center gap-3 rounded-lg border border-line bg-surface px-6 py-5 text-center shadow-sm">
            <div className="text-sm font-medium">Modal closed</div>
            <div className="max-w-60 text-xs text-muted">Closed with the close button, Escape, backdrop or a footer action.</div>
            <button
              type="button"
              onClick={() => setStageOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-sm font-medium text-white hover:bg-ink-2"
            >
              <RotateCcw size={13} /> Reopen
            </button>
          </div>
        </div>
      )}
      {stage && render(stageOpen, setStageOpen, stage)}
    </div>
  );
  const info = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs text-subtle" aria-live="polite">
        {log ? (
          <span>
            Last action → <span className="font-medium text-ink">{log}</span>
          </span>
        ) : (
          "The inline preview doesn’t trap focus. Open the live modal to test focus trapping, Escape and backdrop behaviour full-screen."
        )}
      </div>
      <button
        type="button"
        onClick={() => setLiveOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium shadow-xs hover:bg-surface-2"
      >
        <Maximize2 size={13} /> Open live modal
      </button>
    </div>
  );

  if (hosted) {
    return (
      <>
        {stageEl}
        {infoSlot && createPortal(info, infoSlot)}
        {render(liveOpen, setLiveOpen)}
      </>
    );
  }
  return (
    <div className="flex w-full flex-col gap-3">
      {stageEl}
      {info}
      {render(liveOpen, setLiveOpen)}
    </div>
  );
}

/** A quiet app frame behind the modal so backdrop opacity and blur are visible. */
function FakeApp() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 flex select-none">
      <div className="hidden w-44 flex-col gap-2 border-r border-line bg-surface/80 p-4 sm:flex">
        <div className="mb-2 h-3 w-20 rounded bg-surface-3" />
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-2.5 rounded bg-surface-2" style={{ width: `${55 + ((i * 17) % 40)}%` }} />
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <div className="h-4 w-40 rounded bg-surface-3" />
          <div className="h-7 w-24 rounded-md bg-ink/85" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {["Revenue", "Accounts", "Churn"].map((k, i) => (
            <div key={k} className="rounded-lg border border-line bg-surface p-3">
              <div className="text-[11px] text-subtle">{k}</div>
              <div className="mt-1 text-lg font-semibold tracking-tight text-ink-2">{["$84.2k", "1,284", "2.1%"][i]}</div>
            </div>
          ))}
        </div>
        <div className="flex-1 rounded-lg border border-line bg-surface p-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-line/70 py-2.5 last:border-0">
              <div className="h-2.5 w-1/4 rounded bg-surface-3" />
              <div className="h-2.5 w-1/6 rounded bg-surface-2" />
              <div className="ml-auto h-2.5 w-12 rounded bg-surface-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Code gen                                  */
/* -------------------------------------------------------------------------- */

function usageProps(c: ModalConfig): Record<string, PropValue> {
  const ex = EXAMPLES[c.variant];
  const tok = objectLiteral(modalTokenOverrides(c) as Record<string, unknown>);
  const status = taskState(c);
  const primaryParts = [
    `label: ${JSON.stringify(ex.primary)}`,
    c.primaryVariant !== "auto" ? `variant: ${JSON.stringify(c.primaryVariant)}` : null,
    c.variant === "form" ? `type: "submit"` : null,
    c.variant === "form" ? `form: "invite-form"` : null,
    has(c.state, "disabled")
      ? "disabled: true"
      : c.variant === "destructive"
        ? `disabled: confirmText !== "DELETE"`
        : null,
    c.variant === "form" ? null : `onClick: () => setOpen(false)`,
  ].filter(Boolean);
  const secondaryParts =
    c.showSecondary && ex.secondary
      ? [`label: ${JSON.stringify(ex.secondary)}`, c.secondaryVariant !== "secondary" ? `variant: ${JSON.stringify(c.secondaryVariant)}` : null].filter(Boolean)
      : null;
  return {
    open: raw("open"),
    onOpenChange: raw("setOpen"),
    variant: c.variant !== "default" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    status,
    tokens: tok ? raw(tok) : undefined,
    title: ex.title,
    eyebrow: c.showEyebrow && ex.eyebrow ? ex.eyebrow : undefined,
    description: c.showDescription ? ex.description : undefined,
    media: c.showMedia && ex.media ? raw("successArt") : undefined,
    footerExtra: c.showHint && ex.hint ? raw(hintJsx(ex.hint)) : undefined,
    showIcon: c.showIcon ? undefined : false,
    align: c.align !== "left" ? c.align : undefined,
    footerAlign: c.footerAlign !== "end" ? c.footerAlign : undefined,
    showCloseButton: c.showCloseButton ? undefined : false,
    closeOnBackdrop: c.closeOnBackdrop ? undefined : false,
    closeOnEscape: c.closeOnEscape ? undefined : false,
    loadingLabel: status === "loading" ? ex.loadingLabel : undefined,
    errorMessage: status === "error" ? ex.errorMessage : undefined,
    successMessage: status === "success" ? ex.successMessage : undefined,
    primaryAction: raw(`{ ${primaryParts.join(", ")} }`),
    secondaryAction: secondaryParts ? raw(`{ ${secondaryParts.join(", ")} }`) : undefined,
  };
}

/** `Press <kbd>↵</kbd> to send` → `<span>Press <kbd>↵</kbd> to send</span>` (already valid JSX). */
function hintJsx(hint: string): string {
  return `<span>${hint}</span>`;
}

function usageFile(c: ModalConfig, importPath: string): string {
  const ex = EXAMPLES[c.variant];
  const needsField = c.variant === "form" || c.variant === "destructive";
  const body = [ex.bodySource, c.longContent ? `<p>Long content scrolls inside the body while the header and footer stay fixed.</p>` : null]
    .filter(Boolean)
    .join("\n        ");
  const cssStates = [has(c.state, "hover") && "Hover", has(c.state, "focus") && "Focus"].filter(Boolean);
  const stateNote = cssStates.length
    ? `\n// ${cssStates.join(" and ")} styling is handled by CSS (:hover / :focus-visible); no prop is needed.\n`
    : "";
  return `"use client";

import { useState } from "react";
import { Modal${needsField ? ", ModalField" : ""} } from "${importPath}/modal";
${stateNote}
${c.showMedia && ex.media ? `\nconst successArt = (\n  ${ex.media}\n);\n` : ""}
export function ${ex.component}() {
  const [open, setOpen] = useState(false);${c.variant === "destructive" ? `\n  const [confirmText, setConfirmText] = useState("");` : ""}

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Modal
${jsxProps(usageProps(c), "        ")}
      >${body ? `\n        ${body}\n      ` : ""}</Modal>
    </>
  );
}
`;
}

function themeCss(c: ModalConfig) {
  const t = tokensOf(c);
  const vars = modalTokensToStyle(t, c.size) as Record<string, string | number>;
  const backdrop = {
    "--fdm-backdrop": `color-mix(in srgb, ${t.backdropColor} ${Math.round(t.backdropOpacity * 100)}%, transparent)`,
    "--fdm-backdrop-blur": `${t.backdropBlur}px`,
  };
  return `/* Fluidesigns Modal theme generated from the playground. Load after modal.css. */\n${cssBlock(".fdm", vars)}\n\n${cssBlock(".fdm-native,\n.fdm-layer,\n.fdm-backdrop", backdrop)}\n`;
}

function htmlFile(c: ModalConfig): string {
  const ex = EXAMPLES[c.variant];
  const tone: Record<ModalVariant, string> = { default: "neutral", form: "neutral", confirmation: "accent", information: "accent", alert: "warning", destructive: "danger", success: "success" };
  const iconPath: Partial<Record<ModalVariant, string>> = {
    confirmation: `<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>`,
    information: `<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>`,
    alert: `<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
    destructive: `<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>`,
    success: `<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,
  };
  const icon =
    c.showIcon && iconPath[c.variant]
      ? `        <span class="fdm-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPath[c.variant]}</svg></span>\n`
      : "";
  const primaryVariant = c.primaryVariant === "auto" ? (c.variant === "destructive" ? "destructive" : "primary") : c.primaryVariant;
  const status = has(c.state, "error") ? `        <div class="fdm-banner" data-tone="danger" role="alert">${escapeHtml(ex.errorMessage)}</div>\n` : has(c.state, "success") ? `        <div class="fdm-banner" data-tone="success" role="status">${escapeHtml(ex.successMessage)}</div>\n` : "";
  const body = (ex.bodyHtml || status)
    ? `      <div class="fdm-body">\n${status}${ex.bodyHtml ? `        ${ex.bodyHtml}\n` : ""}      </div>\n`
    : "";
  const t = tokensOf(c);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(ex.title)}</title>
  <link rel="stylesheet" href="modal.css" />
  <link rel="stylesheet" href="fluidesigns-theme.css" />
</head>
<body style="font-family: system-ui, sans-serif; margin: 40px">
  <button type="button" id="open-modal">Open modal</button>

  <!-- Native <dialog>: focus trapping, Escape to close and inert background come from the browser. -->
  <dialog class="fdm-native" id="modal" aria-labelledby="modal-title"${c.showDescription ? ` aria-describedby="modal-desc"` : ""}>
    <div class="fdm" data-size="${c.size}" data-variant="${c.variant}" data-align="${c.align}" data-tone="${tone[c.variant]}"${t.headerDivider ? " data-header-divider" : ""}${t.footerDivider ? " data-footer-divider" : ""}${c.showMedia && ex.media ? " data-media" : ""}>
${c.showMedia && ex.media ? `      <div class="fdm-media" aria-hidden="true">${ex.media}</div>\n` : ""}      <div class="fdm-header">
${c.showMedia && ex.media ? "" : icon}        <div class="fdm-heading">
${c.showEyebrow && ex.eyebrow ? `          <div class="fdm-eyebrow">${escapeHtml(ex.eyebrow)}</div>\n` : ""}          <h2 class="fdm-title" id="modal-title">${escapeHtml(ex.title)}</h2>
${c.showDescription ? `          <p class="fdm-description" id="modal-desc">${escapeHtml(ex.description)}</p>\n` : ""}        </div>
      </div>
${body}      <div class="fdm-footer" data-align="${c.footerAlign}">
${c.showHint && ex.hint ? `        <div class="fdm-footer-extra">${ex.hint}</div>\n` : ""}        <div class="fdm-actions">
${c.showSecondary && ex.secondary ? `          <button type="button" class="fdm-btn" data-variant="${c.secondaryVariant}" data-close>${escapeHtml(ex.secondary)}</button>\n` : ""}          <button type="${c.variant === "form" ? "submit" : "button"}"${c.variant === "form" ? ` form="invite-form"` : ""} class="fdm-btn" data-variant="${primaryVariant}"${has(c.state, "disabled") ? " disabled" : ""}${has(c.state, "loading") ? ` data-loading aria-busy="true" disabled` : ""}>${escapeHtml(has(c.state, "loading") ? ex.loadingLabel : ex.primary)}</button>
        </div>
      </div>
${c.showCloseButton ? `      <button type="button" class="fdm-close" aria-label="Close" data-close>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>\n` : ""}    </div>
  </dialog>

  <script>
    var dialog = document.getElementById("modal");
    var CLOSE_ON_BACKDROP = ${c.closeOnBackdrop};
    var CLOSE_ON_ESCAPE = ${c.closeOnEscape};
    document.getElementById("open-modal").addEventListener("click", function () { dialog.showModal(); });
    dialog.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { dialog.close(); }); });
    dialog.addEventListener("click", function (e) {
      // Clicks on the <dialog> itself (outside the panel) are backdrop clicks.
      if (CLOSE_ON_BACKDROP && e.target === dialog) dialog.close();
    });
    dialog.addEventListener("cancel", function (e) { if (!CLOSE_ON_ESCAPE) e.preventDefault(); });
  </script>
</body>
</html>
`;
}

function tailwindFile(c: ModalConfig): string {
  const ex = EXAMPLES[c.variant];
  const t = tokensOf(c);
  const width = t.width ?? MODAL_SIZE_WIDTHS[c.size];
  const shadow: Record<ModalShadow, string> = { none: "shadow-none", sm: "shadow-sm", md: "shadow-md", lg: "shadow-lg", xl: "shadow-2xl" };
  const primaryVariant = c.primaryVariant === "auto" ? (c.variant === "destructive" ? "destructive" : "primary") : c.primaryVariant;
  const btn: Record<ModalButtonVariant, string> = {
    primary: `bg-[${t.primaryColor}] text-white hover:opacity-90`,
    destructive: "bg-[#c4302b] text-white hover:bg-[#a92823]",
    secondary: `border border-[#dcdcd7] bg-white text-[${t.textColor}] hover:bg-[#f7f7f5]`,
    ghost: `text-[${t.mutedColor}] hover:bg-[#f0f0ed]`,
  };
  const justify: Record<ModalFooterAlign, string> = { start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between", stretch: "[&>button]:flex-1" };
  const center = c.align === "center" ? " text-center" : "";
  return `// Static Tailwind CSS markup for the current configuration (panel + backdrop).
// Open/close, Escape, focus trapping and backdrop clicks come from the React component.
export function ${ex.component}Static() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-6">
      <div
        aria-hidden
        className="absolute inset-0 bg-[${t.backdropColor}]/[${t.backdropOpacity}]${t.backdropBlur ? ` backdrop-blur-[${t.backdropBlur}px]` : ""}"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="relative flex ${width ? `w-full max-w-[${width}px]` : "h-full w-full"}${t.maxHeight ? ` max-h-[${t.maxHeight}px]` : ""} flex-col overflow-hidden rounded-[${t.radius}px] border-[${t.borderWidth}px] border-[${t.borderColor}] bg-[${t.background}] text-[${t.bodySize}px] text-[${t.textColor}] ${shadow[t.shadow]}"
      >
${c.showMedia && ex.media ? `        <div aria-hidden className="border-b border-[${t.borderColor}] bg-[#f1f8f3] leading-none [&>svg]:block [&>svg]:h-auto [&>svg]:w-full">\n          ${ex.media}\n        </div>\n` : ""}        <div className="px-[${t.headerPadding}px] pt-[${t.headerPadding}px]${center}">
${c.showEyebrow && ex.eyebrow ? `          <div className="mb-[6px] text-[11px] font-semibold uppercase leading-tight tracking-[0.06em] text-[${t.mutedColor}]">${ex.eyebrow}</div>\n` : ""}          <h2 id="modal-title" className="text-[${t.titleSize}px] font-[${t.titleWeight}] leading-snug tracking-[-0.011em]">
            ${ex.title}
          </h2>
${c.showDescription ? `          <p className="mt-1 text-[${t.mutedColor}]">${ex.description}</p>\n` : ""}        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-[${t.contentPadding}px] pb-[${t.contentPadding}px] pt-[${Math.round(t.contentPadding * 0.75)}px]" />
        <div className="flex items-center gap-2 px-[${t.contentPadding}px] py-[${t.footerPadding}px] ${justify[c.footerAlign]}${t.footerDivider ? ` border-t border-[${t.borderColor}] bg-[${t.footerBackground}]` : ""}">
${c.showHint && ex.hint ? `          <span className="mr-auto text-[13px] text-[${t.mutedColor}] [&>kbd]:mx-[2px] [&>kbd]:inline-grid [&>kbd]:h-[20px] [&>kbd]:min-w-[20px] [&>kbd]:place-items-center [&>kbd]:rounded-[5px] [&>kbd]:border [&>kbd]:border-b-2 [&>kbd]:border-[${t.borderColor}] [&>kbd]:bg-white [&>kbd]:px-[5px] [&>kbd]:font-[inherit] [&>kbd]:text-[11px] [&>kbd]:font-medium [&>kbd]:text-[${t.textColor}]">${ex.hint}</span>\n` : ""}${c.showSecondary && ex.secondary ? `          <button type="button" className="h-[34px] rounded-[${t.buttonRadius}px] px-[14px] text-[13px] font-medium ${btn[c.secondaryVariant]}">${ex.secondary}</button>\n` : ""}          <button type="button" className="h-[34px] rounded-[${t.buttonRadius}px] px-[14px] text-[13px] font-medium ${btn[primaryVariant]}${has(c.state, "disabled") ? " disabled:opacity-50" : ""}"${has(c.state, "disabled") ? " disabled" : ""}>${ex.primary}</button>
        </div>
      </div>
    </div>
  );
}
`;
}

function typedConfigFile(c: ModalConfig): string {
  const tok = objectLiteral(modalTokenOverrides(c) as Record<string, unknown>, "    ");
  return `import type { ModalProps, ModalTokens } from "@/components/fluidesigns/modal/types";

/** Modal configuration generated from the Fluidesigns playground. */
export const modalTokens: Partial<ModalTokens> = ${tok ?? "{}"};

export const modalConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  align: ${JSON.stringify(c.align)},
  footerAlign: ${JSON.stringify(c.footerAlign)},
  showIcon: ${c.showIcon},
  showCloseButton: ${c.showCloseButton},
  closeOnBackdrop: ${c.closeOnBackdrop},
  closeOnEscape: ${c.closeOnEscape},
  tokens: modalTokens,
} satisfies Partial<ModalProps>;

// Usage:
// <Modal {...modalConfig} open={open} onOpenChange={setOpen} title="…" primaryAction={{ label: "Save" }} />
`;
}

function getCode(c: ModalConfig): CodeTab[] {
  const src = (f: string) => SOURCES[`modal/${f}`] ?? "";
  const ex = EXAMPLES[c.variant];
  const fileBase = ex.component.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  const theme = themeCss(c);
  return [
    {
      id: "react",
      label: "React",
      note: "Works in React 18/19 projects whose bundler supports CSS imports (Vite, Next.js, Remix). Built on Radix Dialog for focus trapping and screen-reader semantics.",
      files: [
        { filename: `${fileBase}.tsx`, language: "tsx", code: usageFile(c, "./modal") },
        { filename: "modal/modal.tsx", language: "tsx", code: src("modal.tsx") },
        { filename: "modal/types.ts", language: "ts", code: src("types.ts") },
        { filename: "modal/modal.css", language: "css", code: src("modal.css") },
      ],
    },
    {
      id: "next",
      label: "Next.js",
      note: "Tested in this Next.js 16 App Router project. The modal and its trigger are a Client Component; render it from any Server Component page.",
      files: [
        {
          filename: "app/settings/page.tsx",
          language: "tsx",
          code: `import { ${ex.component} } from "@/components/${fileBase}";

export default function SettingsPage() {
  return (
    <main style={{ padding: 32 }}>
      <${ex.component} />
    </main>
  );
}
`,
        },
        { filename: `components/${fileBase}.tsx`, language: "tsx", code: usageFile(c, "@/components/fluidesigns/modal") },
        {
          filename: "terminal",
          language: "bash",
          code: `npm install radix-ui lucide-react

# then copy the library files into your project:
# components/fluidesigns/modal/modal.tsx
# components/fluidesigns/modal/types.ts
# components/fluidesigns/modal/modal.css
`,
        },
      ],
    },
    {
      id: "html",
      label: "HTML",
      note: "Uses the native <dialog> element, which provides focus trapping, Escape handling and an inert background without a framework.",
      files: [
        { filename: `${fileBase}.html`, language: "html", code: htmlFile(c) },
        { filename: "fluidesigns-theme.css", language: "css", code: theme },
      ],
    },
    {
      id: "css",
      label: "CSS",
      note: "The theme file holds every value you set in the playground. modal.css is the shared component stylesheet.",
      files: [
        { filename: "fluidesigns-theme.css", language: "css", code: theme },
        { filename: "modal.css", language: "css", code: src("modal.css") },
      ],
    },
    {
      id: "tailwind",
      label: "Tailwind",
      note: "Static markup expressed with Tailwind v4 utility classes for this configuration. A visual starting point, not the interactive component.",
      files: [{ filename: `${fileBase}-static.tsx`, language: "tsx", code: tailwindFile(c) }],
    },
    {
      id: "typescript",
      label: "TypeScript",
      note: "Prop and token types, plus a typed config object you can reuse across modals.",
      files: [
        { filename: "modal-config.ts", language: "ts", code: typedConfigFile(c) },
        { filename: "modal/types.ts", language: "ts", code: src("types.ts") },
      ],
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*                                 Definition                                 */
/* -------------------------------------------------------------------------- */

const SURFACE_SWATCHES = ["#ffffff", "#fafaf9", "#f7f7f5", "#f2f2ef"];
const LINE_SWATCHES = ["#e5e5e1", "#d3d3ce", "#c9d2f6", "transparent"];
const INK_SWATCHES = ["#111318", "#2a2d35", "#2a4bd7", "#157f3d"];
const BACKDROP_SWATCHES = ["#111318", "#0b1a4a", "#ffffff"];

export const modalDefinition: ComponentDefinition<ModalConfig> = {
  slug: "modals",
  name: "Modal / Dialog",
  description:
    "Interrupts the current task to confirm a decision, collect input or communicate something important. Built on Radix Dialog with focus trapping, Escape handling and configurable backdrop behaviour.",
  defaults: MODAL_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      hint: "One at a time: each variant sets the modal's purpose, icon and primary action.",
      options: [
        { value: "default", label: "Default", description: "General purpose" },
        { value: "confirmation", label: "Confirmation", description: "Confirm a consequential action" },
        { value: "alert", label: "Alert", description: "Warn about something time-sensitive" },
        { value: "form", label: "Form", description: "Collect input" },
        { value: "destructive", label: "Destructive", description: "Irreversible action, typed confirmation" },
        { value: "information", label: "Information", description: "Announcements, release notes" },
        { value: "success", label: "Success", description: "Confirm a completed task" },
      ],
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      hint: "One width at a time.",
      options: [
        { value: "sm", label: "Small", description: "400px" },
        { value: "md", label: "Medium", description: "520px" },
        { value: "lg", label: "Large", description: "680px" },
        { value: "xl", label: "Extra large", description: "880px" },
        { value: "full", label: "Full screen", description: "Fills the viewport" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "interaction", label: "Primary button", mode: "multi", hint: "Combine freely" },
        { id: "task", label: "Task", mode: "single", hint: "One outcome at a time" },
      ],
      options: [
        { value: "hover", label: "Hover", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "disabled", label: "Disabled", group: "interaction" },
        { value: "loading", label: "Loading", group: "task" },
        { value: "error", label: "Error", group: "task" },
        { value: "success", label: "Success", group: "task" },
      ],
    },
  },
  onChange: (key, value) => {
    if (key === "size") return { width: 0 } as Partial<ModalConfig>;
    if (key === "variant" && value === "form") return { showIcon: true } as Partial<ModalConfig>;
    return {};
  },
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State", hint: "Multi-select: button states combine with a task state" },
      ],
    },
    {
      title: "Layout",
      controls: [
        { type: "slider", key: "width", label: "Custom width", min: 0, max: 1000, step: 10, unit: "px", hint: "0 = width from size" },
        { type: "slider", key: "maxHeight", label: "Max height", min: 0, max: 800, step: 10, unit: "px", hint: "0 = fit content" },
        { type: "segmented", key: "align", label: "Header alignment", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }] },
        {
          type: "segmented",
          key: "footerAlign",
          label: "Footer alignment",
          options: [
            { value: "start", label: "Start" },
            { value: "center", label: "Center" },
            { value: "end", label: "End" },
            { value: "between", label: "Split" },
            { value: "stretch", label: "Fill" },
          ],
        },
        { type: "slider", key: "headerPadding", label: "Header spacing", min: 12, max: 40, unit: "px" },
        { type: "slider", key: "contentPadding", label: "Content padding", min: 12, max: 40, unit: "px" },
        { type: "slider", key: "footerPadding", label: "Footer padding", min: 8, max: 28, unit: "px" },
        { type: "toggle", key: "headerDivider", label: "Header divider" },
        { type: "toggle", key: "footerDivider", label: "Footer divider & tint" },
        { type: "toggle", key: "longContent", label: "Long, scrollable content" },
      ],
    },
    {
      title: "Surface",
      controls: [
        { type: "slider", key: "radius", label: "Border radius", min: 0, max: 24, unit: "px" },
        {
          type: "segmented",
          key: "buttonRadius",
          label: "Button shape",
          options: [{ value: "4", label: "Square" }, { value: "7", label: "Rounded" }, { value: "999", label: "Pill" }],
        },
        { type: "color", key: "background", label: "Background", swatches: SURFACE_SWATCHES },
        { type: "color", key: "footerBackground", label: "Footer background", swatches: SURFACE_SWATCHES, when: (c) => c.footerDivider },
        { type: "slider", key: "borderWidth", label: "Border width", min: 0, max: 2, unit: "px" },
        { type: "color", key: "borderColor", label: "Border colour", swatches: LINE_SWATCHES, when: (c) => c.borderWidth > 0 },
        {
          type: "segmented",
          key: "shadow",
          label: "Shadow",
          options: [
            { value: "none", label: "None" },
            { value: "sm", label: "S" },
            { value: "md", label: "M" },
            { value: "lg", label: "L" },
            { value: "xl", label: "XL" },
          ],
        },
      ],
    },
    {
      title: "Backdrop",
      controls: [
        { type: "color", key: "backdropColor", label: "Backdrop colour", swatches: BACKDROP_SWATCHES },
        { type: "slider", key: "backdropOpacity", label: "Backdrop opacity", min: 0, max: 0.9, step: 0.05 },
        { type: "slider", key: "backdropBlur", label: "Backdrop blur", min: 0, max: 16, unit: "px" },
        { type: "toggle", key: "closeOnBackdrop", label: "Close on backdrop click" },
        { type: "toggle", key: "closeOnEscape", label: "Close on Escape" },
      ],
    },
    {
      title: "Content",
      controls: [
        { type: "toggle", key: "showIcon", label: "Icon", when: (c) => !["default", "form"].includes(c.variant) },
        { type: "toggle", key: "showEyebrow", label: "Eyebrow label", hint: "Small context label above the title", when: (c) => Boolean(EXAMPLES[c.variant].eyebrow) },
        { type: "toggle", key: "showDescription", label: "Description" },
        { type: "toggle", key: "showMedia", label: "Header art", when: (c) => Boolean(EXAMPLES[c.variant].media) },
        { type: "toggle", key: "showHint", label: "Keyboard hint", hint: "Shown on the left of the footer", when: (c) => Boolean(EXAMPLES[c.variant].hint) },
        { type: "toggle", key: "showCloseButton", label: "Close button" },
        { type: "toggle", key: "showSecondary", label: "Secondary action" },
        {
          type: "select",
          key: "primaryVariant",
          label: "Primary button",
          options: [
            { value: "auto", label: "Auto (from variant)" },
            { value: "primary", label: "Primary" },
            { value: "destructive", label: "Destructive" },
            { value: "secondary", label: "Secondary" },
          ],
        },
        {
          type: "segmented",
          key: "secondaryVariant",
          label: "Secondary button",
          options: [
            { value: "secondary", label: "Outline" },
            { value: "ghost", label: "Ghost" },
          ],
          when: (c) => c.showSecondary,
        },
        { type: "color", key: "primaryColor", label: "Primary colour", swatches: INK_SWATCHES },
        { type: "color", key: "accentColor", label: "Accent (focus, icons)", swatches: ["#2a4bd7", "#111318", "#157f3d", "#7c3aed"] },
      ],
    },
    {
      title: "Typography",
      controls: [
        {
          type: "select",
          key: "fontFamily",
          label: "Font family",
          options: [
            { label: "Inherit (Geist)", value: "inherit" },
            { label: "System UI", value: "ui-sans-serif, system-ui, sans-serif" },
            { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
          ],
        },
        { type: "slider", key: "titleSize", label: "Title size", min: 14, max: 24, unit: "px" },
        { type: "segmented", key: "titleWeight", label: "Title weight", options: [{ value: "500", label: "500" }, { value: "600", label: "600" }, { value: "700", label: "700" }] },
        { type: "slider", key: "bodySize", label: "Body size", min: 12, max: 16, step: 0.5, unit: "px" },
        { type: "color", key: "textColor", label: "Text colour", swatches: ["#111318", "#2a2d35"] },
        { type: "color", key: "mutedColor", label: "Secondary text", swatches: ["#5b606b", "#8a8f99"] },
      ],
    },
  ],
  Preview: ModalPreview,
  previewLayout: "flush",
  getCode,
  install: {
    dependencies: ["radix-ui", "lucide-react"],
    files: ["modal/modal.tsx", "modal/types.ts", "modal/modal.css"],
    notes: [
      "React 18 or 19. No Tailwind required: styles live in modal.css and are driven by CSS custom properties.",
      "Pass `container` only for inline previews; in apps the modal portals to document.body and traps focus.",
    ],
  },
  props: [
    { name: "open / onOpenChange", type: "boolean / (open: boolean) => void", description: "Controlled open state. Called on close button, Escape, backdrop click and secondary action." },
    { name: "variant", type: `"default" | "confirmation" | "alert" | "form" | "destructive" | "information" | "success"`, default: `"default"`, description: "Sets the icon, tone and default primary button style." },
    { name: "size", type: `"sm" | "md" | "lg" | "xl" | "full"`, default: `"md"`, description: "Width preset: 400, 520, 680, 880px or full screen." },
    { name: "status", type: `"idle" | "loading" | "error" | "success"`, default: `"idle"`, description: "State of the primary task. Loading disables the primary button and shows a spinner; error and success show an inline banner." },
    { name: "tokens", type: "Partial<ModalTokens>", description: "Override width, max height, radius, colours, border, shadow, backdrop, spacing and type." },
    { name: "title / description", type: "string", description: "Wired to aria-labelledby and aria-describedby." },
    { name: "icon / showIcon", type: "ReactNode | null / boolean", default: "variant icon / true", description: "Replace or hide the variant icon." },
    { name: "align", type: `"left" | "center"`, default: `"left"`, description: "Header alignment. Centered stacks the icon above the title." },
    { name: "footerAlign", type: `"start" | "center" | "end" | "between" | "stretch"`, default: `"end"`, description: "Position of footer actions." },
    { name: "primaryAction / secondaryAction", type: "ModalAction", description: "label, onClick, variant, disabled, type, form, closes. Secondary closes the modal by default." },
    { name: "footerExtra", type: "ReactNode", description: "Content on the opposite side of the footer, e.g. a ‘Don’t show again’ checkbox or a keyboard hint (`<kbd>` is styled)." },
    { name: "eyebrow", type: "ReactNode", description: "Small uppercase label above the title for context, e.g. the workspace or step." },
    { name: "media", type: "ReactNode", description: "Full-bleed artwork above the header. Replaces the variant icon." },
    { name: "showCloseButton", type: "boolean", default: "true", description: "Top-right close button." },
    { name: "closeOnBackdrop / closeOnEscape", type: "boolean", default: "true / true", description: "Disable for flows where accidental dismissal loses work." },
    { name: "loadingLabel, errorMessage, successMessage", type: "string", description: "Copy for the loading, error and success states." },
    { name: "container", type: "HTMLElement | null", description: "Render inside an element without trapping focus (inline previews and docs)." },
  ],
  guidelines: {
    use: [
      "Use a modal when the user must decide or provide input before continuing.",
      "Write the title as the question or outcome (“Delete project?”), and the primary button as the verb (“Delete project”), never “OK”.",
      "Use Destructive for irreversible actions and require typed confirmation when the impact is large.",
      "Choose the smallest size that fits: Small for confirmations, Medium for short forms, Large/XL for multi-section content.",
      "Keep header and footer fixed; let long content scroll inside the body.",
    ],
    avoid: [
      "Don’t open a modal on page load or stack modals on top of each other.",
      "Don’t disable both Escape and the close button; always leave a way out.",
      "Don’t use a modal for non-blocking feedback; use a toast instead.",
      "Don’t put more than two actions in the footer.",
    ],
    accessibility: [
      "Focus moves into the modal on open, is trapped while open and returns to the trigger on close (Radix Dialog).",
      "role=dialog with aria-modal, labelled by the title and described by the description.",
      "Escape closes unless closeOnEscape is false.",
      "Loading sets aria-busy on the primary button; error messages use role=alert.",
      "Icons are decorative (aria-hidden); meaning is carried by the text.",
    ],
  },
  demo: {
    // One story: invite a teammate, from filling the form to closing the dialog.
    config: { variant: "form" },
    steps: [
      { action: "wait", label: "Invite a teammate", hold: 1200 },
      { action: "type", target: "#invite-email", text: "sam@northwind.io", label: "Enter their email", hold: 900 },
      { action: "click", target: ".fdm-actions .fdm-btn:last-child", label: "Send the invite", hold: 300 },
      { action: "config", patch: { state: "loading" }, label: "Sending…", hold: 1600 },
      { action: "config", patch: { state: "success" }, label: "Invite sent", hold: 2000 },
      { action: "click", target: ".fdm-close", label: "Close the dialog", hold: 1600 },
    ],
  },
  clips: [
    {
      id: "modal-confirm",
      title: "Confirm and publish",
      description: "The primary action shows progress, then success.",
      trigger: "auto",
      config: { variant: "confirmation", size: "sm" },
      steps: [
        { action: "wait", label: "Ready to publish", hold: 900 },
        { action: "click", target: ".fdm-actions .fdm-btn:last-child", label: "Publish", hold: 200 },
        { action: "config", patch: { state: "loading" }, label: "Publishing…", hold: 1400 },
        { action: "config", patch: { state: "success" }, label: "Published", hold: 1800 },
      ],
    },
    {
      id: "modal-type-to-delete",
      title: "Type to confirm a delete",
      description: "The destructive button unlocks only after typing DELETE.",
      trigger: "hover",
      config: { variant: "destructive", size: "sm" },
      steps: [
        { action: "move", target: ".fdm-actions .fdm-btn:last-child", label: "Delete is locked", hold: 900 },
        { action: "type", target: "#confirm-delete", text: "DELETE", label: "Type DELETE", hold: 700 },
        { action: "click", target: ".fdm-actions .fdm-btn:last-child", label: "Now it unlocks", hold: 200 },
        { action: "config", patch: { state: "loading" }, label: "Deleting…", hold: 1300 },
        { action: "config", patch: { state: "success" }, label: "Project deleted", hold: 1800 },
      ],
    },
    {
      id: "modal-fix-error",
      title: "Recover from an error",
      description: "Errors show inline; fixing the input and retrying succeeds.",
      trigger: "hover",
      config: { variant: "form", size: "sm" },
      steps: [
        { action: "click", target: ".fdm-actions .fdm-btn:last-child", label: "Send the invite", hold: 200 },
        { action: "config", patch: { state: "error" }, label: "Already a member", hold: 1600 },
        { action: "type", target: "#invite-email", text: "sam@northwind.io", label: "Try another email", hold: 500 },
        { action: "config", patch: { state: "" }, label: "Error clears", hold: 400 },
        { action: "click", target: ".fdm-actions .fdm-btn:last-child", label: "Send again", hold: 200 },
        { action: "config", patch: { state: "loading" }, label: "Sending…", hold: 1200 },
        { action: "config", patch: { state: "success" }, label: "Invite sent", hold: 1800 },
      ],
    },
    {
      id: "modal-dismiss",
      title: "Cancel and reopen",
      description: "Cancel closes the dialog without doing anything.",
      trigger: "auto",
      config: { variant: "confirmation", size: "sm" },
      steps: [
        { action: "wait", label: "Dialog open", hold: 900 },
        { action: "click", target: ".fdm-actions .fdm-btn:first-child", label: "Cancel", hold: 1400 },
        { action: "click", target: byText("button", "Reopen"), label: "Reopen it", hold: 1400 },
      ],
    },
  ],
};
