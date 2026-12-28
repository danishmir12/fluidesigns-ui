"use client";

import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AgreementItem, AgreementLabel, AgreementMeterProps, AgreementMeterSize, AgreementMeterTokens, AgreementMeterVariant, AgreementPerson } from "./types";
import "./agreement-meter.css";

export const AGREEMENT_METER_BASE_TOKENS: AgreementMeterTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 24,
  cellRadius: 2,
  pictureWidth: 212,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  agreeColor: "#a5d8b0",
  differColor: "#f0702c",
};

export const AGREEMENT_METER_SIZES: Record<AgreementMeterSize, Partial<AgreementMeterTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 20, pictureWidth: 176 },
  md: { padding: 18, fontSize: 13, rowHeight: 24, pictureWidth: 212 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 28, pictureWidth: 248 },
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
    "--fdam-row": px(t.rowHeight),
    "--fdam-cell-radius": px(t.cellRadius),
    "--fdam-picture": px(t.pictureWidth),
    "--fdam-bg": t.background,
    "--fdam-border": t.borderColor,
    "--fdam-text": t.textColor,
    "--fdam-muted": t.mutedColor,
    "--fdam-agree": t.agreeColor,
    "--fdam-differ": t.differColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Each answer given for an item with who gave it, the most common first. */
export function answersFor(item: AgreementItem): { label: string; people: string[] }[] {
  const out: { label: string; people: string[] }[] = [];
  for (const [person, label] of Object.entries(item.votes)) {
    const same = out.find((a) => a.label === label);
    if (same) same.people.push(person);
    else out.push({ label, people: [person] });
  }
  return out.sort((a, b) => b.people.length - a.people.length);
}

