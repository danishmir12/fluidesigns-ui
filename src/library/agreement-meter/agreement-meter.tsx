"use client";

import { useState, type CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown, Target } from "lucide-react";
import type { AgreementMeterProps, AgreementMeterSize, AgreementMeterTokens, AgreementMeterVariant } from "./types";
import "./agreement-meter.css";

export const AGREEMENT_METER_BASE_TOKENS: AgreementMeterTokens = {
  radius: 14,
  padding: 16,
  fontSize: 13,
  ringSize: 76,
  thickness: 8,
  background: "#ffffff",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  trackColor: "#eef0f3",
  goodColor: "#12805c",
  fairColor: "#c27a0e",
  lowColor: "#d1452f",
};

export const AGREEMENT_METER_SIZES: Record<AgreementMeterSize, Partial<AgreementMeterTokens>> = {
  sm: { padding: 12, fontSize: 12, ringSize: 56, thickness: 6 },
  md: { padding: 16, fontSize: 13, ringSize: 76, thickness: 8 },
  lg: { padding: 20, fontSize: 14, ringSize: 96, thickness: 10 },
};

export const AGREEMENT_METER_VARIANTS: Record<AgreementMeterVariant, { label: string; description: string }> = {
  ring: {
    label: "Ring",
    description: "Dial with the score inside, people beside it",
  },
  bar: {
    label: "Bar",
    description: "Big number over a bar with the target tick",
  },
  badge: { label: "Badge", description: "One pill for headers and table rows" },
};

export function resolveAgreementMeterTokens(size: AgreementMeterSize = "md", overrides?: Partial<AgreementMeterTokens>): AgreementMeterTokens {
  return {
    ...AGREEMENT_METER_BASE_TOKENS,
    ...AGREEMENT_METER_SIZES[size],
    ...overrides,
  };
}

