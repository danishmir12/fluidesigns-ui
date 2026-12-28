"use client";

import { useId, useState, type CSSProperties } from "react";
import { ChevronDown, Lock, LockOpen, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import type { Attestation, TrustCheckProps, TrustCheckSize, TrustCheckTokens, TrustCheckVariant } from "./types";
import "./trust-check.css";

export const TRUST_CHECK_BASE_TOKENS: TrustCheckTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  printSize: 108,
  background: "#ffffff",
  surface: "#f5f7fd",
  borderColor: "#e2e6f3",
  textColor: "#161d38",
  mutedColor: "#5d6685",
  accent: "#3450d8",
  okColor: "#1b8a5a",
  alertColor: "#c4343c",
};

export const TRUST_CHECK_SIZES: Record<TrustCheckSize, Partial<TrustCheckTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, printSize: 88 },
  md: { fontSize: 13, padding: 18, radius: 14, printSize: 108 },
  lg: { fontSize: 14, padding: 24, radius: 16, printSize: 132 },
};

export const TRUST_CHECK_VARIANTS: Record<TrustCheckVariant, { label: string; description: string }> = {
  card: { label: "Card", description: "Two fingerprints compared, encryption below" },
  rows: { label: "Rows", description: "A plain list, for a settings page" },
  badge: { label: "Badge", description: "A pill that opens the rest" },
};

export function resolveTrustCheckTokens(size: TrustCheckSize = "md", overrides?: Partial<TrustCheckTokens>): TrustCheckTokens {
  return { ...TRUST_CHECK_BASE_TOKENS, ...TRUST_CHECK_SIZES[size], ...overrides };
}

