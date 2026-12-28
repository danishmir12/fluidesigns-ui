"use client";

import { useId, useState, type CSSProperties } from "react";
import { BadgeCheck, Ban, Check, ChevronDown, Copy, FileText, Minus } from "lucide-react";
import type {
  ConsentVersion,
  LicenceRecordProps,
  LicenceRecordSize,
  LicenceRecordTokens,
  LicenceRecordVariant,
  LicenceTerm,
  TermRule,
} from "./types";
import "./licence-record.css";

export const LICENCE_RECORD_BASE_TOKENS: LicenceRecordTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  sealSize: 68,
  background: "#ffffff",
  surface: "#f7f8fa",
  borderColor: "#e6e7ec",
  textColor: "#1b1f2a",
  mutedColor: "#6a7080",
  sealColor: "#1f6f5c",
  allowedColor: "#1f7a55",
  limitedColor: "#a5650f",
  prohibitedColor: "#b93a32",
};

export const LICENCE_RECORD_SIZES: Record<LicenceRecordSize, Partial<LicenceRecordTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, sealSize: 54 },
  md: { fontSize: 13, padding: 18, radius: 14, sealSize: 68 },
  lg: { fontSize: 14, padding: 24, radius: 16, sealSize: 84 },
};

export const LICENCE_RECORD_VARIANTS: Record<LicenceRecordVariant, { label: string; description: string }> = {
  deed: { label: "Deed", description: "The full record, with a seal drawn from the licence number" },
  panel: { label: "Panel", description: "Same content without the seal, for side panels" },
  strip: { label: "Strip", description: "One line: supplier, consent version, terms as icons" },
};

export function resolveLicenceRecordTokens(size: LicenceRecordSize = "md", overrides?: Partial<LicenceRecordTokens>): LicenceRecordTokens {
  return { ...LICENCE_RECORD_BASE_TOKENS, ...LICENCE_RECORD_SIZES[size], ...overrides };
}

