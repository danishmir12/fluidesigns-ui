"use client";

import { useId, useMemo, useState, type CSSProperties } from "react";
import { Check, Download, FileCheck2 } from "lucide-react";
import type { AuditEvent, AuditExportFile, AuditExportProps, AuditExportSize, AuditExportTokens, AuditExportVariant, AuditFormat } from "./types";
import "./audit-export.css";

export const AUDIT_EXPORT_BASE_TOKENS: AuditExportTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  paperColor: "#f6f7fb",
  refusedColor: "#b83a34",
};

export const AUDIT_EXPORT_SIZES: Record<AuditExportSize, Partial<AuditExportTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const AUDIT_EXPORT_VARIANTS: Record<AuditExportVariant, { label: string; description: string }> = {
  panel: { label: "Panel", description: "Controls, then the file as it will look" },
  split: { label: "Split", description: "Controls and file side by side" },
  bar: { label: "Bar", description: "Period, format and button in one line" },
};

export function resolveAuditExportTokens(size: AuditExportSize = "md", overrides?: Partial<AuditExportTokens>): AuditExportTokens {
  return { ...AUDIT_EXPORT_BASE_TOKENS, ...AUDIT_EXPORT_SIZES[size], ...overrides };
}

export function auditExportTokensToStyle(t: Partial<AuditExportTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdax-radius": px(t.radius),
    "--fdax-pad": px(t.padding),
    "--fdax-font": px(t.fontSize),
    "--fdax-bg": t.background,
    "--fdax-surface": t.surface,
    "--fdax-border": t.borderColor,
    "--fdax-text": t.textColor,
    "--fdax-muted": t.mutedColor,
    "--fdax-accent": t.accent,
    "--fdax-paper": t.paperColor,
    "--fdax-refused": t.refusedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const DAY = 86_400_000;
const PRESETS = [7, 30, 90];
const FORMATS: Record<AuditFormat, { label: string; hint: string; ext: string; mime: string }> = {
  csv: { label: "CSV", hint: "For a spreadsheet", ext: "csv", mime: "text/csv" },
  json: { label: "JSON", hint: "One event a line", ext: "jsonl", mime: "application/x-ndjson" },
  cef: { label: "CEF", hint: "For security monitoring tools", ext: "cef", mime: "text/plain" },
};
const back = (asOf: string, days: number) => new Date(Date.parse(asOf) - (days - 1) * DAY).toISOString().slice(0, 10);

const FIELDS = ["time", "actor", "action", "target", "result", "ip"] as const;
const record = (e: AuditEvent, hideIp: boolean) => ({ time: e.at, actor: e.actor, action: e.action, target: e.target, result: e.result, ip: hideIp ? "hidden" : (e.ip ?? "") });
// Quote every special character, and stop spreadsheets from running a cell as a formula.
const csvCell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};
const cefHead = (v: string) => v.replace(/[\\|]/g, "\\$&").replace(/[\r\n]+/g, " ");
const cefValue = (v: string) => v.replace(/[\\=]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** One event as a line of the file. */
function lineOf(e: AuditEvent, format: AuditFormat, hideIp: boolean): string {
  const r = record(e, hideIp);
  if (format === "json") return JSON.stringify(r);
  if (format === "csv") return FIELDS.map((f) => csvCell(r[f])).join(",");
  const ip = !hideIp && e.ip ? ` src=${cefValue(e.ip)}` : "";
  return `CEF:0|Audit|Audit log|1.0|${cefHead(e.action)}|${cefHead(e.action.replace(/[._]/g, " "))}|${e.result === "refused" ? 6 : 3}|rt=${Date.parse(e.at)} suser=${cefValue(e.actor)}${ip} outcome=${e.result} msg=${cefValue(e.target)}`;
}

const sizeText = (bytes: number) => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** SHA-256 of the file, so the reader can prove it was not edited. Empty where the browser has no crypto (plain http). */
async function sha256(text: string) {
  if (!globalThis.crypto?.subtle) return "";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function saveInBrowser(file: AuditExportFile) {
  const url = URL.createObjectURL(new Blob([file.text], { type: FORMATS[file.format].mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AuditExport({
  events,
  categories,
  asOf,
  title = "Export the audit log",
  keptDays = 365,
  defaultDays = 30,
  defaultFormat = "csv",
  filePrefix = "audit-log",
  onExport,
  onExported,
  variant = "panel",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AuditExportProps) {
  const uid = useId();
  const [from, setFrom] = useState(() => back(asOf, defaultDays));
  const [to, setTo] = useState(asOf);
  const [off, setOff] = useState<string[]>([]);
  const [format, setFormat] = useState<AuditFormat>(defaultFormat);
  const [hideIp, setHideIp] = useState(false);
  const [state, setState] = useState<"idle" | "building" | "failed">("idle");
  const [receipt, setReceipt] = useState<{ name: string; count: number; size: number; hash: string } | null>(null);

  const oldest = back(asOf, keptDays);
  const inPeriod = useMemo(() => events.filter((e) => e.at.slice(0, 10) >= from && e.at.slice(0, 10) <= to).sort((a, b) => a.at.localeCompare(b.at)), [events, from, to]);
  const picked = inPeriod.filter((e) => !off.includes(e.category));

  const root = {
    className: className ? `fdax ${className}` : "fdax",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: auditExportTokensToStyle(resolveAuditExportTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdax-skeleton">
          <span />
          {variant !== "bar" && <span />}
          {variant !== "bar" && <span data-tall />}
        </div>
      </div>
    );
  }

  const preset = to === asOf ? PRESETS.find((d) => back(asOf, d) === from) : undefined;
  /** Any change makes the last receipt out of date. */
  const change = (fn: () => void) => {
    fn();
    setReceipt(null);
    setState("idle");
  };
  const header = format === "csv" ? FIELDS.join(",") : "";
  const run = async () => {
    setState("building");
    setReceipt(null);
    const text = [header, ...picked.map((e) => lineOf(e, format, hideIp))].filter(Boolean).join("\n") + "\n";
    const file: AuditExportFile = {
      from,
      to,
      categories: categories.filter((c) => !off.includes(c.id)).map((c) => c.id),
      format,
      hideIp,
      count: picked.length,
      fileName: `${filePrefix}-${from}-to-${to}.${FORMATS[format].ext}`,
      text,
    };
    try {
      if (onExport) await onExport(file);
      else saveInBrowser(file);
      const hash = await sha256(text);
      setReceipt({ name: file.fileName, count: file.count, size: new TextEncoder().encode(text).length, hash });
      setState("idle");
      onExported?.(file);
    } catch {
      setState("failed");
    }
  };

  const countText = `${picked.length.toLocaleString("en-US")} ${picked.length === 1 ? "event" : "events"}`;
  const formats = (
    <div className="fdax-seg" role="radiogroup" aria-label="Format">
      {(Object.keys(FORMATS) as AuditFormat[]).map((f) => (
        <label key={f} title={FORMATS[f].hint}>
          <input type="radio" name={`${uid}-format`} checked={format === f} onChange={() => change(() => setFormat(f))} />
          <span>{FORMATS[f].label}</span>
        </label>
      ))}
    </div>
  );
  const presets = (
    <div className="fdax-seg" role="radiogroup" aria-label="Period">
      {PRESETS.map((d) => (
        <label key={d}>
          <input
            type="radio"
            name={`${uid}-days`}
            checked={preset === d}
            onChange={() =>
              change(() => {
                setFrom(back(asOf, d));
                setTo(asOf);
              })
            }
          />
          <span>{d} days</span>
        </label>
      ))}
    </div>
  );
  const button = (
    <button type="button" className="fdax-go" disabled={!picked.length || state === "building"} onClick={run}>
      <Download aria-hidden />
      {state === "building" ? "Building" : "Export"}
      <span>{countText}</span>
    </button>
  );
  const outcome = (
    <div className="fdax-outcome" role="status">
      {state === "failed" && <p data-failed>The export did not finish. Nothing was sent. Try again.</p>}
      {receipt && (
        <div className="fdax-receipt">
          <FileCheck2 aria-hidden />
          <div>
            <strong>{receipt.name}</strong>
            <span>
              {receipt.count.toLocaleString("en-US")} {receipt.count === 1 ? "event" : "events"}, {sizeText(receipt.size)}
            </span>
            {receipt.hash && (
              <code title={`SHA-256 ${receipt.hash}`}>
                SHA-256 {receipt.hash.slice(0, 8)}…{receipt.hash.slice(-8)}
              </code>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (variant === "bar") {
    return (
      <section {...root} aria-label={title}>
        <div className="fdax-line">
          {presets}
          {formats}
          {button}
        </div>
        {outcome}
      </section>
    );
  }

  const shown = picked.slice(-4).reverse();
  return (
    <section {...root} aria-label={title}>
      <div className="fdax-body">
        <div className="fdax-form">
          <h3>{title}</h3>
          <div className="fdax-field">
            <span>Period</span>
            <div className="fdax-period">
              {presets}
              <div className="fdax-dates">
                <input type="date" aria-label="From" value={from} min={oldest} max={to} onChange={(e) => e.target.value && change(() => setFrom(e.target.value))} />
                <span>to</span>
                <input type="date" aria-label="To" value={to} min={from} max={asOf} onChange={(e) => e.target.value && change(() => setTo(e.target.value))} />
              </div>
            </div>
          </div>
          <div className="fdax-field">
            <span>Events</span>
            <div className="fdax-cats" role="group" aria-label="Events to include">
              {categories.map((c) => {
                const on = !off.includes(c.id);
                return (
                  <button key={c.id} type="button" aria-pressed={on} onClick={() => change(() => setOff(on ? [...off, c.id] : off.filter((x) => x !== c.id)))}>
                    {on && <Check aria-hidden />}
                    {c.label}
                    <span>{inPeriod.filter((e) => e.category === c.id).length}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="fdax-field">
            <span>Format</span>
            <div className="fdax-format">
              {formats}
              <small>{FORMATS[format].hint}</small>
            </div>
          </div>
          <label className="fdax-hide">
            <input type="checkbox" role="switch" checked={hideIp} onChange={(e) => change(() => setHideIp(e.target.checked))} />
            <i aria-hidden />
            Hide IP addresses
          </label>
        </div>

        <div className="fdax-paper">
          <div className="fdax-lines" data-format={format} tabIndex={0} role="group" aria-label="File preview">
            {picked.length ? (
              <pre>
                {header && <span data-head>{header}</span>}
                {shown.map((e) => (
                  <span key={e.id} data-refused={e.result === "refused" || undefined}>
                    {lineOf(e, format, hideIp)}
                  </span>
                ))}
              </pre>
            ) : (
              <p>{off.length === categories.length ? "Pick at least one kind of event." : "Nothing happened in this period."}</p>
            )}
          </div>
          {picked.length > shown.length && (
            <p className="fdax-more">
              Latest {shown.length} shown, {(picked.length - shown.length).toLocaleString("en-US")} more in the file
            </p>
          )}
          <div className="fdax-foot">
            {button}
            {outcome}
          </div>
        </div>
      </div>
    </section>
  );
}
