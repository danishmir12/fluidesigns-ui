"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Plus } from "lucide-react";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, jsxProps, objectLiteral, raw, escapeHtml, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { BUTTON_BASE_TOKENS, BUTTON_SIZES, BUTTON_VARIANTS, Button, buttonTokensToStyle, resolveButtonTokens } from "./button";
import type { ButtonSize, ButtonTokens, ButtonVariant } from "./types";

export type ButtonConfig = {
  variant: ButtonVariant;
  size: ButtonSize;
  /** "hover", "focus", "disabled", "loading" (comma-separated). */
  state: string;
  label: string;
  icon: "none" | "left" | "right" | "only";
  fullWidth: boolean;
} & { [K in keyof ButtonTokens]: ButtonTokens[K] };

const TOKEN_KEYS = Object.keys(BUTTON_BASE_TOKENS) as (keyof ButtonTokens)[];

export const BUTTON_DEFAULTS: ButtonConfig = {
  variant: "primary",
  size: "md",
  state: "",
  label: "Save changes",
  icon: "none",
  fullWidth: false,
  ...resolveButtonTokens("md"),
};

function tokensOf(c: ButtonConfig): ButtonTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as ButtonTokens;
}
/** Tokens that differ from the size preset. */
export function buttonOverrides(c: ButtonConfig): Partial<ButtonTokens> {
  return diff(tokensOf(c), resolveButtonTokens(c.size), TOKEN_KEYS);
}

function ButtonPreview({ config: c, infoSlot }: { config: ButtonConfig; infoSlot?: HTMLElement | null }) {
  const [clicks, setClicks] = useState(0);
  const icon = c.variant === "primary" && c.icon !== "right" ? <Plus /> : <ArrowRight />;
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const info = (
    <p aria-live="polite" className="text-[12.5px] text-subtle">
      {clicks ? `Clicked ${clicks} time${clicks === 1 ? "" : "s"}` : "Click the button to try it."}
    </p>
  );
  return (
    <div className={`grid min-h-[180px] place-items-center ${stateClass}`}>
      <div style={{ width: c.fullWidth ? 320 : undefined }}>
        <Button
          variant={c.variant}
          size={c.size}
          tokens={buttonOverrides(c)}
          loading={has(c.state, "loading")}
          disabled={has(c.state, "disabled")}
          fullWidth={c.fullWidth}
          iconOnly={c.icon === "only"}
          iconLeft={c.icon === "left" || c.icon === "only" ? icon : undefined}
          iconRight={c.icon === "right" ? icon : undefined}
          aria-label={c.icon === "only" ? c.label : undefined}
          onClick={() => setClicks((n) => n + 1)}
        >
          {c.icon === "only" ? undefined : c.label}
        </Button>
      </div>
      {infoSlot ? createPortal(info, infoSlot) : infoSlot === undefined ? null : null}
    </div>
  );
}

/* ---------------------------------- Code ---------------------------------- */

const ICON_NAME = (c: ButtonConfig) => (c.variant === "primary" && c.icon !== "right" ? "Plus" : "ArrowRight");

function usageProps(c: ButtonConfig): Record<string, PropValue> {
  const tok = objectLiteral(buttonOverrides(c) as Record<string, unknown>);
  const iconJsx = raw(`<${ICON_NAME(c)} />`);
  return {
    variant: c.variant !== "primary" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    tokens: tok ? raw(tok) : undefined,
    loading: has(c.state, "loading") || undefined,
    disabled: has(c.state, "disabled") || undefined,
    fullWidth: c.fullWidth || undefined,
    iconOnly: c.icon === "only" || undefined,
    "aria-label": c.icon === "only" ? c.label : undefined,
    iconLeft: c.icon === "left" || c.icon === "only" ? iconJsx : undefined,
    iconRight: c.icon === "right" ? iconJsx : undefined,
    onClick: raw(`() => console.log("clicked")`),
  };
}

