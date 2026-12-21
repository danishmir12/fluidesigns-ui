"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { CHECKBOX_BASE_TOKENS, CHECKBOX_SIZES, CHECKBOX_VARIANTS, Checkbox, checkboxTokensToStyle, resolveCheckboxTokens } from "./checkbox";
import type { CheckboxSize, CheckboxTokens, CheckboxVariant } from "./types";

export type CheckboxConfig = {
  variant: CheckboxVariant;
  size: CheckboxSize;
  state: string;
  showLabel: boolean;
  showDescription: boolean;
} & { [K in keyof CheckboxTokens]: CheckboxTokens[K] };

const TOKEN_KEYS = Object.keys(CHECKBOX_BASE_TOKENS) as (keyof CheckboxTokens)[];
const LABEL = "Email me a weekly summary";
const DESCRIPTION = "Every Monday: new signups, churn and open invoices.";
const ERROR = "Pick at least one report to continue.";

export const CHECKBOX_DEFAULTS: CheckboxConfig = {
  variant: "default",
  size: "md",
  state: "checked",
  showLabel: true,
  showDescription: true,
  ...resolveCheckboxTokens("md"),
};

function tokensOf(c: CheckboxConfig): CheckboxTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as CheckboxTokens;
}
export function checkboxOverrides(c: CheckboxConfig) {
  return diff(tokensOf(c), resolveCheckboxTokens(c.size), TOKEN_KEYS);
}

function CheckboxPreview({ config: c, infoSlot }: { config: CheckboxConfig; infoSlot?: HTMLElement | null }) {
  const forced = has(c.state, "checked");
  const [checked, setChecked] = useState(forced);
  const [prev, setPrev] = useState(c.state);
  if (prev !== c.state) {
    setPrev(c.state);
    setChecked(forced);
  }
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const info = (
    <p aria-live="polite" className="text-[12.5px] text-subtle">
      {has(c.state, "indeterminate") ? "Indeterminate: shown when some, not all, children are selected." : checked ? "Checked" : "Not checked"}
    </p>
  );
  return (
    <div className={`grid min-h-[180px] place-items-center ${stateClass}`}>
      <div style={{ width: c.variant === "card" ? 360 : undefined }}>
        <Checkbox
          variant={c.variant}
          size={c.size}
          tokens={checkboxOverrides(c)}
          checked={checked}
          onCheckedChange={setChecked}
          indeterminate={has(c.state, "indeterminate")}
          disabled={has(c.state, "disabled")}
          error={has(c.state, "error") ? ERROR : undefined}
          label={c.showLabel ? LABEL : undefined}
          description={c.showLabel && c.showDescription ? DESCRIPTION : undefined}
          aria-label={c.showLabel ? undefined : LABEL}
        />
      </div>
      {infoSlot && createPortal(info, infoSlot)}
    </div>
  );
}

/* ---------------------------------- Code ---------------------------------- */

function usageProps(c: CheckboxConfig): Record<string, PropValue> {
  const tok = objectLiteral(checkboxOverrides(c) as Record<string, unknown>);
  return {
    variant: c.variant !== "default" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    tokens: tok ? raw(tok) : undefined,
    checked: raw("checked"),
    onCheckedChange: raw("setChecked"),
    indeterminate: has(c.state, "indeterminate") || undefined,
    disabled: has(c.state, "disabled") || undefined,
    error: has(c.state, "error") ? ERROR : undefined,
    label: c.showLabel ? LABEL : undefined,
    description: c.showLabel && c.showDescription ? DESCRIPTION : undefined,
    "aria-label": c.showLabel ? undefined : LABEL,
  };
}

