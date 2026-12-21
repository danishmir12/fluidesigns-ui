"use client";

import type { ComponentDefinition } from "@/registry/types";
import { hasValue as has } from "@/lib/axis";
import { diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";
import { LINK_BASE_TOKENS, LINK_SIZES, LINK_VARIANTS, Link, linkTokensToStyle, resolveLinkTokens } from "./link";
import type { LinkSize, LinkTokens, LinkVariant } from "./types";

export type LinkConfig = { variant: LinkVariant; size: LinkSize; state: string } & { [K in keyof LinkTokens]: LinkTokens[K] };

const TOKEN_KEYS = Object.keys(LINK_BASE_TOKENS) as (keyof LinkTokens)[];
const LABEL: Record<LinkVariant, string> = {
  inline: "billing settings",
  subtle: "Privacy policy",
  standalone: "View all invoices",
  external: "Read the API docs",
};
const HREF: Record<LinkVariant, string> = {
  inline: "/settings/billing",
  subtle: "/privacy",
  standalone: "/invoices",
  external: "https://example.com/docs",
};

export const LINK_DEFAULTS: LinkConfig = { variant: "standalone", size: "md", state: "", ...resolveLinkTokens("md") };

function tokensOf(c: LinkConfig): LinkTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as LinkTokens;
}
export const linkOverrides = (c: LinkConfig) => diff(tokensOf(c), resolveLinkTokens(c.size), TOKEN_KEYS);

function LinkPreview({ config: c }: { config: LinkConfig }) {
  const stateClass = [has(c.state, "hover") && "fd-force-hover", has(c.state, "focus") && "fd-force-focus"].filter(Boolean).join(" ");
  const link = (
    <Link
      variant={c.variant}
      size={c.size}
      tokens={linkOverrides(c)}
      href={HREF[c.variant]}
      disabled={has(c.state, "disabled")}
      onClick={(e) => e.preventDefault()}
    >
      {LABEL[c.variant]}
    </Link>
  );
  return (
    <div className={`grid min-h-[180px] place-items-center ${stateClass}`}>
      {c.variant === "inline" ? (
        <p className="max-w-[420px] text-center text-[14px] leading-6 text-[#414651]">
          Your card ends in 4242. Change it any time in your {link}, and we&rsquo;ll use it from the next invoice.
        </p>
      ) : (
        link
      )}
    </div>
  );
}

function usageProps(c: LinkConfig): Record<string, PropValue> {
  const tok = objectLiteral(linkOverrides(c) as Record<string, unknown>);
  return {
    href: HREF[c.variant],
    variant: c.variant !== "inline" ? c.variant : undefined,
    size: c.size !== "md" ? c.size : undefined,
    tokens: tok ? raw(tok) : undefined,
    disabled: has(c.state, "disabled") || undefined,
  };
}

const ICON_HTML: Partial<Record<LinkVariant, string>> = {
  standalone: `<svg class="fdlink-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  external: `<svg class="fdlink-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg><span class="fdlink-sr">(opens in a new tab)</span>`,
};

function wrap(c: LinkConfig, link: string) {
  return c.variant === "inline" ? `<p>\n  Change your card any time in your ${link}.\n</p>` : link;
}