const svg = (name: string) =>
  name === "Plus"
    ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`
    : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

function tailwind(c: ButtonConfig) {
  const t = tokensOf(c);
  const v: Record<ButtonVariant, string> = {
    primary: `border-[${t.accent}] bg-[${t.accent}] text-[${t.onAccent}] hover:brightness-90`,
    secondary: `border-[${t.borderColor}] bg-[${t.background}] text-[${t.textColor}] hover:bg-[color-mix(in_srgb,${t.textColor}_4%,${t.background})]`,
    soft: `border-transparent bg-[color-mix(in_srgb,${t.accent}_9%,#fff)] text-[${t.accent}] hover:bg-[color-mix(in_srgb,${t.accent}_15%,#fff)]`,
    ghost: `border-transparent bg-transparent text-[${t.textColor}]/80 hover:bg-[${t.textColor}]/[0.06] hover:text-[${t.textColor}]`,
    destructive: `border-[${t.danger}] bg-[${t.danger}] text-[${t.onAccent}] hover:brightness-90`,
  };
  const size = c.icon === "only" ? `w-[${t.height}px] px-0` : `px-[${t.paddingX}px]`;
  const disabled = has(c.state, "disabled") || has(c.state, "loading");
  return `<button
  type="button"${disabled ? "\n  disabled" : ""}${c.icon === "only" ? `\n  aria-label=${JSON.stringify(c.label)}` : ""}
  className="inline-flex h-[${t.height}px] ${size}${c.fullWidth ? " w-full" : ""} items-center justify-center gap-1.5 rounded-[${t.radius}px] border text-[${t.fontSize}px] font-[${t.fontWeight}] leading-none whitespace-nowrap transition-colors ${v[c.variant]} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[${t.accent}] disabled:cursor-not-allowed disabled:opacity-45"
>
${c.icon === "left" || c.icon === "only" ? `  ${svg(ICON_NAME(c))}\n` : ""}${c.icon === "only" ? "" : `  ${escapeHtml(c.label)}\n`}${c.icon === "right" ? `  ${svg(ICON_NAME(c))}\n` : ""}</button>`;
}

