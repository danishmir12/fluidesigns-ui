"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { AgreementItem, AgreementLabel, AgreementMeterProps, AgreementMeterSize, AgreementMeterTokens, AgreementMeterVariant, AgreementPerson } from "./types";
import "./agreement-meter.css";

export const AGREEMENT_METER_BASE_TOKENS: AgreementMeterTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  barHeight: 40,
  cellRadius: 2,
  pictureWidth: 276,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  agreeColor: "#a5d8b0",
  differColor: "#f6a273",
};

export const AGREEMENT_METER_SIZES: Record<AgreementMeterSize, Partial<AgreementMeterTokens>> = {
  sm: { padding: 14, fontSize: 12, barHeight: 34, pictureWidth: 248 },
  md: { padding: 18, fontSize: 13, barHeight: 40, pictureWidth: 276 },
  lg: { padding: 22, fontSize: 14.5, barHeight: 48, pictureWidth: 300 },
};

export const AGREEMENT_METER_VARIANTS: Record<AgreementMeterVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The meter, with the picked item under it" },
  compact: { label: "Compact", description: "The meter alone, for a side panel" },
  badge: { label: "Badge", description: "One pill for headers and table rows" },
};

export function resolveAgreementMeterTokens(size: AgreementMeterSize = "md", overrides?: Partial<AgreementMeterTokens>): AgreementMeterTokens {
  return { ...AGREEMENT_METER_BASE_TOKENS, ...AGREEMENT_METER_SIZES[size], ...overrides };
}

