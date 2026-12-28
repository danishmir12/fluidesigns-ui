"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { CERTIFICATIONS, CERTIFICATIONS_LAPSED, TODAY } from "@/lib/security-samples";
import {
  CERTIFICATION_SHELF_BASE_TOKENS,
  CERTIFICATION_SHELF_SIZES,
  CERTIFICATION_SHELF_VARIANTS,
  CertificationShelf,
  certificationShelfTokensToStyle,
  resolveCertificationShelfTokens,
} from "./certification-shelf";
import type { CertificationShelfStatus, CertificationShelfVariant } from "./types";

export const certificationShelfDefinition = kitDefinition({
  slug: "certification-shelf",
  name: "Certification shelf",
  description:
    "Which certificates are in force, since when and until when. Every audit period sits on one time axis, so a gap can't hide. Open one for its scope and auditor, or to ask for the report.",
  file: "certification-shelf",
  component: "CertificationShelf",
  selector: ".fdcs",
  resolve: resolveCertificationShelfTokens,
  toStyle: certificationShelfTokensToStyle,
  baseTokens: CERTIFICATION_SHELF_BASE_TOKENS,
  sizes: CERTIFICATION_SHELF_SIZES,
  variants: CERTIFICATION_SHELF_VARIANTS,
  defaultVariant: "timeline",
  readyLabel: "Ready",
  states: [
    { value: "lapsed", label: "One expired", description: "The new audit never happened" },
    { value: "loading", label: "Loading", description: "Skeleton while certificates are fetched" },
  ],
  stateToProp: (s) => (s === "lapsed" ? "ready" : s),
  options: { canAsk: true },
  contentControls: [{ type: "toggle", key: "canAsk", label: "Ask for the report" }],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "sealSize", label: "Seal size", min: 34, max: 80, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#1c1c1e"] },
        { type: "color", key: "warnColor", label: "Ending soon", swatches: ["#94600f", "#a16207", "#7048e8"] },
        { type: "color", key: "dangerColor", label: "Expired", swatches: ["#c0362f", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Tinted areas", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: 820, ...(c.variant === "row" && { display: "grid", justifyItems: "center" }) }}>
        <CertificationShelf
          key={status}
          certifications={status === "lapsed" ? CERTIFICATIONS_LAPSED : CERTIFICATIONS}
          asOf={TODAY}
          onRequest={c.canAsk ? () => new Promise((r) => setTimeout(r, 500)) : undefined}
          variant={c.variant as CertificationShelfVariant}
          size={c.size}
          status={(status === "lapsed" ? "ready" : status) as CertificationShelfStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Solid seals are in force, outlined ones have ended, dashed ones are planned. Open SOC 2 to ask for the report.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["Certification"],
    data: `const certifications: Certification[] = ${ts(status === "lapsed" ? CERTIFICATIONS_LAPSED : CERTIFICATIONS)};`,
    props: {
      certifications: raw("certifications"),
      asOf: TODAY,
      onRequest: c.canAsk ? raw('async (certification) => { await fetch(`/api/reports/${certification.id}/request`, { method: "POST" }); }') : undefined,
    },
  }),
  reactNote: "Client component. Your data goes in as props; the callbacks can be async.",
  props: [
    { name: "certifications", type: "Certification[]", description: "Name, current and earlier periods, auditor, scope, and a link if it is public." },
    { name: "asOf", type: "string", description: "Today, as an ISO date." },
    { name: "warnDays", type: "number", default: "60", description: "Days before the end when it counts as ending soon." },
    { name: "onRequest", type: "(certification) => void | Promise<void>", description: "Ask for a report that has no public link." },
    { name: "defaultOpenId", type: "string", description: "Certificate opened at first." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while certificates are fetched." },
    { name: "variant", type: '"timeline" | "seals" | "row"', default: '"timeline"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<CertificationShelfTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Give the dates, the auditor and the scope. A logo proves nothing.", "Show planned audits as planned, with the start date."],
    avoid: ["Hiding one that expired. Reviewers check.", "Drawing a standard body's official mark in the seal without permission."],
    accessibility: [
      "Each entry is a button that says whether it is open.",
      "In force, ending and expired are written out beside the seal.",
      "The time axis repeats what the text says, so it is hidden from screen readers.",
    ],
  },
  features: [{ title: "Dates first", items: ["One axis for every audit, gaps included", "Each seal gets its own scalloped edge", "Asking for a report happens in place"] }],
  demo: {
    steps: [
      { action: "wait", label: "Three in force, one planned", hold: 1400 },
      { action: "click", target: byText(".fdcs-item", "SOC 2"), label: "Ends next month. Open it", hold: 1900 },
      { action: "click", target: byText(".fdcs-btn", "Ask for the report"), label: "Ask for the report", hold: 1800 },
      { action: "config", patch: { variant: "seals" }, label: "The same as seals", hold: 1800 },
    ],
  },
});
