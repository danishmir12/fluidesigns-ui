"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { CONSENT_VERSIONS, CONTRIBUTORS, LICENCE, SUPPLIER, TODAY } from "@/lib/provenance-samples";
import { LICENCE_RECORD_BASE_TOKENS, LICENCE_RECORD_SIZES, LICENCE_RECORD_VARIANTS, LicenceRecord, licenceRecordTokensToStyle, resolveLicenceRecordTokens } from "./licence-record";
import type { LicenceRecordStatus, LicenceRecordVariant } from "./types";

/** A day 41 days before the licence ends. */
const NEARLY_OVER = "2028-07-13";
const asOf = (status: string) => (status === "ending" ? NEARLY_OVER : TODAY);

export const licenceRecordDefinition = kitDefinition({
  slug: "licence-record",
  name: "Licence record",
  description:
    "Who supplied the data, which consent wording covers it and what the licence lets you do. Step through the consent versions to see which terms changed and how many people signed; open a term to read its clause.",
  file: "licence-record",
  component: "LicenceRecord",
  selector: ".fdlr",
  resolve: resolveLicenceRecordTokens,
  toStyle: licenceRecordTokensToStyle,
  baseTokens: LICENCE_RECORD_BASE_TOKENS,
  sizes: LICENCE_RECORD_SIZES,
  variants: LICENCE_RECORD_VARIANTS,
  defaultVariant: "deed",
  readyLabel: "In force",
  states: [
    { value: "ending", label: "Ending soon", description: "41 days before the end date" },
    { value: "withdrawn", label: "Withdrawn", description: "The supplier pulled the licence" },
    { value: "loading", label: "Loading", description: "Skeleton while the record is fetched" },
  ],
  stateToProp: (s) => (s === "ending" ? "ready" : s),
  options: { showSigned: true, showAgreement: true },
  contentControls: [
    { type: "toggle", key: "showSigned", label: "Share of people who signed", when: (c) => c.variant !== "strip" },
    { type: "toggle", key: "showAgreement", label: "Read agreement button", when: (c) => c.variant !== "strip" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
        { type: "slider", key: "sealSize", label: "Seal size", min: 40, max: 110, unit: "px", when: (c) => c.variant === "deed" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "sealColor", label: "Seal", swatches: ["#1f6f5c", "#2f4b8f", "#7a3b56", "#1b1f2a"] },
        { type: "color", key: "allowedColor", label: "Allowed", swatches: ["#1f7a55", "#0f766e", "#3b5bdb"] },
        { type: "color", key: "limitedColor", label: "With limits", swatches: ["#a5650f", "#a16207", "#7048e8"] },
        { type: "color", key: "prohibitedColor", label: "Not allowed", swatches: ["#b93a32", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Consent area", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "strip" ? 760 : 460 }}>
        <LicenceRecord
          supplier={SUPPLIER}
          licence={LICENCE}
          versions={CONSENT_VERSIONS}
          contributors={c.showSigned ? CONTRIBUTORS : undefined}
          asOf={asOf(status)}
          onOpenAgreement={c.showAgreement ? () => {} : undefined}
          variant={c.variant as LicenceRecordVariant}
          size={c.size}
          status={(status === "ending" ? "ready" : status) as LicenceRecordStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Pick a consent version to see what changed. Open a term to read the clause. The seal is drawn from the licence number, so each licence has its own.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["ConsentVersion"],
    data: `const versions: ConsentVersion[] = ${ts(CONSENT_VERSIONS)};`,
    props: {
      supplier: raw(JSON.stringify(SUPPLIER)),
      licence: raw(JSON.stringify(LICENCE)),
      versions: raw("versions"),
      contributors: c.showSigned && c.variant !== "strip" ? CONTRIBUTORS : undefined,
      asOf: asOf(status),
      onOpenAgreement: c.showAgreement && c.variant !== "strip" ? raw(`() => window.open("/agreement.pdf")`) : undefined,
    },
  }),
  reactNote: "Client component (it keeps the picked version and the open term). Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "supplier", type: "{ name, place?, logoUrl?, verified? }", description: "Who the data came from." },
    { name: "licence", type: "{ id, title, validFrom, validUntil }", description: "Number, title and dates. The seal is drawn from the id." },
    { name: "versions", type: "ConsentVersion[]", description: "Consent wordings, oldest first, each with its terms. Terms that share an id are compared with the version before." },
    { name: "contributors", type: "number", description: "People in the dataset, for the share who signed." },
    { name: "versionId / onVersionChange", type: "string / (id) => void", description: "Control which version is shown. It starts on the newest." },
    { name: "asOf", type: "string", description: "Today as an ISO date, for the standing and the dates bar." },
    { name: "warnDays", type: "number", default: "60", description: "Days before the end date when the standing turns to a warning." },
    { name: "onOpenAgreement", type: "() => void", description: "Shows the Read agreement button." },
    { name: "variant", type: '"deed" | "panel" | "strip"', default: '"deed"', description: "Full record with seal, without it, or one line." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding, seal and type size." },
    { name: "status", type: '"ready" | "withdrawn" | "loading"', default: '"ready"', description: "Withdrawn changes the seal and fades the terms." },
    { name: "tokens", type: "Partial<LicenceRecordTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Write terms as things a person wants to do: train models, show clips in public.", "Keep the lawyer's wording in the clause, one click away.", "Keep every old consent version. The trail refers to them."],
    avoid: ["Rewording a clause. Quote it.", "Showing the newest version alone when some people only signed an older one."],
    accessibility: ["Each rule is written out next to its icon; in the strip it's the button's name.", "Terms are buttons that report aria-expanded.", "Copying the licence number is announced."],
  },
  features: [{ title: "Consent with a history", items: ["Marks terms that changed between versions", "Share of people who signed each wording", "Warns before the licence ends"] }],
  demo: {
    steps: [
      { action: "wait", label: "The wording in force, v3.2", hold: 1200 },
      { action: "click", target: nth(".fdlr-versions button", 0), label: "Back to v2.0: research only", hold: 1500 },
      { action: "click", target: nth(".fdlr-versions button", 1), label: "v3.0 opens commercial training", hold: 1500 },
      { action: "click", target: byText(".fdlr-term", "Train and tune"), label: "Read the clause", hold: 1800 },
    ],
  },
});