function tailwind(c: CheckboxConfig) {
  const t = tokensOf(c);
  const checked = has(c.state, "checked");
  const card = c.variant === "card";
  const box = checked
    ? `border-[${t.accent}] bg-[${t.accent}]`
    : has(c.state, "error")
      ? `border-[${t.danger}] bg-white`
      : `border-[${t.borderColor}] bg-white`;
  return `<label className="${card ? `flex w-full rounded-[${t.cardRadius}px] border ${checked ? `border-[color-mix(in_srgb,${t.accent}_55%,#fff)] bg-[color-mix(in_srgb,${t.accent}_4%,#fff)]` : "border-[#e9e9eb] bg-white"} px-4 py-3.5` : "inline-flex"} cursor-pointer items-start gap-2.5 text-[${t.fontSize}px] leading-[1.4] text-[${t.labelColor}]${has(c.state, "disabled") ? " cursor-not-allowed opacity-55" : ""}">
  <input
    type="checkbox"${checked ? "\n    defaultChecked" : ""}${has(c.state, "disabled") ? "\n    disabled" : ""}${c.showLabel ? "" : `\n    aria-label=${JSON.stringify(LABEL)}`}
    className="mt-[calc((1.4em-${t.boxSize}px)/2)] grid size-[${t.boxSize}px] flex-none appearance-none place-content-center rounded-[${t.radius}px] border ${box} before:size-[60%] before:scale-0 before:bg-white before:transition-transform before:content-[''] before:[clip-path:polygon(14%_44%,0_65%,50%_100%,100%_16%,80%_0%,43%_62%)] checked:border-[${t.accent}] checked:bg-[${t.accent}] checked:before:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[${t.accent}]"
  />${c.showLabel ? `
  <span className="flex flex-col gap-0.5">
    <span className="font-medium">${LABEL}</span>${c.showDescription ? `
    <span className="text-[0.93em] text-[${t.descriptionColor}]">${DESCRIPTION}</span>` : ""}${has(c.state, "error") ? `
    <span className="text-[0.93em] text-[${t.danger}]">${ERROR}</span>` : ""}
  </span>` : ""}
</label>`;
}