function getCode(c: ButtonConfig) {
  const icon = c.icon !== "none";
  const label = c.icon === "only" ? "" : escapeHtml(c.label);
  const iconHtml = icon ? svg(ICON_NAME(c)) : "";
  const disabled = has(c.state, "disabled") || has(c.state, "loading");
  return buildSimpleCode({
    file: "button-example",
    component: "ButtonExample",
    libFiles: ["button/button.tsx", "button/types.ts", "button/button.css"],
    imports: `${icon ? `import { ${ICON_NAME(c)} } from "lucide-react";\n` : ""}import { Button } from "{lib}/button/button";`,
    jsx: `<Button\n${jsxProps(usageProps(c), "  ")}\n>${c.icon === "only" ? "" : `\n  ${escapeHtml(c.label)}\n`}</Button>`,
    html: `<button type="button" class="fdbtn" data-variant="${c.variant}" data-size="${c.size}"${c.icon === "only" ? ` data-icon-only aria-label="${escapeHtml(c.label)}"` : ""}${c.fullWidth ? " data-full" : ""}${has(c.state, "loading") ? ' data-loading aria-busy="true"' : ""}${disabled ? " disabled" : ""}>
  ${c.icon === "left" || c.icon === "only" ? iconHtml : ""}${label ? `<span class="fdbtn-label">${label}</span>` : ""}${c.icon === "right" ? iconHtml : ""}
</button>`,
    theme: themeSheet("Button", ".fdbtn", buttonTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { ButtonProps, ButtonTokens } from "{lib}/button/types";

/** Button configuration generated from the Fluidesigns playground. */
export const buttonTokens: Partial<ButtonTokens> = ${objectLiteral(buttonOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const buttonConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  fullWidth: ${c.fullWidth},
  tokens: buttonTokens,
} satisfies Partial<ButtonProps>;

// Usage: <Button {...buttonConfig}>Save changes</Button>
`,
    dependencies: ["lucide-react"],
  });
}

/* ------------------------------- Definition ------------------------------- */

export const buttonDefinition: ComponentDefinition<ButtonConfig> = {
  slug: "buttons",
  name: "Button",
  description:
    "The call to action. Five variants share one shape, so a primary, a secondary and a ghost button line up perfectly in a toolbar, a modal footer or a table row.",
  defaults: BUTTON_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(BUTTON_VARIANTS) as ButtonVariant[]).map((v) => ({ value: v, ...BUTTON_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "28px, tables and toolbars" },
        { value: "md", label: "Medium", description: "32px, the default" },
        { value: "lg", label: "Large", description: "40px, forms and hero actions" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "interaction", label: "Interaction", mode: "multi", hint: "Combine freely" },
        { id: "system", label: "System", mode: "single", hint: "One at a time" },
      ],
      options: [
        { value: "hover", label: "Hover", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "disabled", label: "Disabled", group: "system" },
        { value: "loading", label: "Loading", group: "system" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (BUTTON_SIZES[value as ButtonSize] as Partial<ButtonConfig>) : {}),
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State" },
      ],
    },
    {
      title: "Content",
      controls: [
        {
          type: "segmented",
          key: "icon",
          label: "Icon",
          options: [
            { value: "none", label: "None" },
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
            { value: "only", label: "Only" },
          ],
        },
        { type: "toggle", key: "fullWidth", label: "Full width" },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "height", label: "Height", min: 24, max: 48, unit: "px" },
        { type: "slider", key: "paddingX", label: "Horizontal padding", min: 6, max: 24, unit: "px" },
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px", hint: "24 makes a pill" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
        {
          type: "segmented",
          key: "fontWeight",
          label: "Weight",
          options: [
            { value: "400", label: "400" },
            { value: "500", label: "500" },
            { value: "600", label: "600" },
          ],
        },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#2a4bd7", "#111318", "#6941c6", "#157f3d"] },
        { type: "color", key: "onAccent", label: "Text on accent", swatches: ["#ffffff", "#111318"] },
        { type: "color", key: "danger", label: "Danger", swatches: ["#c4302b", "#b42318", "#d92d20"] },
        { type: "color", key: "textColor", label: "Text", swatches: ["#181d27", "#111318", "#414651"] },
        { type: "color", key: "background", label: "Secondary fill", swatches: ["#ffffff", "#fafafa", "#f5f6fb"] },
        { type: "color", key: "borderColor", label: "Secondary border", swatches: ["#e4e4e7", "#d5d7da", "#c9d2f6"] },
      ],
    },
  ],
  Preview: ButtonPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["button/button.tsx", "button/types.ts", "button/button.css"],
    notes: [
      "A native <button>: keyboard, focus and form submission work without extra code.",
      "Loading keeps the label so the button doesn't change width, and blocks repeat clicks.",
      "The Data Table toolbar and the Modal footer use this same button recipe.",
    ],
  },
  props: [
    { name: "variant", type: '"primary" | "secondary" | "soft" | "ghost" | "destructive"', default: '"primary"', description: "Colour recipe." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Height, padding and type size preset." },
    { name: "loading", type: "boolean", default: "false", description: "Shows a spinner, sets aria-busy and disables the button." },
    { name: "iconLeft / iconRight", type: "ReactNode", description: "Icon before or after the label." },
    { name: "iconOnly", type: "boolean", default: "false", description: "Square button. Pass aria-label." },
    { name: "fullWidth", type: "boolean", default: "false", description: "Stretch to the container width." },
    { name: "tokens", type: "Partial<ButtonTokens>", description: "Override any visual value." },
    { name: "...rest", type: "ButtonHTMLAttributes", description: "Every native button attribute (type, onClick, form…)." },
  ],
  guidelines: {
    use: [
      "One primary button per surface; everything else is secondary or ghost.",
      "Start labels with a verb: “Save changes”, “Invite member”.",
      "Use destructive only for the button that actually deletes or ends something.",
    ],
    avoid: [
      "Two primary buttons side by side.",
      "Disabling a button without saying why nearby.",
      "Icon-only buttons for actions people can't recognise from the icon alone.",
    ],
    accessibility: [
      "Icon-only buttons need an aria-label.",
      "Focus ring uses the accent at 2px with a 2px offset; keep enough contrast against the surface.",
      "Loading sets aria-busy so screen readers announce the busy state.",
    ],
  },
};