/** Who differs from the most common answer. On a tie there is none, so everybody does. */
export function whoDiffers(item: AgreementItem): string[] {
  const [first, second, ...rest] = answersFor(item);
  if (!second) return [];
  if (first.people.length === second.people.length) return Object.keys(item.votes);
  return [second, ...rest].flatMap((a) => a.people);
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

const listOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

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
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AgreementMeterProps) {
  const t = resolveAgreementMeterTokens(size, tokens);
  const [own, setOwn] = useState(defaultSelectedId);
  /** The person whose differences are picked out. */
  const [focus, setFocus] = useState<string | null>(null);

  const ready = status === "ready";
  // Agreed first, then grouped by who differs, so the meter fills from the left
  // and each person's differences sit together.
  const rank = (who: string[]) => (!who.length ? -1 : who.length === 1 ? people.findIndex((p) => p.id === who[0]) : people.length + who.length);
  const list = items
    .filter((i) => Object.keys(i.votes).length > 1)
    .map((item) => ({ item, who: whoDiffers(item) }))
    .sort((a, b) => rank(a.who) - rank(b.who));
  const count = list.length;
  const split = list.filter((x) => x.who.length > 0);
  const agreed = count - split.length;
  const share = count ? agreed / count : 0;
  // Rounded down, so it never claims a target that hasn't been met.
  const percent = `${Math.floor(share * 100 + 1e-9)}%`;
  const short = target === undefined ? 0 : Math.max(0, Math.ceil(target * count - 1e-9) - agreed);
  const kappa = showKappa ? fleissKappa(items, people) : null;

  const wanted = selectedId ?? own;
  const found = list.findIndex((x) => x.item.id === wanted);
  const at = found >= 0 ? found : split.length ? agreed : 0;
  const current = ready && variant === "full" ? list[at] : undefined;
  const labelOf = (id: string): AgreementLabel => labels.find((l) => l.id === id) ?? { id, name: id, color: "#dcdde1" };
  const personOf = (id: string) => people.find((p) => p.id === id) ?? { id, name: id };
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

  /* ------------------------------- Going through ------------------------------ */

  // The arrows step through what people differ on, or only what one person does.
  const stops = list.flatMap((x, i) => ((focus ? x.who.includes(focus) : x.who.length > 0) ? [i] : []));
  const stop = stops.indexOf(at);
  const step = (by: 1 | -1) => {
    const next = by === 1 ? stops.find((i) => i > at) : stops.findLast((i) => i < at);
    go(next ?? stops[by === 1 ? 0 : stops.length - 1]);
  };
  const pickPerson = (id: string) => {
    const next = focus === id ? null : id;
    setFocus(next);
    const mine = list.findIndex((x) => next && x.who.includes(next));
    if (mine >= 0) go(mine);
  };

  const live = ready && variant === "full" && count > 0;
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setFocus(null);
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

  const answers = current ? answersFor(current.item) : [];
  const said = answers.map((a) => `${labelOf(a.label).name} by ${listOf(a.people.map((id) => first(personOf(id))))}`).join(", ");

  return (
    <section {...root} data-focus={focus !== null || undefined} aria-label="Agreement" aria-busy={!ready || undefined}>
      <header className="fdam-head">
        {ready ? (
          <>
            {count > 0 && <strong>{percent}</strong>}
            <p>
              {sentence}
              {count > 0 && target !== undefined && <span>{short ? `${short} more to reach the target` : "Target reached"}</span>}
            </p>
            {kappa !== null && (
              <span className="fdam-kappa" title="Agreement beyond chance: 0 is what guessing gives, 1 is perfect">
                Fleiss’ κ <b>{kappa.toFixed(2)}</b>
              </span>
            )}
          </>
        ) : (
          <span className="fdam-wait" />
        )}
      </header>

      <div className="fdam-meter" data-target={(ready && count > 0 && target !== undefined) || undefined}>
        <div className="fdam-names">
          {people.map((p) => {
            const n = split.filter((x) => x.who.includes(p.id)).length;
            const inside = (
              <>
                <Face person={p} />
                <span className="fdam-first">{first(p)}</span>
              </>
            );
            return live && n > 0 ? (
              <button key={p.id} type="button" aria-pressed={focus === p.id} aria-label={`${p.name} differs on ${many(n)}`} title={focus === p.id ? "Show everyone" : `Show what ${first(p)} differs on`} onClick={() => pickPerson(p.id)}>
                {inside}
              </button>
            ) : (
              <span key={p.id}>{inside}</span>
            );
          })}
        </div>

        <div
          className="fdam-field"
          style={{ "--fdam-gap": count > 160 ? "0px" : count > 90 ? "1px" : "2px" } as CSSProperties}
          {...(live
            ? {
                role: "slider",
                tabIndex: 0,
                "aria-label": `Every one of the ${noun[1]}`,
                "aria-valuemin": 1,
                "aria-valuemax": count,
                "aria-valuenow": at + 1,
                "aria-valuetext": current && `${current.item.name}: ${said}`,
                onPointerDown: scrub,
                onPointerMove: scrub,
                onKeyDown: onKey,
              }
            : { role: "img", "aria-label": ready ? sentence : "Loading" })}
        >
          {ready && count > 0 ? (
            list.map(({ item, who }, i) => (
              <span key={item.id} className="fdam-col" data-on={(live && i === at) || undefined}>
                {people.map((p) => (
                  <i
                    key={p.id}
                    data-said={item.votes[p.id] === undefined ? "nothing" : !who.length ? "same" : who.includes(p.id) ? "differs" : "most"}
                    data-dim={(focus !== null && focus !== p.id) || undefined}
                  />
                ))}
              </span>
            ))
          ) : (
            <span className="fdam-blank">{people.map((p) => <i key={p.id} />)}</span>
          )}
          {ready && count > 0 && target !== undefined && (
            <span className="fdam-target" style={{ left: `${target * 100}%` }}>
              <span>Target {Math.round(target * 100)}%</span>
            </span>
          )}
        </div>

        <div className="fdam-counts" aria-hidden>
          {people.map((p) => {
            const n = split.filter((x) => x.who.includes(p.id)).length;
            return (
              <span key={p.id} data-dim={(focus !== null && focus !== p.id) || undefined}>
                {ready && count > 0 && (n ? <><span>differs on </span>{n}</> : <span>always agrees</span>)}
              </span>
            );
          })}
        </div>
      </div>

      {variant === "full" && (current || !ready) && (
        <div className="fdam-item">
          {(current?.item.image || !ready) && (
            <span className="fdam-picture">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {current?.item.image && <img src={current.item.image} alt="" />}
            </span>
          )}
          {current && (
            <div className="fdam-said">
              <div className="fdam-title">
                <b>{current.item.name}</b>
                {stops.length > 0 && (
                  <span className="fdam-steps">
                    <span>
                      {stop >= 0 ? `${stop + 1} of ` : ""}
                      {stops.length} {focus ? `where ${first(personOf(focus))} differs` : "to talk through"}
                    </span>
                    <button type="button" onClick={() => step(-1)} aria-label="Previous one people differ on" title="Previous">
                      <ChevronLeft aria-hidden />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-label="Next one people differ on" title="Next">
                      <ChevronRight aria-hidden />
                    </button>
                  </span>
                )}
              </div>
              <ul>
                {answers.map((a) => (
                  <li key={a.label}>
                    <i style={{ background: labelOf(a.label).color }} />
                    {labelOf(a.label).name}
                    <span className="fdam-faces" title={listOf(a.people.map((id) => personOf(id).name))}>
                      {a.people.map((id) => (
                        <Face key={id} person={personOf(id)} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
