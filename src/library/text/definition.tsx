"use client";

import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { TEXT_BASE_TOKENS, TEXT_SCALE, Text, textTokensToStyle } from "./text";
import type { TextSize, TextTokens, TextTone, TextVariant } from "./types";

export type TextConfig = {
  variant: TextVariant;
  size: TextSize;
  state: string;
  tone: TextTone;
  /** 0 = from the scale. */
  fontSize: number;
  /** 0 = from the scale. */
  fontWeight: number;
} & Omit<TextTokens, "fontSize" | "fontWeight">;

const SAMPLE: Record<TextVariant, string> = {
  display: "Quarterly revenue review",
  heading: "Active subscriptions",
  body: "Revenue grew for the third month in a row, driven by annual upgrades on the Team plan and fewer cancellations after the new onboarding flow shipped.",
  label: "Billing email",
  caption: "Updated 4 minutes ago",
  overline: "Overview",
  numeric: "$48,290.40",
  code: "npm run verify:exports",
};

const COLOR_KEYS = ["fontFamily", "monoFamily", "color", "mutedColor", "subtleColor", "accent", "success", "warning", "danger"] as const;

export const TEXT_DEFAULTS: TextConfig = {
  variant: "heading",
  size: "md",
  state: "",
  tone: "default",
  ...TEXT_BASE_TOKENS,
  fontSize: 0,
  fontWeight: 0,
};

function tokensOf(c: TextConfig): TextTokens {
  const t = { fontSize: c.fontSize || null, fontWeight: c.fontWeight || null } as Record<string, unknown>;
  for (const k of COLOR_KEYS) t[k] = c[k];
  return t as unknown as TextTokens;
}
export const textOverrides = (c: TextConfig) => diff(tokensOf(c), TEXT_BASE_TOKENS, Object.keys(TEXT_BASE_TOKENS) as (keyof TextTokens)[]);

function TextPreview({ config: c }: { config: TextConfig }) {
  const narrow = has(c.state, "truncate") || has(c.state, "clamp");
  return (
    <div className="grid min-h-[180px] place-items-center">
      <div style={{ width: narrow ? 300 : c.variant === "body" ? 520 : undefined, maxWidth: "100%" }}>
        <Text
          variant={c.variant}
          size={c.size}
          tone={c.tone}
          tokens={textOverrides(c)}
          truncate={has(c.state, "truncate")}
          lines={has(c.state, "clamp") ? 2 : undefined}
          loading={has(c.state, "loading")}
        >
          {SAMPLE[c.variant]}
        </Text>
      </div>
    </div>
  );
}

function usageProps(c: TextConfig): Record<string, PropValue> {
  const tok = objectLiteral(textOverrides(c) as Record<string, unknown>);
  return {
    variant: c.variant !== "body" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    tone: c.tone !== "default" ? c.tone : undefined,
    tokens: tok ? raw(tok) : undefined,
    truncate: has(c.state, "truncate") || undefined,
    lines: has(c.state, "clamp") ? 2 : undefined,
    loading: has(c.state, "loading") || undefined,
  };
}

const ELEMENT: Record<TextVariant, string> = { display: "h1", heading: "h2", body: "p", label: "span", caption: "span", overline: "span", numeric: "span", code: "code" };

function tailwind(c: TextConfig) {
  const s = TEXT_SCALE[c.variant];
  const [fs, lh] = s.sizes[c.size];
  const t = tokensOf(c);
  const toneColor: Record<TextTone, string> = {
    default: c.variant === "caption" ? t.mutedColor : c.variant === "overline" ? t.subtleColor : t.color,
    muted: t.mutedColor,
    subtle: t.subtleColor,
    accent: t.accent,
    success: t.success,
    warning: t.warning,
    danger: t.danger,
  };
  const track = c.variant === "display" || c.variant === "numeric" ? " tracking-[-0.02em]" : c.variant === "heading" ? " tracking-[-0.012em]" : c.variant === "overline" ? " tracking-[0.06em] uppercase" : "";
  const extra =
    c.variant === "numeric" ? " tabular-nums" : c.variant === "code" ? " rounded-[5px] border border-[#e9eaeb] bg-[#f8f9fb] px-[0.35em] py-[0.1em] font-mono" : "";
  const state = has(c.state, "truncate") ? " block truncate" : has(c.state, "clamp") ? " line-clamp-2" : "";
  const loading = has(c.state, "loading") ? " animate-pulse rounded bg-[#eef0f4] text-transparent" : "";
  const El = ELEMENT[c.variant];
  return `<${El} className="m-0 text-[${t.fontSize ?? fs}px] leading-[${t.fontSize ? "1.4" : `${lh}px`}] font-[${t.fontWeight ?? s.weight}] text-[${toneColor[c.tone]}]${track}${extra}${state}${loading}">
  ${escapeHtml(SAMPLE[c.variant])}
</${El}>`;
}

