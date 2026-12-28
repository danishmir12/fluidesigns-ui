"use client";

import { useId, useState, type CSSProperties } from "react";
import { ArrowUpRight, Check, ChevronDown, Lock } from "lucide-react";
import type { Certification, CertificationShelfProps, CertificationShelfSize, CertificationShelfTokens, CertificationShelfVariant } from "./types";
import "./certification-shelf.css";

export const CERTIFICATION_SHELF_BASE_TOKENS: CertificationShelfTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  sealSize: 46,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  warnColor: "#96590c",
  dangerColor: "#b83a34",
};

export const CERTIFICATION_SHELF_SIZES: Record<CertificationShelfSize, Partial<CertificationShelfTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, sealSize: 40 },
  md: { fontSize: 13, padding: 18, radius: 14, sealSize: 46 },
  lg: { fontSize: 14, padding: 24, radius: 16, sealSize: 56 },
};

export const CERTIFICATION_SHELF_VARIANTS: Record<CertificationShelfVariant, { label: string; description: string }> = {
  timeline: { label: "Timeline", description: "Audit periods on one axis, gaps included" },
  seals: { label: "Seals", description: "A card per certificate" },
  row: { label: "Row", description: "Only the seals, for a footer or header" },
};

export function resolveCertificationShelfTokens(size: CertificationShelfSize = "md", overrides?: Partial<CertificationShelfTokens>): CertificationShelfTokens {
  return { ...CERTIFICATION_SHELF_BASE_TOKENS, ...CERTIFICATION_SHELF_SIZES[size], ...overrides };
}

export function certificationShelfTokensToStyle(t: Partial<CertificationShelfTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdcs-radius": px(t.radius),
    "--fdcs-pad": px(t.padding),
    "--fdcs-font": px(t.fontSize),
    "--fdcs-seal": px(t.sealSize),
    "--fdcs-bg": t.background,
    "--fdcs-surface": t.surface,
    "--fdcs-border": t.borderColor,
    "--fdcs-text": t.textColor,
    "--fdcs-muted": t.mutedColor,
    "--fdcs-accent": t.accent,
    "--fdcs-warn": t.warnColor,
    "--fdcs-danger": t.dangerColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateText = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

type State = "valid" | "ending" | "expired" | "planned";
const stateOf = (c: Certification, now: number, warnDays: number): State => {
  if (Date.parse(c.current.from) > now) return "planned";
  const left = (Date.parse(c.current.to) - now) / DAY;
  return left < 0 ? "expired" : left <= warnDays ? "ending" : "valid";
};

/** A scalloped edge; the number of scallops comes from the name, so each seal has its own outline. */
function scallops(name: string) {
  let sum = 0;
  for (const c of name) sum += c.charCodeAt(0);
  const n = 11 + (sum % 8);
  const point = (i: number, r: number) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return `${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`;
  };
  let d = `M${point(0, 44)}`;
  for (let i = 0; i < n; i++) d += `Q${point(i + 0.5, 54)} ${point(i + 1, 44)}`;
  return `${d}Z`;
}

function Seal({ c, state }: { c: Certification; state: State }) {
  const words = c.short.split(" ");
  const longest = Math.max(...words.map((w) => w.length));
  const font = Math.min(24, 82 / longest);
  return (
    <svg className="fdcs-seal" data-state={state} viewBox="0 0 100 100" aria-hidden>
      <path d={scallops(c.name)} />
      <circle cx={50} cy={50} r={36.5} />
      {words.map((w, i) => (
        <text key={i} x={50} y={50 + (i - (words.length - 1) / 2) * font * 0.98} fontSize={font} textAnchor="middle" dominantBaseline="central">
          {w}
        </text>
      ))}
    </svg>
  );
}