export function licenceRecordTokensToStyle(t: Partial<LicenceRecordTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdlr-radius": px(t.radius),
    "--fdlr-pad": px(t.padding),
    "--fdlr-font": px(t.fontSize),
    "--fdlr-seal-size": px(t.sealSize),
    "--fdlr-bg": t.background,
    "--fdlr-surface": t.surface,
    "--fdlr-border": t.borderColor,
    "--fdlr-text": t.textColor,
    "--fdlr-muted": t.mutedColor,
    "--fdlr-seal": t.sealColor,
    "--fdlr-allowed": t.allowedColor,
    "--fdlr-limited": t.limitedColor,
    "--fdlr-prohibited": t.prohibitedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const RULE: Record<TermRule, { word: string; Icon: typeof Check }> = {
  allowed: { word: "Allowed", Icon: Check },
  limited: { word: "With limits", Icon: Minus },
  prohibited: { word: "Not allowed", Icon: Ban },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 86_400_000;
const date = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const count = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** A rosette whose petals and rotation come from the licence number: the same number always draws the same seal. */
function Seal({ code, withdrawn }: { code: string; withdrawn: boolean }) {
  let h = 2166136261;
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const petals = 7 + (h % 6);
  const inner = 5 + ((h >>> 4) % 5);
  const curve = (r: number, amp: number, k: number, turn: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const rr = r + amp * Math.sin(k * a + turn);
      pts.push(`${(50 + rr * Math.cos(a)).toFixed(1)} ${(50 + rr * Math.sin(a)).toFixed(1)}`);
    }
    return `M${pts.join("L")}Z`;
  };
  return (
    <span className="fdlr-seal" aria-hidden>
      <svg viewBox="0 0 100 100">
        {[0, 1, 2, 3].map((i) => (
          <path key={`o${i}`} d={curve(39, 8, petals, (i * Math.PI) / 4)} />
        ))}
        {[0, 1, 2].map((i) => (
          <path key={`i${i}`} d={curve(26, 5, inner, (i * Math.PI) / 3)} />
        ))}
      </svg>
      <span className="fdlr-seal-mark">{withdrawn ? <Ban /> : <Check />}</span>
    </span>
  );
}

export function LicenceRecord({
  supplier,
  licence,
  versions,
  contributors,
  versionId,
  onVersionChange,
  asOf,
  warnDays = 60,
  onOpenAgreement,
  variant = "deed",
  size = "md",
  status = "ready",
  tokens,
  className,
}: LicenceRecordProps) {
  const t = resolveLicenceRecordTokens(size, tokens);
  const uid = useId();
  const newest = versions[versions.length - 1];
  const [own, setOwn] = useState(newest?.id);
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const index = Math.max(0, versions.findIndex((v) => v.id === (versionId ?? own)));
  const version: ConsentVersion | undefined = versions[index];
  const previous: ConsentVersion | undefined = versions[index - 1];
  const withdrawn = status === "withdrawn";
  const left = daysBetween(asOf, licence.validUntil);
  const total = Math.max(1, daysBetween(licence.validFrom, licence.validUntil));
  const elapsed = Math.min(100, Math.max(0, 100 - (left / total) * 100));
  const standing = withdrawn
    ? { tone: "bad", text: "Withdrawn" }
    : left < 0
      ? { tone: "bad", text: "Expired" }
      : left <= warnDays
        ? { tone: "warn", text: `Ends in ${left} ${left === 1 ? "day" : "days"}` }
        : { tone: "good", text: "In force" };

  const pick = (id: string) => {
    if (versionId === undefined) setOwn(id);
    onVersionChange?.(id);
  };
  const copy = () => {
    navigator.clipboard?.writeText(licence.id).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      },
      () => {},
    );
  };
  const was = (term: LicenceTerm) => {
    const before = previous?.terms.find((x) => x.id === term.id);
    return before && before.rule !== term.rule ? before.rule : undefined;
  };

  const root = {
    className: className ? `fdlr ${className}` : "fdlr",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: licenceRecordTokensToStyle(t),
  };

  if (status === "loading" || !version) {
    return (
      <div {...root} aria-busy="true" aria-label="Loading licence record">
        <div className="fdlr-skeleton">
          {[46, 72, 100, 100, 84].slice(0, variant === "strip" ? 1 : 5).map((w, i) => (
            <span key={i} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }

  const open = version.terms.find((x) => x.id === openTerm);
  const chip = (
    <span className="fdlr-standing" data-tone={standing.tone}>
      {standing.text}
    </span>
  );
  const logo = (
    <span className="fdlr-logo" aria-hidden>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {supplier.logoUrl ? <img src={supplier.logoUrl} alt="" /> : initials(supplier.name)}
    </span>
  );

  if (variant === "strip") {
    return (
      <section {...root} aria-label={`Licence ${licence.id}, ${supplier.name}`}>
        <div className="fdlr-strip">
          {logo}
          <span className="fdlr-strip-name">
            <strong>{supplier.name}</strong>
            <code>{licence.id}</code>
          </span>
          <label className="fdlr-select">
            <span>Consent</span>
            <select value={version.id} onChange={(e) => pick(e.target.value)}>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden />
          </label>
          <span className="fdlr-strip-terms">
            {version.terms.map((term) => {
              const { Icon, word } = RULE[term.rule];
              return (
                <button
                  key={term.id}
                  type="button"
                  className="fdlr-rule"
                  data-rule={term.rule}
                  aria-expanded={openTerm === term.id}
                  aria-label={`${term.label}: ${word}`}
                  title={`${term.label}: ${word}`}
                  onClick={() => setOpenTerm(openTerm === term.id ? null : term.id)}
                >
                  <Icon aria-hidden />
                </button>
              );
            })}
          </span>
          {chip}
        </div>
        {open && (
          <p className="fdlr-strip-clause" role="status">
            <strong>
              {open.label}: {RULE[open.rule].word.toLowerCase()}
            </strong>{" "}
            {open.text} <span className="fdlr-clause-no">§{open.clause}</span>
          </p>
        )}
      </section>
    );
  }

  return (
    <section {...root} aria-label={`Licence ${licence.id}, ${supplier.name}`}>
      <header className="fdlr-head">
        {variant === "deed" && <Seal code={licence.id} withdrawn={withdrawn || left < 0} />}
        <div className="fdlr-head-text">
          <h3>{licence.title}</h3>
          <button type="button" className="fdlr-id" onClick={copy} aria-label={`Copy licence number ${licence.id}`}>
            <code>{licence.id}</code>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            <span role="status">{copied ? "Copied" : ""}</span>
          </button>
        </div>
        {chip}
      </header>

      <div className="fdlr-supplier">
        {logo}
        <span>
          <strong>
            {supplier.name}
            {supplier.verified && <BadgeCheck aria-label="Verified supplier" />}
          </strong>
          {supplier.place && <small>{supplier.place}</small>}
        </span>
        {onOpenAgreement && (
          <button type="button" className="fdlr-btn" onClick={onOpenAgreement}>
            <FileText aria-hidden />
            Read agreement
          </button>
        )}
      </div>

      <div className="fdlr-versions" role="group" aria-label="Consent versions">
        {versions.map((v, i) => (
          <button key={v.id} type="button" aria-pressed={v.id === version.id} data-past={i < index || undefined} onClick={() => pick(v.id)}>
            <i aria-hidden />
            <strong>{v.label}</strong>
            <small>{date(v.date)}</small>
          </button>
        ))}
      </div>

      <div className="fdlr-note">
        <p>{version.note}</p>
        {contributors ? (
          <p className="fdlr-signed">
            <span className="fdlr-bar" aria-hidden>
              <i style={{ width: `${Math.min(100, (version.signed / contributors) * 100)}%` }} />
            </span>
            <span>
              <strong>{count(version.signed)}</strong> of {count(contributors)} people signed
            </span>
          </p>
        ) : null}
      </div>

      <ul className="fdlr-terms">
        {version.terms.map((term) => {
          const { Icon, word } = RULE[term.rule];
          const before = was(term);
          const isOpen = openTerm === term.id;
          return (
            <li key={term.id} data-open={isOpen || undefined}>
              <button type="button" className="fdlr-term" aria-expanded={isOpen} aria-controls={`${uid}-${term.id}`} onClick={() => setOpenTerm(isOpen ? null : term.id)}>
                <span className="fdlr-rule" data-rule={term.rule} aria-hidden>
                  <Icon />
                </span>
                <span className="fdlr-term-label">
                  {term.label}
                  {term.detail && <small>{term.detail}</small>}
                </span>
                <span className="fdlr-term-word" data-rule={term.rule}>
                  {before && <s>{RULE[before].word}</s>}
                  {word}
                </span>
                <ChevronDown className="fdlr-chev" aria-hidden />
              </button>
              {isOpen && (
                <blockquote id={`${uid}-${term.id}`} className="fdlr-clause">
                  <span className="fdlr-clause-no">§{term.clause}</span>
                  {term.text}
                </blockquote>
              )}
            </li>
          );
        })}
      </ul>

      <footer className="fdlr-term-dates" data-tone={standing.tone}>
        <span>{date(licence.validFrom)}</span>
        <span className="fdlr-bar" role="img" aria-label={`${Math.round(elapsed)}% of the licence term has passed`}>
          <i style={{ width: `${elapsed}%` }} />
        </span>
        <span>{date(licence.validUntil)}</span>
      </footer>
    </section>
  );
}
