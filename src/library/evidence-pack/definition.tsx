"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { DATASET, RECIPIENT, SECTIONS, SIGNED_BY, TODAY } from "@/lib/provenance-samples";
import { EVIDENCE_PACK_BASE_TOKENS, EVIDENCE_PACK_SIZES, EVIDENCE_PACK_VARIANTS, EvidencePack, evidencePackTokensToStyle, resolveEvidencePackTokens } from "./evidence-pack";
import type { EvidencePackStatus, EvidencePackVariant, EvidenceResult } from "./types";

const RESULT: EvidenceResult = { fileName: "kitchen-actions-v4-evidence.pdf", hash: "c81f…04be", url: "https://example.com/evidence/ka4" };

export const evidencePackDefinition = kitDefinition({
  slug: "evidence-pack",
  name: "Evidence pack",
  description:
    "Builds the file a buyer's lawyers ask for. Choose the parts, the format and how long the link works; the cover page updates as you go, and names are blacked out unless you say otherwise.",
  file: "evidence-pack",
  component: "EvidencePack",
  selector: ".fdep",
  resolve: resolveEvidencePackTokens,
  toStyle: evidencePackTokensToStyle,
  baseTokens: EVIDENCE_PACK_BASE_TOKENS,
  sizes: EVIDENCE_PACK_SIZES,
  variants: EVIDENCE_PACK_VARIANTS,
  defaultVariant: "builder",
  readyLabel: "Ready",
  states: [
    { value: "building", label: "Building", description: "Choices locked while the file is made" },
    { value: "done", label: "Built", description: "Receipt with the file name and fingerprint" },
    { value: "error", label: "Failed", description: "Says nothing was shared, and offers another try" },
  ],
  options: { redactNames: true, showSignature: true },
  contentControls: [
    { type: "toggle", key: "redactNames", label: "Start with names blacked out" },
    { type: "toggle", key: "showSignature", label: "Signature on the cover", when: (c) => c.variant === "builder" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#1f6f5c", "#2f4b8f", "#6d4bb0", "#1b1f2a"] },
        { type: "color", key: "deskColor", label: "Behind the cover", swatches: ["#e9eeec", "#e8ecf4", "#eeeaf4", "#f0f1f3"], when: (c) => c.variant === "builder" },
        { type: "color", key: "errorColor", label: "Error", swatches: ["#b93a32", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text and button", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "builder" ? 800 : c.variant === "panel" ? 420 : 640 }}>
        <EvidencePack
          key={`${status}-${c.redactNames}`}
          subject={DATASET.name}
          sections={SECTIONS}
          recipient={RECIPIENT}
          signedBy={c.showSignature ? SIGNED_BY : undefined}
          asOf={TODAY}
          defaultOptions={{ redactNames: c.redactNames }}
          onBuild={async (o) => {
            await new Promise((r) => setTimeout(r, 900));
            return o.format === "pdf" ? RESULT : { ...RESULT, fileName: "kitchen-actions-v4-evidence.zip" };
          }}
          result={RESULT}
          variant={c.variant as EvidencePackVariant}
          size={c.size}
          status={status === "ready" ? undefined : (status as EvidencePackStatus)}
          tokens={tokens}
        />
      </div>
      {info(<p>Point at a part to find it on the cover. Building here is simulated; onBuild is where your export runs.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["EvidenceSection", "EvidenceOptions", "EvidenceResult"],
    data: `const sections: EvidenceSection[] = ${ts(SECTIONS)};

/** Replace with the request that builds your file. */
async function buildPack(options: EvidenceOptions): Promise<EvidenceResult> {
  const res = await fetch("/api/evidence", { method: "POST", body: JSON.stringify(options) });
  if (!res.ok) throw new Error("Export failed");
  return res.json();
}`,
    props: {
      subject: DATASET.name,
      sections: raw("sections"),
      recipient: raw(JSON.stringify(RECIPIENT)),
      signedBy: c.showSignature && c.variant === "builder" ? SIGNED_BY : undefined,
      asOf: TODAY,
      defaultOptions: c.redactNames ? undefined : raw("{ redactNames: false }"),
      onBuild: raw("buildPack"),
      result: status === "done" ? raw(JSON.stringify(RESULT)) : undefined,
    },
  }),
  reactNote: "Client component. It follows the promise you return from onBuild: building, then the receipt, or the error message if it rejects.",
  props: [
    { name: "subject", type: "string", description: "What the pack is about, printed on the cover." },
    { name: "sections", type: "EvidenceSection[]", description: "Parts with page counts. Required parts can't be switched off." },
    { name: "recipient", type: "{ name, firm? }", description: "Who it's for." },
    { name: "signedBy", type: "string", description: "Printed on the cover, or blacked out when names are." },
    { name: "asOf", type: "string", description: "Today as an ISO date. The link's end date counts from it." },
    { name: "defaultOptions", type: "Partial<EvidenceOptions>", description: "Starting parts, format, redaction and link days." },
    { name: "formats / linkDayChoices", type: "EvidenceFormat[] / number[]", description: "The choices offered." },
    { name: "onBuild", type: "(options) => EvidenceResult | Promise<EvidenceResult>", description: "Build the file. Return the result to show the receipt; reject to show the error." },
    { name: "result", type: "EvidenceResult", description: "Receipt to show when you control status yourself." },
    { name: "variant", type: '"builder" | "panel" | "bar"', default: '"builder"', description: "With the cover preview, choices only, or one line." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "status", type: '"ready" | "building" | "done" | "error"', description: "Leave it out and the component keeps its own." },
    { name: "tokens", type: "Partial<EvidencePackTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Black out names by default; let someone turn it off on purpose.", "Write the export to the Access ledger. The pack is a copy of the data's history leaving the building.", "Give the file a fingerprint, so the reader can tell it hasn't been changed."],
    avoid: ["Links that never stop working.", "Sending the pack before someone has seen the cover."],
    accessibility: ["Parts are checkboxes and Black out names is a switch, so both work from the keyboard.", "The blacked-out name is announced as such.", "The receipt and the error are announced."],
  },
  features: [{ title: "Ready for a lawyer's inbox", items: ["Live cover page with page numbers", "Names blacked out by default", "Receipt with a fingerprint and end date"] }],
  demo: {
    steps: [
      { action: "wait", label: "Five parts, 38 pages", hold: 1200 },
      { action: "click", target: nth(".fdep-sections label", 4), label: "Leave out the sample frames", hold: 1200 },
      { action: "click", target: (root) => root.querySelector(".fdep-switch"), label: "Show the names", hold: 1200 },
      { action: "click", target: (root) => root.querySelector(".fdep-switch"), label: "Black them out again", hold: 1000 },
      { action: "click", target: byText(".fdep-build", "Build pack"), label: "Build it", hold: 2400 },
    ],
  },
});