export function CertificationShelf({
  certifications,
  asOf,
  title = "Certifications",
  warnDays = 60,
  onRequest,
  defaultOpenId,
  variant = "timeline",
  size = "md",
  status = "ready",
  tokens,
  className,
}: CertificationShelfProps) {
  const uid = useId();
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
  const [asked, setAsked] = useState<Record<string, "asking" | "sent" | "failed">>({});

  const root = {
    className: className ? `fdcs ${className}` : "fdcs",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: certificationShelfTokensToStyle(resolveCertificationShelfTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdcs-skeleton">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} />
          ))}
        </div>
      </div>
    );
  }

  const now = Date.parse(asOf);
  const states = Object.fromEntries(certifications.map((c) => [c.id, stateOf(c, now, warnDays)]));
  const inForce = certifications.filter((c) => states[c.id] === "valid" || states[c.id] === "ending").length;
  const sentence = (c: Certification) => {
    const s = states[c.id];
    if (s === "planned") return `Audit starts ${dateText(c.current.from)}`;
    if (s === "expired") return `Ended ${dateText(c.current.to)}`;
    if (s === "ending") {
      const days = Math.round((Date.parse(c.current.to) - now) / DAY);
      return days === 0 ? "Ends today" : `Ends in ${days} ${days === 1 ? "day" : "days"}`;
    }
    return `Valid to ${dateText(c.current.to)}`;
  };
  const toggle = (id: string) => setOpenId(openId === id ? null : id);
  const ask = async (c: Certification) => {
    setAsked((a) => ({ ...a, [c.id]: "asking" }));
    try {
      await onRequest!(c);
      setAsked((a) => ({ ...a, [c.id]: "sent" }));
    } catch {
      setAsked((a) => ({ ...a, [c.id]: "failed" }));
    }
  };

  const detail = (c: Certification) => (
    <div className="fdcs-detail" id={`${uid}-${c.id}`}>
      <p>{c.about}</p>
      <dl>
        <div>
          <dt>Covers</dt>
          <dd>{c.scope}</dd>
        </div>
        <div>
          <dt>Auditor</dt>
          <dd>{c.auditor}</dd>
        </div>
        <div>
          <dt>Period</dt>
          <dd>
            {dateText(c.current.from)} to {dateText(c.current.to)}
          </dd>
        </div>
      </dl>
      {states[c.id] !== "planned" &&
        (c.url ? (
          <a className="fdcs-btn" href={c.url} target="_blank" rel="noreferrer">
            Open certificate
            <ArrowUpRight aria-hidden />
          </a>
        ) : (
          onRequest && (
            <div className="fdcs-ask">
              <button type="button" className="fdcs-btn" disabled={asked[c.id] === "asking" || asked[c.id] === "sent"} onClick={() => ask(c)}>
                {asked[c.id] === "sent" ? <Check aria-hidden /> : <Lock aria-hidden />}
                {asked[c.id] === "sent" ? "Asked for" : asked[c.id] === "asking" ? "Asking" : "Ask for the report"}
              </button>
              <span role="status">{asked[c.id] === "sent" ? "It arrives by email once an NDA is signed." : asked[c.id] === "failed" ? "That did not go through. Try again." : ""}</span>
            </div>
          )
        ))}
    </div>
  );

  if (variant === "row") {
    const open = certifications.find((c) => c.id === openId);
    return (
      <section {...root} aria-label={title}>
        <div className="fdcs-row">
          {certifications.map((c) => (
            <button key={c.id} type="button" aria-expanded={openId === c.id} aria-controls={openId === c.id ? `${uid}-${c.id}` : undefined} aria-label={`${c.name}. ${sentence(c)}`} title={`${c.name}. ${sentence(c)}`} onClick={() => toggle(c.id)}>
              <Seal c={c} state={states[c.id]} />
            </button>
          ))}
        </div>
        {open && (
          <div className="fdcs-open">
            <strong>{open.name}</strong>
            <span data-state={states[open.id]}>{sentence(open)}</span>
            {detail(open)}
          </div>
        )}
      </section>
    );
  }

  // One axis for every period, padded to whole years.
  const periods = certifications.flatMap((c) => [...(c.earlier ?? []), c.current]);
  const firstYear = new Date(Math.min(now, ...periods.map((p) => Date.parse(p.from)))).getUTCFullYear();
  const lastYear = new Date(Math.max(now, ...periods.map((p) => Date.parse(p.to)))).getUTCFullYear();
  const start = Date.UTC(firstYear, 0, 1);
  const span = Date.UTC(lastYear + 1, 0, 1) - start;
  const pos = (iso: string) => ((Date.parse(iso) - start) / span) * 100;
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
  const crowded = years.length > 6;

  return (
    <section {...root} aria-label={title}>
      <header className="fdcs-head">
        <h3>{title}</h3>
        <p>
          {inForce} of {certifications.length} in force
        </p>
      </header>
      {variant === "timeline" && (
        <div className="fdcs-axis" aria-hidden>
          <div>
            {years.map((y, i) =>
              (crowded && i % 2) || Math.abs(pos(`${y}-01-01`) + 3 - pos(asOf)) < 11 ? null : (
                <span key={y} style={{ left: `${pos(`${y}-01-01`)}%` }}>
                  {y}
                </span>
              ),
            )}
            <span data-today style={{ left: `${pos(asOf)}%` }}>
              Today
            </span>
          </div>
        </div>
      )}
      <ul className="fdcs-list">
        {certifications.map((c) => {
          const state = states[c.id];
          const open = openId === c.id;
          return (
            <li key={c.id} data-state={state} data-open={open || undefined}>
              <button type="button" className="fdcs-item" aria-expanded={open} aria-controls={open ? `${uid}-${c.id}` : undefined} onClick={() => toggle(c.id)}>
                <Seal c={c} state={state} />
                <span className="fdcs-name">
                  <strong>{c.name}</strong>
                  <span data-state={state}>{sentence(c)}</span>
                </span>
                {variant === "timeline" && (
                  <span className="fdcs-track" aria-hidden>
                    {years.slice(1).map((y) => (
                      <i key={y} data-year style={{ left: `${pos(`${y}-01-01`)}%` }} />
                    ))}
                    {(c.earlier ?? []).map((p) => (
                      <i key={p.from} data-earlier title={`${dateText(p.from)} to ${dateText(p.to)}`} style={{ left: `${pos(p.from)}%`, width: `${pos(p.to) - pos(p.from)}%` }} />
                    ))}
                    <i data-current title={`${dateText(c.current.from)} to ${dateText(c.current.to)}`} style={{ left: `${pos(c.current.from)}%`, width: `${pos(c.current.to) - pos(c.current.from)}%` }} />
                    <i data-today style={{ left: `${pos(asOf)}%` }} />
                  </span>
                )}
                <ChevronDown className="fdcs-chev" aria-hidden />
              </button>
              {open && detail(c)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