export function agreementMeterTokensToStyle(t: Partial<AgreementMeterTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdam-radius": px(t.radius),
    "--fdam-pad": px(t.padding),
    "--fdam-font": px(t.fontSize),
    "--fdam-bar": px(t.barHeight),
    "--fdam-cell-radius": px(t.cellRadius),
    "--fdam-picture": px(t.pictureWidth),
    "--fdam-bg": t.background,
    "--fdam-border": t.borderColor,
    "--fdam-text": t.textColor,
    "--fdam-muted": t.mutedColor,
    "--fdam-primary": t.primaryColor,
    "--fdam-on-primary": t.primaryTextColor,
    "--fdam-agree": t.agreeColor,
    "--fdam-differ": t.differColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Fleiss' kappa over the items everybody answered. Null when it can't be worked out. */
export function fleissKappa(items: AgreementItem[], people: AgreementPerson[]): number | null {
  const n = people.length;
  const full = items.filter((i) => people.every((p) => i.votes[p.id] !== undefined));
  if (n < 2 || !full.length) return null;
  const totals: Record<string, number> = {};
  let observed = 0;
  for (const item of full) {
    const counts: Record<string, number> = {};
    for (const p of people) counts[item.votes[p.id]] = (counts[item.votes[p.id]] ?? 0) + 1;
    for (const [label, c] of Object.entries(counts)) {
      totals[label] = (totals[label] ?? 0) + c;
      observed += (c * (c - 1)) / (n * (n - 1));
    }
  }
  observed /= full.length;
  const chance = Object.values(totals).reduce((sum, c) => sum + (c / (full.length * n)) ** 2, 0);
  return chance >= 1 ? null : (observed - chance) / (1 - chance);
}

/** "4.2 seconds", "152 seconds", or minutes once there are more than ten. */
function lengthOf(seconds: number): string {
  const s = seconds < 10 ? Math.round(seconds * 10) / 10 : Math.round(seconds);
  if (s <= 600) return `${s} ${s === 1 ? "second" : "seconds"}`;
  return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`;
}

/** White on a dark label, dark on a light one. */
const inkOn = (color: string) => {
  const hex = /^#([\da-f]{6})$/i.exec(color)?.[1];
  if (!hex) return undefined;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128 ? "#ffffff" : undefined;
};

function Face({ person }: { person: AgreementPerson }) {
  // Plain <img>: the library stays framework-free.
  // eslint-disable-next-line @next/next/no-img-element
  return person.avatarUrl ? <img className="fdam-face" src={person.avatarUrl} alt="" /> : <span className="fdam-face">{person.name.slice(0, 1)}</span>;
}

export function AgreementMeter({
  items,
  people,
  labels,
  noun = ["item", "items"],
  target,
  showKappa = false,
  selectedId,
  defaultSelectedId,
  onSelect,
  onSettle,
  onOpen,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AgreementMeterProps) {
  const t = resolveAgreementMeterTokens(size, tokens);
  const [own, setOwn] = useState(defaultSelectedId);

  const ready = status === "ready";
  // Agreed first, so the bar fills from the left. Otherwise in the order given.
  const list = items
    .filter((i) => Object.keys(i.votes).length > 1)
    .map((item) => ({ item, differ: new Set(Object.values(item.votes)).size > 1 }))
    .sort((a, b) => Number(a.differ) - Number(b.differ));
  const count = list.length;
  const agreed = list.filter((x) => !x.differ).length;
  const split = count - agreed;
  const timed = list.some((x) => x.item.seconds !== undefined);
  const secondsOf = (differ: boolean) => lengthOf(list.reduce((sum, x) => sum + (x.differ === differ ? (x.item.seconds ?? 0) : 0), 0));
  const share = count ? agreed / count : 0;
  // Rounded down, so it never claims a target that hasn't been met.
  const percent = `${Math.floor(share * 100 + 1e-9)}%`;
  const short = target === undefined ? 0 : Math.max(0, Math.ceil(target * count - 1e-9) - agreed);
  const kappa = showKappa ? fleissKappa(items, people) : null;

  const wanted = selectedId ?? own;
  const found = list.findIndex((x) => x.item.id === wanted);
  const at = found >= 0 ? found : split ? agreed : 0;
  const current = ready && variant === "full" ? list[at] : undefined;
  const labelOf = (id: string): AgreementLabel => labels.find((l) => l.id === id) ?? { id, name: id, color: "#dcdde1" };
  const first = (p: AgreementPerson) => p.name.split(" ")[0];
  const many = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`;

  const go = (i: number) => {
    const next = list[Math.min(count - 1, Math.max(0, i))];
    if (!next || next === current) return;
    setOwn(next.item.id);
    onSelect?.(next.item.id);
  };

  const classes = className ? `fdam ${className}` : "fdam";
  const root = { className: classes, "data-variant": variant, "data-size": size, "data-status": status, style: agreementMeterTokensToStyle(t) };
  const sentence = count ? `Everyone agrees on ${agreed} of ${many(count)}` : `No ${noun[1]} with two answers yet`;

  if (variant === "badge")
    return (
      <span {...root} role="img" aria-label={ready ? sentence : "Agreement, loading"} title={ready ? sentence : undefined}>
        <span className="fdam-mini">{ready && <span style={{ width: `${share * 100}%` }} />}</span>
        {ready ? count ? `${percent} agree` : "No answers" : <span className="fdam-wait" />}
      </span>
    );

  // The arrows step through what people differ on.
  const step = (by: 1 | -1) => {
    const next = at + by;
    if (at < agreed) go(by === 1 ? agreed : count - 1);
    else go(next >= count ? agreed : next < agreed ? count - 1 : next);
  };

  const live = ready && variant === "full" && count > 0;
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(Math.floor(((e.clientX - box.left) / box.width) * count));
  };
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  const said = current ? people.filter((p) => current.item.votes[p.id] !== undefined).map((p) => ({ person: p, label: labelOf(current.item.votes[p.id]) })) : [];

  return (
    <section {...root} aria-label="Agreement" aria-busy={!ready || undefined}>
      <header className="fdam-head">
        {ready ? (
          <>
            <p>
              <strong>{count ? `${percent} agreed, ${agreed} of ${many(count)}` : sentence}</strong>
              {count > 0 && target !== undefined && `Target is ${Math.round(target * 100)}%, ${short ? `${short} more ${short === 1 ? noun[0] : noun[1]} to go` : "reached"}`}
            </p>
            {kappa !== null && (
              <span className="fdam-kappa" title="Agreement beyond chance: 0 is what guessing gives, 1 is perfect">
                Fleiss’ κ <b>{kappa.toFixed(2)}</b>
              </span>
            )}
            {current && onSettle && at >= agreed && (
              <button type="button" className="fdam-btn" data-kind="primary" onClick={() => onSettle(current.item)}>
                Settle this {noun[0]}
              </button>
            )}
          </>
        ) : (
          <span className="fdam-wait" />
        )}
      </header>

      <div className="fdam-meter">
        <div
          className="fdam-bar"
          data-target={(ready && count > 0 && target !== undefined) || undefined}
          style={{ "--fdam-gap": count > 160 ? "0px" : count > 90 ? "1px" : "2px" } as CSSProperties}
          {...(live
            ? {
                role: "slider",
                tabIndex: 0,
                "aria-label": `All the ${noun[1]}`,
                "aria-valuemin": 1,
                "aria-valuemax": count,
                "aria-valuenow": at + 1,
                "aria-valuetext": current && `${current.item.name}${current.item.seconds === undefined ? "" : `, ${lengthOf(current.item.seconds)}`}: ${said.map((x) => `${first(x.person)} said ${x.label.name}`).join(", ")}`,
                onPointerDown: scrub,
                onPointerMove: scrub,
                onKeyDown: onKey,
              }
            : { role: "img", "aria-label": ready ? sentence : "Loading" })}
        >
          {ready && list.map(({ item, differ }, i) => <span key={item.id} data-differ={differ || undefined} data-on={(live && i === at) || undefined} />)}
          {ready && count > 0 && target !== undefined && (
            <i className="fdam-target" data-start={target < 0.4 || undefined} style={{ left: `${target * 100}%` }} aria-hidden>
              <span>Target {Math.round(target * 100)}%</span>
            </i>
          )}
        </div>
        {ready && count > 0 && (
          <p className="fdam-key">
            {agreed > 0 && (
              <span>
                {many(agreed)} agreed
                {timed && <small>{secondsOf(false)}</small>}
              </span>
            )}
            {split > 0 && (
              <span data-differ>
                {many(split)} not agreed
                {timed && <small>{secondsOf(true)}</small>}
              </span>
            )}
          </p>
        )}
      </div>

      {variant === "full" && (current || !ready) && (
        <div className="fdam-item">
          <div className="fdam-title">
            {current && (
              <>
                <b>
                  {current.item.name}
                  {current.item.seconds !== undefined && <small>{lengthOf(current.item.seconds)}</small>}
                </b>
                {split > 0 && (
                  <span className="fdam-steps">
                    <button type="button" onClick={() => step(-1)} aria-label="Previous one not agreed on" title="Previous">
                      <ChevronLeft aria-hidden />
                    </button>
                    <span>{at >= agreed ? `${at - agreed + 1} of ${split}` : "Agreed"}</span>
                    <button type="button" onClick={() => step(1)} aria-label="Next one not agreed on" title="Next">
                      <ChevronRight aria-hidden />
                    </button>
                  </span>
                )}
                {onOpen && (
                  <button type="button" className="fdam-btn" data-kind="link" onClick={() => onOpen(current.item)}>
                    Open {noun[0]}
                    <ArrowUpRight aria-hidden />
                  </button>
                )}
              </>
            )}
          </div>
          <div className="fdam-panels">
            {(current?.item.image || !ready) && (
              <span className="fdam-picture">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {current?.item.image && <img src={current.item.image} alt="" />}
              </span>
            )}
            <div className="fdam-said">
              <p aria-hidden>
                <span>Reviewer</span>
                <span>Marked</span>
              </p>
              <ul>
                {said.map(({ person, label }) => (
                  <li key={person.id}>
                    <Face person={person} />
                    {first(person)}
                    <span style={{ background: label.color, color: inkOn(label.color) }}>{label.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