function tailwind(c: LinkConfig) {
  const t = tokensOf(c);
  const color = c.variant === "subtle" ? t.subtleColor : t.color;
  const underline =
    c.variant === "inline" || c.variant === "subtle"
      ? `underline decoration-[color-mix(in_srgb,currentColor_${Math.round(t.underlineOpacity * 100)}%,transparent)] decoration-[${t.underlineThickness}px] underline-offset-[${t.underlineOffset}px] hover:decoration-current`
      : "hover:underline hover:decoration-[" + t.underlineThickness + "px] hover:underline-offset-[" + t.underlineOffset + "px]";
  const icon =
    c.variant === "standalone"
      ? `\n  <svg className="size-[1em] transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>`
      : c.variant === "external"
        ? `\n  <svg className="size-[1em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 7h10v10" /><path d="M7 17 17 7" /></svg>`
        : "";
  return `<a
  href=${JSON.stringify(HREF[c.variant])}${c.variant === "external" ? `\n  target="_blank"\n  rel="noopener noreferrer"` : ""}
  className="group inline-flex items-center gap-[3px] rounded-[3px] text-[${t.fontSize}px] font-[${t.fontWeight}] leading-[1.4] text-[${color}] ${underline} transition-colors hover:text-[${c.variant === "subtle" ? `color-mix(in_srgb,${t.subtleColor}_70%,#000)` : t.hoverColor}] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[${t.color}]${has(c.state, "disabled") ? " pointer-events-none opacity-45" : ""}"
>
  ${escapeHtml(LABEL[c.variant])}${icon}
</a>`;
}

function getCode(c: LinkConfig) {
  const disabled = has(c.state, "disabled");
  const htmlLink = `<a class="fdlink" data-variant="${c.variant}" data-size="${c.size}"${disabled ? ' aria-disabled="true"' : ` href="${HREF[c.variant]}"`}${c.variant === "external" ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="fdlink-text">${escapeHtml(LABEL[c.variant])}</span>${ICON_HTML[c.variant] ?? ""}</a>`;
  const jsx = `<Link\n${jsxProps(usageProps(c), "  ")}\n>\n  ${escapeHtml(LABEL[c.variant])}\n</Link>`;
  return buildSimpleCode({
    file: "link-example",
    component: "LinkExample",
    libFiles: ["link/link.tsx", "link/types.ts", "link/link.css"],
    imports: `import { Link } from "{lib}/link/link";`,
    jsx: c.variant === "inline" ? `<p>\n  Change your card any time in your{" "}\n${jsx.split("\n").map((l) => "  " + l).join("\n")}\n  .\n</p>` : jsx,
    html: wrap(c, htmlLink),
    theme: themeSheet("Link", ".fdlink", linkTokensToStyle(tokensOf(c)) as Record<string, string>),
    tailwind: tailwind(c),
    typed: `import type { LinkProps, LinkTokens } from "{lib}/link/types";

/** Link configuration generated from the Fluidesigns playground. */
export const linkTokens: Partial<LinkTokens> = ${objectLiteral(linkOverrides(c) as Record<string, unknown>, "  ") ?? "{}"};

export const linkConfig = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  tokens: linkTokens,
} satisfies Partial<LinkProps>;
`,
    dependencies: ["lucide-react"],
    reactNote: "A plain <a>, so it works with any router. For client-side navigation in Next.js, render next/link with className=\"fdlink\" and the same data attributes.",
  });
}

export const linkDefinition: ComponentDefinition<LinkConfig> = {
  slug: "links",
  name: "Link",
  description:
    "Takes people somewhere else. Inline links sit in running text with a soft underline; standalone and external links carry an arrow that tells you where they go.",
  defaults: LINK_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "single",
      options: (Object.keys(LINK_VARIANTS) as LinkVariant[]).map((v) => ({ value: v, ...LINK_VARIANTS[v] })),
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      options: [
        { value: "sm", label: "Small", description: "12.5px" },
        { value: "md", label: "Medium", description: "14px" },
        { value: "lg", label: "Large", description: "16px" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      options: [
        { value: "hover", label: "Hover" },
        { value: "focus", label: "Focus" },
        { value: "disabled", label: "Disabled" },
      ],
    },
  },
  onChange: (key, value) => (key === "size" ? (LINK_SIZES[value as LinkSize] as Partial<LinkConfig>) : {}),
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
      title: "Type",
      controls: [
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 20, step: 0.5, unit: "px" },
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
      title: "Underline",
      controls: [
        { type: "slider", key: "underlineThickness", label: "Thickness", min: 1, max: 3, step: 0.5, unit: "px" },
        { type: "slider", key: "underlineOffset", label: "Offset", min: 1, max: 8, unit: "px" },
        { type: "slider", key: "underlineOpacity", label: "Opacity at rest", min: 0, max: 1, step: 0.05 },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "color", label: "Link", swatches: ["#2a4bd7", "#111318", "#6941c6"] },
        { type: "color", key: "hoverColor", label: "Hover", swatches: ["#1e3aa8", "#000000", "#53389e"] },
        { type: "color", key: "subtleColor", label: "Subtle", swatches: ["#535862", "#717680", "#414651"], when: (c) => c.variant === "subtle" },
      ],
    },
  ],
  Preview: LinkPreview,
  getCode,
  install: {
    dependencies: ["lucide-react"],
    files: ["link/link.tsx", "link/types.ts", "link/link.css"],
    notes: [
      "External links open in a new tab with rel=\"noopener noreferrer\" and announce it to screen readers.",
      "Disabled links drop their href, so they can't be followed or focused by Tab.",
    ],
  },
  props: [
    { name: "href", type: "string", description: "Destination." },
    { name: "variant", type: '"inline" | "subtle" | "standalone" | "external"', default: '"inline"', description: "Visual treatment." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Font size preset." },
    { name: "disabled", type: "boolean", default: "false", description: "Removes href and sets aria-disabled." },
    { name: "tokens", type: "Partial<LinkTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Links go somewhere; buttons do something. Pick by outcome, not by look.",
      "Write the destination in the link text: “View all invoices”, not “Click here”.",
    ],
    avoid: ["Underlined text that isn't a link.", "Opening internal pages in a new tab."],
    accessibility: [
      "Inline links are underlined, so they don't rely on colour alone.",
      "External links include “(opens in a new tab)” for screen readers.",
    ],
  },
};
