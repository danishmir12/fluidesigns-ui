"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { AUDIT_CATEGORIES, AUDIT_EVENTS, TODAY } from "@/lib/security-samples";
import { AUDIT_EXPORT_BASE_TOKENS, AUDIT_EXPORT_SIZES, AUDIT_EXPORT_VARIANTS, AuditExport, auditExportTokensToStyle, resolveAuditExportTokens } from "./audit-export";
import type { AuditExportStatus, AuditExportVariant } from "./types";

export const auditExportDefinition = kitDefinition({
  slug: "audit-export",
  name: "Audit export",
  description:
    "Takes the audit log out in the format a reviewer or a monitoring tool wants. Pick a period and the kinds of event, and the first lines of the real file change as you do. Exporting downloads it, with a fingerprint to prove nobody edited it.",
  file: "audit-export",
  component: "AuditExport",
  selector: ".fdax",
  resolve: resolveAuditExportTokens,
  toStyle: auditExportTokensToStyle,
  baseTokens: AUDIT_EXPORT_BASE_TOKENS,
  sizes: AUDIT_EXPORT_SIZES,
  variants: AUDIT_EXPORT_VARIANTS,
  defaultVariant: "panel",
  readyLabel: "Ready",
  states: [
    { value: "empty", label: "Nothing logged", description: "No events in the period" },
    { value: "loading", label: "Loading", description: "Skeleton while events are fetched" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: { format: "csv" },
  contentControls: [
    {
      type: "segmented",
      key: "format",
      label: "Starting format",
      options: [
        { label: "CSV", value: "csv" },
        { label: "JSON", value: "json" },
        { label: "CEF", value: "cef" },
      ],
    },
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
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#181d2e"] },
        { type: "color", key: "paperColor", label: "File preview", swatches: ["#f6f7fb", "#fbfaf7", "#ffffff"] },
        { type: "color", key: "refusedColor", label: "Refused", swatches: ["#b83a34", "#be185d", "#9a3412"] },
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
      <div style={{ maxWidth: c.variant === "split" ? 920 : 600 }}>
        <AuditExport
          key={c.format}
          events={status === "empty" ? [] : AUDIT_EVENTS}
          categories={AUDIT_CATEGORIES}
          asOf={TODAY}
          defaultFormat={c.format}
          variant={c.variant as AuditExportVariant}
          size={c.size}
          status={(status === "empty" ? "ready" : status) as AuditExportStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Export downloads a real file of made-up events. Refused events are red in the preview.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["AuditCategory", "AuditEvent"],
    data: `const events: AuditEvent[] = ${status === "empty" ? "[]" : ts(AUDIT_EVENTS.slice(0, 8))};
const categories: AuditCategory[] = ${ts(AUDIT_CATEGORIES)};`,
    props: { events: raw("events"), categories: raw("categories"), asOf: TODAY, defaultFormat: c.format === "csv" ? undefined : c.format },
  }),
  reactNote: "Client component. Your data goes in as props; the callbacks can be async.",
  props: [
    { name: "events", type: "AuditEvent[]", description: "Time, actor, action, target, result and IP." },
    { name: "categories", type: "AuditCategory[]", description: "Kinds of event people can leave out." },
    { name: "asOf", type: "string", description: "Today, as an ISO date." },
    { name: "keptDays", type: "number", default: "365", description: "How far back the date fields go." },
    { name: "defaultDays / defaultFormat", type: 'number / "csv" | "json" | "cef"', description: "What is picked at first: 30 days as CSV." },
    { name: "onExport", type: "(file) => void | Promise<void>", description: "Gets the finished file. Leave out to download it in the browser." },
    { name: "onExported", type: "(file) => void", description: "Called after a successful export, e.g. to log it." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while events are fetched." },
    { name: "variant", type: '"panel" | "split" | "bar" | "csv" | "json" | "cef"', default: '"panel"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<AuditExportTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Log the export itself.", "Keep refused events in. They prove the limits work."],
    avoid: ["Emailing the file. Download it, or send it to a store you control.", "Building years of events in the browser. Do large exports on the server through onExport."],
    accessibility: ["Periods and formats are radio groups; dates are native date fields.", "The preview can be scrolled from the keyboard.", "The finished file is announced."],
  },
  features: [
    { title: "The real file, before you download", items: ["CSV, JSON lines and CEF, escaped properly", "Leave out event kinds or IP addresses", "SHA-256 fingerprint of what was exported"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "The last 30 days, as a file", hold: 1300 },
      { action: "click", target: byText(".fdax-cats button", "Sign-ins"), label: "Leave out sign-ins", hold: 1300 },
      { action: "click", target: byText(".fdax-seg label", "CEF"), label: "For a monitoring tool", hold: 1700 },
      { action: "click", target: byText(".fdax-seg label", "JSON"), label: "Or one JSON event a line", hold: 1500 },
      { action: "click", target: nth(".fdax-hide input", 0), label: "Hide the IP addresses", hold: 1800 },
    ],
  },
});
