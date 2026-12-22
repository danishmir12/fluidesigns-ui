"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronDown, Copy, FileOutput, Link2, LoaderCircle, Lock, TriangleAlert } from "lucide-react";
import type { EvidenceFormat, EvidencePackProps, EvidencePackSize, EvidencePackStatus, EvidencePackTokens, EvidencePackVariant, EvidenceResult } from "./types";
import "./evidence-pack.css";

export const EVIDENCE_PACK_BASE_TOKENS: EvidencePackTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f7f8fa",
  deskColor: "#e9eeec",
  borderColor: "#e6e7ec",
  textColor: "#1b1f2a",
  mutedColor: "#6a7080",
  accent: "#1f6f5c",
  errorColor: "#b93a32",
};

export const EVIDENCE_PACK_SIZES: Record<EvidencePackSize, Partial<EvidencePackTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const EVIDENCE_PACK_VARIANTS: Record<EvidencePackVariant, { label: string; description: string }> = {
  builder: { label: "Builder", description: "Choices beside a live preview of the cover page" },
  panel: { label: "Panel", description: "Choices only, for a side panel" },
  bar: { label: "Bar", description: "One line; the choices open when needed" },
};

export function resolveEvidencePackTokens(size: EvidencePackSize = "md", overrides?: Partial<EvidencePackTokens>): EvidencePackTokens {
  return { ...EVIDENCE_PACK_BASE_TOKENS, ...EVIDENCE_PACK_SIZES[size], ...overrides };
}