function getCode(c: CheckboxConfig) {
  const checked = has(c.state, "checked");
  const err = has(c.state, "error");
  return buildSimpleCode({
    file: "checkbox-example",
    component: "CheckboxExample",
    libFiles: ["checkbox/checkbox.tsx", "checkbox/types.ts", "checkbox/checkbox.css"],
    imports: `import { useState } from "react";\nimport { Checkbox } from "{lib}/checkbox/checkbox";`,
    hooks: `const [checked, setChecked] = useState(${checked});`,
    jsx: `<Checkbox\n${jsxProps(usageProps(c), "  ")}\n/>`,
    html: `<label class="fdcb" for="weekly" data-variant="${c.variant}" data-size="${c.size}"${checked ? " data-checked" : ""}${err ? " data-invalid" : ""}${has(c.state, "disabled") ? " data-disabled" : ""}>
  <input class="fdcb-input" type="checkbox" id="weekly"${checked ? " checked" : ""}${has(c.state, "disabled") ? " disabled" : ""}${err ? ' aria-invalid="true"' : ""}${c.showLabel ? "" : ` aria-label="${LABEL}"`} />${c.showLabel ? `
  <span class="fdcb-text">
    <span class="fdcb-label">${escapeHtml(LABEL)}</span>${c.showDescription ? `
    <span class="fdcb-description">${escapeHtml(DESCRIPTION)}</span>` : ""}${err ? `
    <span class="fdcb-error">${escapeHtml(ERROR)}</span>` : ""}
  </span>` : ""}
</label>`,
    htmlScript: `${has(c.state, "indeterminate") ? 'document.getElementById("weekly").indeterminate = true;\n' : ""}// Keep the card highlight in sync with the checkbox.
document.getElementById("weekly").addEventListener("change", function (e) {
  e.target.closest(".fdcb").toggleAttribute("data-checked", e.target.checked);
});`,
    theme: themeSheet("Checkbox", ".fdcb", checkboxTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { CheckboxProps, CheckboxTokens } from "{lib}/checkbox/types";

/** Checkbox configuration generated from the Fluidesigns playground. */
export const checkboxTokens: Partial<CheckboxTokens> = ${objectLiteral(checkboxOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const checkboxConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  tokens: checkboxTokens,
} satisfies Partial<CheckboxProps>;
`,
    dependencies: ["react"],
  });
}

export const checkboxDefinition: ComponentDefinition<CheckboxConfig> = {
  slug: "checkboxes",
  name: "Checkbox",
  description:
    "Turns one option on or off, or selects rows in a table. A native checkbox underneath, with checked, indeterminate, disabled and error states that match the Data Table's row selection.",
  defaults: CHECKBOX_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(CHECKBOX_VARIANTS) as CheckboxVariant[]).map((v) => ({ value: v, ...CHECKBOX_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "14px box" },
        { value: "md", label: "Medium", description: "16px box" },
        { value: "lg", label: "Large", description: "20px box" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Unchecked",
      groups: [
        { id: "value", label: "Value", mode: "single", hint: "One at a time" },
        { id: "interaction", label: "Interaction", mode: "multi", hint: "Combine freely" },
        { id: "status", label: "Status", mode: "multi" },
      ],
      options: [
        { value: "checked", label: "Checked", group: "value" },
        { value: "indeterminate", label: "Indeterminate", group: "value" },
        { value: "hover", label: "Hover", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "disabled", label: "Disabled", group: "status" },
        { value: "error", label: "Error", group: "status" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (CHECKBOX_SIZES[value as CheckboxSize] as Partial<CheckboxConfig>) : {}),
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
        { type: "toggle", key: "showLabel", label: "Label" },
        { type: "toggle", key: "showDescription", label: "Description", when: (c) => c.showLabel },
      ],
    },
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "boxSize", label: "Box size", min: 12, max: 24, unit: "px" },
        { type: "slider", key: "radius", label: "Box radius", min: 0, max: 12, step: 0.5, unit: "px", hint: "Half the box size makes a circle" },
        { type: "slider", key: "fontSize", label: "Label size", min: 11, max: 17, step: 0.5, unit: "px" },
        { type: "slider", key: "cardRadius", label: "Card radius", min: 0, max: 20, unit: "px", when: (c) => c.variant === "card" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#2a4bd7", "#111318", "#6941c6", "#157f3d"] },
        { type: "color", key: "borderColor", label: "Border", swatches: ["#d4d4d4", "#d5d7da", "#a4a7ae"] },
        { type: "color", key: "labelColor", label: "Label", swatches: ["#181d27", "#111318", "#414651"] },
        { type: "color", key: "descriptionColor", label: "Description", swatches: ["#717680", "#5b606b", "#a4a7ae"] },
        { type: "color", key: "danger", label: "Error", swatches: ["#c4302b", "#b42318", "#d92d20"] },
      ],
    },
  ],
  Preview: CheckboxPreview,
  getCode,
  install: {
    dependencies: ["react"],
    files: ["checkbox/checkbox.tsx", "checkbox/types.ts", "checkbox/checkbox.css"],
    notes: [
      "A native checkbox: Space toggles it, forms submit it, and screen readers announce it without ARIA.",
      "The label wraps the input, so clicking the text toggles it.",
      "Same box as the Data Table's row selection.",
    ],
  },
  props: [
    { name: "checked / defaultChecked", type: "boolean", description: "Controlled or uncontrolled value." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Called with the new value." },
    { name: "indeterminate", type: "boolean", default: "false", description: "Shows a dash: some, not all, children selected." },
    { name: "label / description", type: "ReactNode", description: "Text next to the box. The description is linked with aria-describedby." },
    { name: "error", type: "ReactNode", description: "Marks the box invalid and shows the message." },
    { name: "variant", type: '"default" | "card"', default: '"default"', description: "Plain or bordered tile." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Box and label size." },
    { name: "tokens", type: "Partial<CheckboxTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Checkboxes for independent options; each one can be on or off by itself.",
      "Indeterminate on a parent when some of its children are selected.",
      "Card variant when each option needs a description, e.g. plans or notification channels.",
    ],
    avoid: [
      "A checkbox for an action that takes effect immediately; use a switch.",
      "Negative labels (“Don't send emails”).",
    ],
    accessibility: [
      "Without a visible label, pass aria-label.",
      "Errors are linked to the input with aria-describedby and aria-invalid.",
      "The focus ring is drawn on the box (or the whole card).",
    ],
  },
};