export function trustCheckTokensToStyle(t: Partial<TrustCheckTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdtc-radius": px(t.radius),
    "--fdtc-pad": px(t.padding),
    "--fdtc-font": px(t.fontSize),
    "--fdtc-print": px(t.printSize),
    "--fdtc-bg": t.background,
    "--fdtc-surface": t.surface,
    "--fdtc-border": t.borderColor,
    "--fdtc-text": t.textColor,
    "--fdtc-muted": t.mutedColor,
    "--fdtc-accent": t.accent,
    "--fdtc-ok": t.okColor,
    "--fdtc-alert": t.alertColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const CELLS = 36;
const cellsOf = (hex: string) => Array.from({ length: CELLS }, (_, i) => parseInt(hex[i % hex.length] ?? "0", 16) || 0);
const shortHex = (hex: string) => `${hex.slice(0, 6)}…${hex.slice(-4)}`;
const ago = (minutes: number) => (minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.floor(minutes / 60)} h ago` : `${Math.floor(minutes / 1440)} d ago`);

/** The build's hex string drawn as a 6 × 6 pattern, so a changed build looks different at a glance. */
function Print({ hex, against, label }: { hex: string; against?: string; label: string }) {
  const other = against ? cellsOf(against) : null;
  return (
    <figure className="fdtc-print">
      <span className="fdtc-cells" aria-hidden>
        {cellsOf(hex).map((v, i) => (
          <i key={i} data-differs={(other && other[i] !== v) || undefined} style={{ "--v": v / 15, "--i": i } as CSSProperties} />
        ))}
      </span>
      <figcaption>
        {label}
        <code title={hex}>{shortHex(hex)}</code>
      </figcaption>
    </figure>
  );
}

export function TrustCheck({ attestation, layers, title = "Encryption and attestation", now, onCheck, variant = "card", size = "md", status = "ready", tokens, className }: TrustCheckProps) {
  const uid = useId();
  const [fresh, setFresh] = useState<Attestation | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [openLayer, setOpenLayer] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const root = {
    className: className ? `fdtc ${className}` : "fdtc",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: trustCheckTokensToStyle(resolveTrustCheckTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdtc-skeleton">
          <span />
          {variant !== "badge" && (
            <>
              <span />
              <span />
            </>
          )}
        </div>
      </div>
    );
  }

  const report = fresh ?? attestation;
  const checking = busy || status === "checking";
  const age = Math.max(0, Math.round((Date.parse(now) - Date.parse(report.checkedAt)) / 60_000));
  const matches = report.approved === report.running;
  const expired = age > report.validMinutes;
  const verdict = checking ? "checking" : !matches ? "mismatch" : expired ? "expired" : "ok";
  const headline = {
    checking: "Asking the machine to prove itself",
    mismatch: "This is not the build you approved",
    expired: "The last check has run out",
    ok: "Running the build you approved",
  }[verdict];
  const off = layers.filter((l) => !l.on).length;
  const alarmed = verdict === "mismatch" || verdict === "expired" || off > 0;

  const check = async () => {
    if (!onCheck || checking) return;
    setBusy(true);
    setFailed(false);
    try {
      setFresh(await onCheck());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const layerRows = (
    <ul className="fdtc-layers">
      {layers.map((l) => {
        const open = openLayer === l.id;
        const Icon = l.on ? Lock : LockOpen;
        return (
          <li key={l.id} data-on={l.on || undefined}>
            <button type="button" aria-expanded={open} aria-controls={`${uid}-${l.id}`} onClick={() => setOpenLayer(open ? null : l.id)}>
              <Icon aria-hidden />
              <strong>{l.label}</strong>
              <span>{l.on ? "Encrypted" : "Not encrypted"}</span>
              <ChevronDown className="fdtc-chev" aria-hidden />
            </button>
            {open && (
              <div className="fdtc-layer" id={`${uid}-${l.id}`}>
                {l.note && <p>{l.note}</p>}
                <dl>
                  <div>
                    <dt>Method</dt>
                    <dd>{l.method}</dd>
                  </div>
                  <div>
                    <dt>Key held by</dt>
                    <dd>{l.keyHolder}</dd>
                  </div>
                </dl>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const when = failed
    ? "The machine did not answer. The last result is still shown."
    : checking
      ? "This takes a few seconds."
      : `Checked ${ago(age)}${expired ? `, good for ${report.validMinutes} min only` : ""}. Signed by ${report.signedBy}.`;

  const body = (
    <>
      <div className="fdtc-verdict" data-verdict={verdict}>
        {verdict === "ok" || verdict === "checking" ? <ShieldCheck aria-hidden /> : <ShieldAlert aria-hidden />}
        <div role="status">
          <strong>{headline}</strong>
          <p>{when}</p>
        </div>
        {onCheck && (
          <button type="button" className="fdtc-check" onClick={check} disabled={checking} aria-label="Check again" title="Check again">
            <RefreshCw data-busy={checking || undefined} aria-hidden />
          </button>
        )}
      </div>
      {variant !== "rows" && (
        <div className="fdtc-prints" data-verdict={verdict}>
          <Print hex={report.approved} label="You approved" />
          <span className="fdtc-sign" aria-hidden>
            {checking ? "…" : matches ? "=" : "≠"}
          </span>
          <Print hex={report.running} against={checking ? undefined : report.approved} label="Running now" />
        </div>
      )}
      {layerRows}
    </>
  );

  if (variant === "badge") {
    const Icon = alarmed ? ShieldAlert : ShieldCheck;
    return (
      <div {...root}>
        <button type="button" className="fdtc-badge" data-alarmed={alarmed || undefined} aria-expanded={expanded} aria-controls={`${uid}-body`} onClick={() => setExpanded(!expanded)}>
          <Icon aria-hidden />
          <strong>{verdict === "checking" ? "Checking" : verdict === "mismatch" ? "Build does not match" : verdict === "expired" ? "Check has run out" : off ? `${off} not encrypted` : "Verified and encrypted"}</strong>
          <ChevronDown className="fdtc-chev" aria-hidden />
        </button>
        {expanded && (
          <section className="fdtc-sheet" id={`${uid}-body`} aria-label={title}>
            {body}
          </section>
        )}
      </div>
    );
  }
  return (
    <section {...root} aria-label={title}>
      {variant === "rows" && <h3>{title}</h3>}
      {body}
    </section>
  );
}