export function evidencePackTokensToStyle(t: Partial<EvidencePackTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdep-radius": px(t.radius),
    "--fdep-pad": px(t.padding),
    "--fdep-font": px(t.fontSize),
    "--fdep-bg": t.background,
    "--fdep-surface": t.surface,
    "--fdep-desk": t.deskColor,
    "--fdep-border": t.borderColor,
    "--fdep-text": t.textColor,
    "--fdep-muted": t.mutedColor,
    "--fdep-accent": t.accent,
    "--fdep-error": t.errorColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const FORMAT: Record<EvidenceFormat, string> = { pdf: "PDF", csv: "CSV", json: "JSON" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const date = (iso: string, plusDays = 0) => {
  const d = new Date(Date.parse(iso) + plusDays * 86_400_000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

function Segmented<T extends string | number>({ label, value, options, onChange, disabled }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; disabled: boolean }) {
  return (
    <div className="fdep-field">
      <span>{label}</span>
      <div className="fdep-seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === value} disabled={disabled} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function EvidencePack({
  subject,
  sections,
  recipient,
  signedBy,
  asOf,
  defaultOptions,
  formats = ["pdf", "csv", "json"],
  linkDayChoices = [7, 30, 90],
  onBuild,
  result,
  variant = "builder",
  size = "md",
  status,
  tokens,
  className,
}: EvidencePackProps) {
  const t = resolveEvidencePackTokens(size, tokens);
  const [picked, setPicked] = useState<string[]>(() => defaultOptions?.sections ?? sections.map((s) => s.id));
  const [format, setFormat] = useState<EvidenceFormat>(defaultOptions?.format ?? formats[0]);
  const [redactNames, setRedactNames] = useState(defaultOptions?.redactNames ?? true);
  const [linkDays, setLinkDays] = useState(defaultOptions?.linkDays ?? linkDayChoices[Math.min(1, linkDayChoices.length - 1)]);
  const [ownStatus, setOwnStatus] = useState<EvidencePackStatus>("ready");
  const [ownResult, setOwnResult] = useState<EvidenceResult | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const now = status ?? ownStatus;
  const busy = now === "building";
  const receipt = ownResult ?? result;
  const chosen = sections.filter((s) => s.required || picked.includes(s.id));
  const pages = 1 + chosen.reduce((n, s) => n + s.pages, 0);
  const pageOf = (i: number) => 2 + chosen.slice(0, i).reduce((n, s) => n + s.pages, 0);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const build = async () => {
    setOwnStatus("building");
    try {
      const r = await onBuild?.({ sections: chosen.map((s) => s.id), format, redactNames, linkDays });
      if (!alive.current) return;
      setOwnResult(r ?? null);
      setOwnStatus(r ? "done" : "ready");
    } catch {
      if (alive.current) setOwnStatus("error");
    }
  };
  const copy = () => {
    navigator.clipboard?.writeText(receipt?.url ?? receipt?.fileName ?? "").then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      },
      () => {},
    );
  };

  const to = recipient.firm ? `${recipient.name}, ${recipient.firm}` : recipient.name;
  const extent = format === "pdf" ? `${pages} pages` : `${chosen.length} ${chosen.length === 1 ? "file" : "files"}`;

  const action =
    now === "done" && receipt ? (
      <div className="fdep-receipt" role="status">
        <span className="fdep-tick" aria-hidden>
          <Check />
        </span>
        <span className="fdep-receipt-text">
          <strong>{receipt.fileName}</strong>
          <small>
            Link works until {date(asOf, linkDays)}
            {receipt.hash && (
              <>
                {" "}
                <code>{receipt.hash}</code>
              </>
            )}
          </small>
        </span>
        <button type="button" className="fdep-quiet" onClick={copy}>
          {copied ? <Check aria-hidden /> : receipt.url ? <Link2 aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copied" : receipt.url ? "Copy link" : "Copy name"}
        </button>
        {status === undefined && (
          <button type="button" className="fdep-quiet" onClick={() => setOwnStatus("ready")}>
            Change
          </button>
        )}
      </div>
    ) : (
      <>
        {now === "error" && (
          <p className="fdep-error" role="alert">
            <TriangleAlert aria-hidden />
            The pack wasn’t built. Nothing was shared. Try again.
          </p>
        )}
        <button type="button" className="fdep-build" onClick={build} disabled={busy}>
          {busy ? <LoaderCircle className="fdep-spin" aria-hidden /> : <FileOutput aria-hidden />}
          {busy ? "Building pack" : "Build pack"}
          <span>{extent}</span>
        </button>
      </>
    );

  const locked = busy || now === "done";
  const choices = (
    <div className="fdep-choices">
      <ul className="fdep-sections">
        {sections.map((s) => {
          const on = s.required || picked.includes(s.id);
          return (
            <li key={s.id} data-hover={hovered === s.id || undefined} onPointerEnter={() => setHovered(s.id)} onPointerLeave={() => setHovered(null)}>
              <label>
                <input type="checkbox" checked={on} disabled={s.required || locked} onChange={() => toggle(s.id)} />
                <span className="fdep-box" aria-hidden>
                  {s.required ? <Lock /> : <Check />}
                </span>
                <span className="fdep-section-text">
                  <strong>{s.title}</strong>
                  {s.description && <small>{s.description}</small>}
                </span>
                <span className="fdep-pages">{s.pages} p</span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="fdep-fields">
        <Segmented label="Format" value={format} options={formats.map((f) => ({ value: f, label: FORMAT[f] }))} onChange={setFormat} disabled={locked} />
        <Segmented label="Link works for" value={linkDays} options={linkDayChoices.map((d) => ({ value: d, label: `${d} days` }))} onChange={setLinkDays} disabled={locked} />
        <label className="fdep-switch">
          <span>Black out names</span>
          <input type="checkbox" role="switch" checked={redactNames} disabled={locked} onChange={(e) => setRedactNames(e.target.checked)} />
          <i aria-hidden />
        </label>
      </div>
    </div>
  );

  const root = {
    className: className ? `fdep ${className}` : "fdep",
    "data-variant": variant,
    "data-size": size,
    "data-status": now,
    style: evidencePackTokensToStyle(t),
  };

  if (variant === "bar") {
    return (
      <section {...root} aria-label="Evidence pack">
        <div className="fdep-bar">
          <button type="button" className="fdep-bar-main" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <span>
              <strong>Evidence pack</strong>
              <small>
                {chosen.length} of {sections.length} parts, {FORMAT[format]}, for {to}
              </small>
            </span>
            <ChevronDown aria-hidden />
          </button>
          {action}
        </div>
        {expanded && choices}
      </section>
    );
  }

  return (
    <section {...root} aria-label="Evidence pack">
      <div className="fdep-layout">
      <div className="fdep-main">
        <header className="fdep-head">
          <h3>Evidence pack</h3>
          <p>For {to}</p>
        </header>
        {choices}
        <div className="fdep-action">{action}</div>
      </div>
      {variant === "builder" && (
        <div className="fdep-desk" data-sheets={Math.min(4, chosen.length)}>
          <div className="fdep-paper">
            {chosen.slice(1, 4).map((s, i) => (
              <i key={s.id} className="fdep-sheet" style={{ ["--n" as string]: i + 1 }} aria-hidden />
            ))}
            <div className="fdep-cover">
              <p className="fdep-cover-kind">Evidence of provenance and licence</p>
              <h4>{subject}</h4>
              <dl>
                <dt>Prepared for</dt>
                <dd>{to}</dd>
                <dt>Date</dt>
                <dd>{date(asOf)}</dd>
                {signedBy && (
                  <>
                    <dt>Signed by</dt>
                    <dd>{redactNames ? <span className="fdep-redacted" role="img" aria-label="Name blacked out" style={{ width: `${signedBy.length * 0.56}em` }} /> : signedBy}</dd>
                  </>
                )}
              </dl>
              <ol>
                {chosen.map((s, i) => (
                  <li key={s.id} data-hover={hovered === s.id || undefined}>
                    <span>{s.title}</span>
                    <i aria-hidden />
                    <span>{pageOf(i)}</span>
                  </li>
                ))}
              </ol>
              <span className="fdep-folio">1 / {pages}</span>
            </div>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}