export function agreementMeterTokensToStyle(t: Partial<AgreementMeterTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdam-radius": px(t.radius),
    "--fdam-pad": px(t.padding),
    "--fdam-font": px(t.fontSize),
    "--fdam-ring": px(t.ringSize),
    "--fdam-thick": px(t.thickness),
    "--fdam-bg": t.background,
    "--fdam-border": t.borderColor,
    "--fdam-text": t.textColor,
    "--fdam-muted": t.mutedColor,
    "--fdam-track": t.trackColor,
    "--fdam-good": t.goodColor,
    "--fdam-fair": t.fairColor,
    "--fdam-low": t.lowColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const pct = (v: number) => `${Math.round(Math.min(1, Math.max(0, v)) * 100)}%`;
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function AgreementMeter({
  value,
  label = "Agreement",
  caption,
  metric,
  target,
  delta,
  people,
  selectedPersonId,
  onSelectPerson,
  goodAt = 0.8,
  fairAt = 0.6,
  variant = "ring",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AgreementMeterProps) {
  const t = resolveAgreementMeterTokens(size, tokens);
  const [ownOpen, setOwnOpen] = useState<string | null>(null);
  const open = selectedPersonId !== undefined ? selectedPersonId : ownOpen;
  const toggle = (id: string) => {
    const next = open === id ? null : id;
    setOwnOpen(next);
    onSelectPerson?.(next);
  };
  const level = (v: number) => (v >= goodAt ? "good" : v >= fairAt ? "fair" : "low");
  const verdict = { good: "Strong", fair: "Fair", low: "Needs review" }[level(value)];
  const loading = status === "loading";
  const style = agreementMeterTokensToStyle(t);
  const classes = className ? `fdam ${className}` : "fdam";
  const name = `${label}: ${pct(value)}, ${verdict.toLowerCase()}`;

  if (variant === "badge")
    return (
      <span
        className={classes}
        data-variant="badge"
        data-size={size}
        data-level={level(value)}
        data-status={status}
        style={style}
        role="img"
        aria-label={loading ? `${label}: loading` : name}
      >
        <svg className="fdam-mini" viewBox="0 0 16 16" aria-hidden>
          <circle cx="8" cy="8" r="6" pathLength={100} className="fdam-ring-track" />
          {!loading && <circle cx="8" cy="8" r="6" pathLength={100} className="fdam-ring-value" strokeDasharray={`${value * 100} 100`} />}
        </svg>
        {loading ? <span className="fdam-skel" /> : <strong>{pct(value)}</strong>}
        <span className="fdam-badge-label">{label}</span>
      </span>
    );

  const Delta =
    delta === undefined || loading ? null : (
      <span className="fdam-delta" data-dir={delta >= 0 ? "up" : "down"}>
        {delta >= 0 ? <ArrowUpRight aria-hidden /> : <ArrowDownRight aria-hidden />}
        {delta >= 0 ? "+" : ""}
        {delta} pts
      </span>
    );

  const Score = (
    <div className="fdam-score">
      <div className="fdam-label">
        {label}
        {variant === "ring" && !loading && <span className="fdam-verdict">{verdict}</span>}
      </div>
      {loading
        ? variant !== "ring" && <span className="fdam-skel fdam-skel--num" />
        : variant !== "ring" && (
            <div className="fdam-value-row">
              <strong className="fdam-value">{pct(value)}</strong>
              <span className="fdam-verdict">{verdict}</span>
            </div>
          )}
      {caption && !loading && <p className="fdam-caption">{caption}</p>}
      {(metric || Delta || target !== undefined) && !loading && (
        <div className="fdam-meta">
          {metric && (
            <span className="fdam-metric">
              {metric.name} <b>{metric.value}</b>
            </span>
          )}
          {target !== undefined && (
            <span className="fdam-target-chip" data-met={value >= target || undefined}>
              <Target aria-hidden />
              {value >= target ? "Above" : "Below"} {pct(target)} target
            </span>
          )}
          {Delta}
        </div>
      )}
    </div>
  );

  return (
    <section
      className={classes}
      data-variant={variant}
      data-size={size}
      data-level={level(value)}
      data-status={status}
      style={style}
      aria-label={label}
      aria-busy={loading || undefined}
    >
      <div className="fdam-main">
        {variant === "ring" && (
          <div className="fdam-dial" role="img" aria-label={loading ? `${label}: loading` : name}>
            <svg viewBox="0 0 40 40" aria-hidden style={{ strokeWidth: (t.thickness * 40) / t.ringSize }}>
              <circle cx="20" cy="20" r="16" pathLength={100} className="fdam-ring-track" />
              {!loading && <circle cx="20" cy="20" r="16" pathLength={100} className="fdam-ring-value" strokeDasharray={`${value * 100} 100`} />}
              {target !== undefined && <line className="fdam-ring-target" x1="20" y1="1.5" x2="20" y2="7.5" transform={`rotate(${target * 360} 20 20)`} />}
            </svg>
            <span className="fdam-dial-text">{loading ? "" : pct(value)}</span>
          </div>
        )}
        {Score}
      </div>

      {variant === "bar" && (
        <div className="fdam-bar" role="img" aria-label={loading ? `${label}: loading` : name}>
          {!loading && <span className="fdam-bar-fill" style={{ width: pct(value) }} />}
          {target !== undefined && <span className="fdam-bar-target" style={{ left: pct(target) }} />}
        </div>
      )}

      {people && people.length > 0 && (
        <ul className="fdam-people">
          {people.map((p) => {
            const isOpen = open === p.id && !loading;
            const gap = target !== undefined ? Math.round((p.value - target) * 100) : null;
            return (
              <li key={p.id} data-level={level(p.value)} data-open={isOpen || undefined}>
                <button type="button" className="fdam-person-row" aria-expanded={isOpen} disabled={loading} onClick={() => toggle(p.id)}>
                  <span className="fdam-avatar" aria-hidden>
                    {/* Plain <img>: the library stays framework-free. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.avatarUrl ? <img src={p.avatarUrl} alt="" /> : initials(p.name)}
                  </span>
                  <span className="fdam-person">{p.name}</span>
                  <span className="fdam-person-bar" aria-hidden>
                    {!loading && <span style={{ width: pct(p.value) }} />}
                    {target !== undefined && <i style={{ left: pct(target) }} />}
                  </span>
                  <span className="fdam-person-value">{loading ? "–" : pct(p.value)}</span>
                  <ChevronDown className="fdam-person-chev" aria-hidden />
                </button>
                {isOpen && (
                  <div className="fdam-person-note">
                    {p.note && <span>{p.note}</span>}
                    {gap !== null && (
                      <span className="fdam-person-gap" data-met={gap >= 0 || undefined}>
                        {gap >= 0 ? `${gap} pts above target` : `${-gap} pts below target`}
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