function getCode(c: TextConfig) {
  const El = ELEMENT[c.variant];
  return buildSimpleCode({
    file: "text-example",
    component: "TextExample",
    libFiles: ["text/text.tsx", "text/types.ts", "text/text.css"],
    imports: `import { Text } from "{lib}/text/text";`,
    jsx: `<Text\n${jsxProps(usageProps(c), "  ")}\n>\n  ${escapeHtml(SAMPLE[c.variant])}\n</Text>`,
    html: `<${El} class="fdtext" data-variant="${c.variant}" data-size="${c.size}" data-tone="${c.tone}"${has(c.state, "truncate") ? " data-truncate" : ""}${has(c.state, "clamp") ? ' data-clamp style="-webkit-line-clamp: 2"' : ""}${has(c.state, "loading") ? ' data-loading aria-busy="true"' : ""}>${escapeHtml(SAMPLE[c.variant])}</${El}>`,
    theme: themeSheet("Text", ".fdtext", textTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { TextProps, TextTokens } from "{lib}/text/types";

/** Text configuration generated from the Fluidesigns playground. */
export const textTokens: Partial<TextTokens> = ${objectLiteral(textOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const textConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  tone: ${JSON.stringify(c.tone)},
  tokens: textTokens,
} satisfies Partial<TextProps>;
`,
    dependencies: ["react"],
  });
}

export const textDefinition: ComponentDefinition<TextConfig> = {
  slug: "text",
  name: "Text",
  description:
    "Every piece of type in the system, from page titles to table metadata. Pick a role, a size and a tone; the scale, weight, tracking and element follow.",
  defaults: TEXT_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Role",
      mode: "single",
      options: (Object.keys(TEXT_SCALE) as TextVariant[]).map((v) => ({ value: v, label: TEXT_SCALE[v].label, description: TEXT_SCALE[v].description })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small" },
        { value: "md", label: "Medium" },
        { value: "lg", label: "Large" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "overflow", label: "Overflow", mode: "single", hint: "One at a time" },
        { id: "system", label: "System", mode: "single" },
      ],
      options: [
        { value: "truncate", label: "Truncate", description: "One line, ellipsis", group: "overflow" },
        { value: "clamp", label: "Clamp", description: "Two lines, ellipsis", group: "overflow" },
        { value: "loading", label: "Loading", description: "Skeleton", group: "system" },
      ],
    },
  },
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Role" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State" },
        {
          type: "select",
          key: "tone",
          label: "Tone",
          options: [
            { value: "default", label: "Default" },
            { value: "muted", label: "Muted" },
            { value: "subtle", label: "Subtle" },
            { value: "accent", label: "Accent" },
            { value: "success", label: "Success" },
            { value: "warning", label: "Warning" },
            { value: "danger", label: "Danger" },
          ],
        },
      ],
    },
    {
      title: "Type",
      controls: [
        { type: "slider", key: "fontSize", label: "Font size", min: 0, max: 48, step: 0.5, unit: "px", hint: "0 = from the scale" },
        {
          type: "segmented",
          key: "fontWeight",
          label: "Weight",
          options: [
            { value: "0", label: "Scale" },
            { value: "400", label: "400" },
            { value: "500", label: "500" },
            { value: "600", label: "600" },
            { value: "700", label: "700" },
          ],
        },
      ],
    },
    {
      title: "Tone colours",
      controls: [
        { type: "color", key: "color", label: "Default", swatches: ["#181d27", "#111318", "#0a0d12"] },
        { type: "color", key: "mutedColor", label: "Muted", swatches: ["#535862", "#414651", "#5b606b"] },
        { type: "color", key: "subtleColor", label: "Subtle", swatches: ["#717680", "#8a8f99", "#a4a7ae"] },
        { type: "color", key: "accent", label: "Accent", swatches: ["#2a4bd7", "#6941c6"] },
        { type: "color", key: "success", label: "Success", swatches: ["#157f3d", "#067647"] },
        { type: "color", key: "warning", label: "Warning", swatches: ["#a65a06", "#b54708"] },
        { type: "color", key: "danger", label: "Danger", swatches: ["#c4302b", "#b42318"] },
      ],
    },
  ],
  Preview: TextPreview,
  getCode,
  install: {
    dependencies: ["react"],
    files: ["text/text.tsx", "text/types.ts", "text/text.css"],
    notes: [
      "Each role renders a sensible element (display → h1, heading → h2, body → p). Override it with `as` to keep the document outline right.",
      "The loading skeleton keeps the text's box, so nothing shifts when the content arrives.",
    ],
  },
  props: [
    { name: "variant", type: '"display" | "heading" | "body" | "label" | "caption" | "overline" | "numeric" | "code"', default: '"body"', description: "Role: picks the scale and default element." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Step within the role's scale." },
    { name: "tone", type: '"default" | "muted" | "subtle" | "accent" | "success" | "warning" | "danger"', default: '"default"', description: "Colour." },
    { name: "as", type: "keyof JSX.IntrinsicElements", description: "Element to render." },
    { name: "truncate", type: "boolean", default: "false", description: "One line with an ellipsis." },
    { name: "lines", type: "number", description: "Clamp to N lines." },
    { name: "loading", type: "boolean", default: "false", description: "Skeleton in place of the text." },
    { name: "tokens", type: "Partial<TextTokens>", description: "Override size, weight, family or tone colours." },
  ],
  guidelines: {
    use: [
      "One display per page; headings for sections and cards.",
      "Numeric for metrics so digits line up (tabular figures).",
      "Truncate only when the full text is available elsewhere, e.g. in a tooltip or a detail page.",
    ],
    avoid: ["Picking a role for its size; pick by meaning, then adjust size.", "Accent tone for text that isn't interactive."],
    accessibility: [
      "Keep headings in order (h1 → h2 → h3); use `as` when the visual role and the outline differ.",
      "Muted and subtle tones pass WCAG AA on white at 13px and above.",
    ],
  },
};
