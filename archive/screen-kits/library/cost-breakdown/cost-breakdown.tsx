"use client";

import { useId, useState, type CSSProperties } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import type { CostBreakdownProps, CostBreakdownSize, CostBreakdownTokens, CostBreakdownVariant, CostItem } from "./types";
import "./cost-breakdown.css";

export const COST_BREAKDOWN_BASE_TOKENS: CostBreakdownTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  ribbonHeight: 64,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e5e7ef",
  textColor: "#1a1d2b",
  mutedColor: "#686e82",
  accent: "#3b5bd9",
  series1: "#3b5bd9",
  series2: "#e8734a",
  series3: "#1c9c86",
  series4: "#d99a1c",
  series5: "#8a5fd0",
};

export const COST_BREAKDOWN_SIZES: Record<CostBreakdownSize, Partial<CostBreakdownTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, ribbonHeight: 46 },
  md: { fontSize: 13, padding: 18, radius: 14, ribbonHeight: 64 },
  lg: { fontSize: 14, padding: 24, radius: 16, ribbonHeight: 84 },
};

export const COST_BREAKDOWN_VARIANTS: Record<CostBreakdownVariant, { label: string; description: string }> = {
  ribbon: { label: "Ribbon", description: "Share of requests flowing into share of cost" },
  bars: { label: "Bars", description: "A ranked list, for narrow panels" },
  receipt: { label: "Receipt", description: "An itemised bill" },
};

export function resolveCostBreakdownTokens(size: CostBreakdownSize = "md", overrides?: Partial<CostBreakdownTokens>): CostBreakdownTokens {
  return { ...COST_BREAKDOWN_BASE_TOKENS, ...COST_BREAKDOWN_SIZES[size], ...overrides };
}

export function costBreakdownTokensToStyle(t: Partial<CostBreakdownTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fducb-radius": px(t.radius),
    "--fducb-pad": px(t.padding),
    "--fducb-font": px(t.fontSize),
    "--fducb-ribbon-h": px(t.ribbonHeight),
    "--fducb-bg": t.background,
    "--fducb-surface": t.surface,
    "--fducb-border": t.borderColor,
    "--fducb-text": t.textColor,
    "--fducb-muted": t.mutedColor,
    "--fducb-accent": t.accent,
    "--fducb-s1": t.series1,
    "--fducb-s2": t.series2,
    "--fducb-s3": t.series3,
    "--fducb-s4": t.series4,
    "--fducb-s5": t.series5,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const share = (n: number) => (n > 0 && n < 0.01 ? "<1%" : `${Math.round(n * 100)}%`);
const count = (n: number) => new Intl.NumberFormat("en-US").format(n);
const compact = (n: number) => {
  const [by, unit] = n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
  return `${Number((n / by).toFixed(1))}${unit}`;
};
const sum = (items: CostItem[], key: "cost" | "requests") => items.reduce((a, i) => a + i[key], 0) || 1;

export function CostBreakdown({
  groups,
  defaultGroupId,
  defaultOpenId,
  onGroupChange,
  onSelect,
  title = "Where it goes",
  period,
  previousLabel = "last month",
  currency = "USD",
  showTakeaway = true,
  variant = "ribbon",
  size = "md",
  status = "ready",
  tokens,
  className,
}: CostBreakdownProps) {
  const t = resolveCostBreakdownTokens(size, tokens);
  const uid = useId();
  const [groupId, setGroupId] = useState(defaultGroupId ?? groups[0]?.id);
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const format = (n: number, digits: number) => new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const money = (n: number) => format(n, 0);
  /** Price of one request: enough digits to tell cheap models apart. */
  const unit = (i: CostItem) => {
    const price = i.requests ? i.cost / i.requests : 0;
    return format(price, price >= 0.1 ? 2 : price >= 0.01 ? 3 : 4);
  };
  const root = {
    className: className ? `fducb ${className}` : "fducb",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: costBreakdownTokensToStyle(t),
  };

  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  if (status === "loading" || !group) {
    return (
      <div {...root} aria-busy={status === "loading"} aria-label={title}>
        <div className="fducb-head">
          <h3>{title}</h3>
        </div>
        {status === "loading" ? (
          <div className="fducb-skeleton">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} />
            ))}
          </div>
        ) : (
          <p className="fducb-empty">Nothing has been spent yet. The first request will show up here.</p>
        )}
      </div>
    );
  }

  // Colour belongs to the item, not to its rank.
  const colorOf = (i: CostItem) => i.color ?? `var(--fducb-s${(group.items.indexOf(i) % 5) + 1})`;
  const items = [...group.items].sort((a, b) => b.cost - a.cost);
  const cost = sum(items, "cost");
  const requests = sum(items, "requests");
  const before = items.every((i) => i.previous !== undefined) ? items.reduce((a, i) => a + (i.previous ?? 0), 0) : null;
  const active = hoverId ?? openId;

  const pickGroup = (id: string) => {
    if (openId) onSelect?.(null, group);
    setGroupId(id);
    setOpenId(null);
    setHoverId(null);
    onGroupChange?.(id);
  };
  const toggle = (i: CostItem) => {
    const next = openId === i.id ? null : i.id;
    setOpenId(next);
    onSelect?.(next ? i : null, group);
  };

  const heavy = [...items].sort((a, b) => b.cost / cost - b.requests / requests - (a.cost / cost - a.requests / requests))[0];
  const takeaway = showTakeaway && heavy && heavy.cost / cost - heavy.requests / requests > 0.1 && (
    <p className="fducb-takeaway">
      <strong>{heavy.name}</strong> is {share(heavy.requests / requests)} of requests and <strong>{share(heavy.cost / cost)} of the cost</strong>.
    </p>
  );

  const change = (i: CostItem) => {
    if (i.previous === undefined) return <span className="fducb-change" />;
    if (i.previous === 0) return <span className="fducb-change">New</span>;
    const d = i.cost / i.previous - 1;
    const flat = Math.abs(d) < 0.005;
    const Icon = d > 0 ? ArrowUpRight : ArrowDownRight;
    return (
      <span className="fducb-change" data-up={d >= 0.25 || undefined} title={`${money(i.previous)} in ${previousLabel}`}>
        {!flat && <Icon aria-label={d > 0 ? "Up" : "Down"} />}
        {flat ? "Same" : `${Math.abs(Math.round(d * 100))}%`}
      </span>
    );
  };
  const parts = (i: CostItem) => {
    const all = [...(i.parts ?? [])].sort((a, b) => b.cost - a.cost);
    return (
      <div className="fducb-parts" id={`${uid}-${i.id}`} style={{ "--c": colorOf(i) } as CSSProperties}>
        <ul>
          {all.map((p) => (
            <li key={p.label}>
              <span>{p.label}</span>
              <i aria-hidden>
                <b style={{ width: `${(p.cost / i.cost) * 100}%` }} />
              </i>
              <span>{money(p.cost)}</span>
            </li>
          ))}
        </ul>
        <p>
          {unit(i)} a request, over {count(i.requests)} requests
        </p>
      </div>
    );
  };

  const head = (
    <header className="fducb-head">
      <div>
        <h3>{title}</h3>
        {period && <p>{period}</p>}
      </div>
      {groups.length > 1 && (
        <div className="fducb-tabs" role="group" aria-label="Split by">
          {groups.map((g) => (
            <button key={g.id} type="button" aria-pressed={g.id === group.id} onClick={() => pickGroup(g.id)}>
              {g.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );

  if (variant === "receipt") {
    return (
      <section {...root} aria-label={title}>
        <div className="fducb-paper">
          {head}
          <ul className="fducb-lines">
            {items.map((i) => {
              const open = openId === i.id;
              return (
                <li key={i.id} data-open={open || undefined}>
                  <button type="button" aria-expanded={open} aria-controls={`${uid}-${i.id}`} onClick={() => toggle(i)}>
                    <span className="fducb-line">
                      <span>{i.name}</span>
                      <i aria-hidden />
                      <span>{format(i.cost, 2)}</span>
                    </span>
                    <small>
                      {count(i.requests)} × {unit(i)}
                    </small>
                  </button>
                  {open && (
                    <ul className="fducb-sub" id={`${uid}-${i.id}`}>
                      {[...(i.parts ?? [])]
                        .sort((a, b) => b.cost - a.cost)
                        .map((p) => (
                          <li key={p.label} className="fducb-line">
                            <span>{p.label}</span>
                            <i aria-hidden />
                            <span>{format(p.cost, 2)}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="fducb-total">
            <p className="fducb-line">
              <strong>Total</strong>
              <strong>{format(cost, 2)}</strong>
            </p>
            {before !== null && (
              <p className="fducb-line">
                <span>Same days, {previousLabel}</span>
                <span>{format(before, 2)}</span>
              </p>
            )}
          </div>
          {/* The barcode is the split itself: one band per item, as wide as its share, inked lighter down the list. */}
          <div className="fducb-barcode" aria-hidden>
            {items.map((i, k) => (
              <span key={i.id} style={{ flexGrow: i.cost / cost, "--ink": `${Math.max(1, 5 - k)}px` } as CSSProperties} data-dim={(active && active !== i.id) || undefined} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Left edge and width of each item in both bars, in percent.
  const spans = items.map((i, k) => {
    const left = (key: "cost" | "requests", total: number) => (items.slice(0, k).reduce((a, x) => a + x[key], 0) / total) * 100;
    return { item: i, r: [left("requests", requests), (i.requests / requests) * 100], c: [left("cost", cost), (i.cost / cost) * 100] };
  });
  const track = (key: "r" | "c", label: string, total: string) => (
    <>
      <p className="fducb-axis">
        <span>{label}</span>
        <span>{total}</span>
      </p>
      <div className="fducb-track">
        {spans.map((s) => (
          <span
            key={s.item.id}
            title={`${s.item.name}: ${share(s[key][1] / 100)}`}
            style={{ left: `${s[key][0]}%`, width: `${s[key][1]}%`, "--c": colorOf(s.item) } as CSSProperties}
            data-dim={(active && active !== s.item.id) || undefined}
            onPointerEnter={() => setHoverId(s.item.id)}
            onPointerLeave={() => setHoverId(null)}
            onClick={() => toggle(s.item)}
          >
            <i>
              <b>{share(s[key][1] / 100)}</b>
            </i>
          </span>
        ))}
      </div>
    </>
  );
  const top = Math.max(...items.map((i) => i.cost), 1);

  return (
    <section {...root} aria-label={title}>
      {head}
      {variant === "ribbon" && (
        <div className="fducb-flow">
          {track("r", "Requests", compact(requests))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {spans.map(({ item, r, c }) => (
              <path
                key={item.id}
                d={`M ${r[0]} 0 H ${r[0] + r[1]} C ${r[0] + r[1]} 55 ${c[0] + c[1]} 45 ${c[0] + c[1]} 100 H ${c[0]} C ${c[0]} 45 ${r[0]} 55 ${r[0]} 0 Z`}
                style={{ fill: colorOf(item) }}
                data-dim={(active && active !== item.id) || undefined}
                data-on={active === item.id || undefined}
                onPointerEnter={() => setHoverId(item.id)}
                onPointerLeave={() => setHoverId(null)}
                onClick={() => toggle(item)}
              />
            ))}
          </svg>
          <div className="fducb-flow-cost">{track("c", "Cost", money(cost))}</div>
        </div>
      )}
      {takeaway}
      <ul className="fducb-rows">
        {items.map((i) => {
          const open = openId === i.id;
          return (
            <li key={i.id} data-open={open || undefined} data-on={active === i.id || undefined} style={{ "--c": colorOf(i) } as CSSProperties}>
              <button type="button" className="fducb-row" aria-expanded={open} aria-controls={`${uid}-${i.id}`} onClick={() => toggle(i)} onPointerEnter={() => setHoverId(i.id)} onPointerLeave={() => setHoverId(null)}>
                <span className="fducb-swatch" aria-hidden />
                <span className="fducb-name">
                  <span>{i.name}</span>
                  {i.hint && <small>{i.hint}</small>}
                </span>
                {variant === "ribbon" && <span className="fducb-requests">{compact(i.requests)} requests</span>}
                {change(i)}
                <strong>{money(i.cost)}</strong>
                <ChevronDown aria-hidden />
                {variant === "bars" && (
                  <span className="fducb-bar" aria-hidden>
                    <i style={{ width: `${(i.cost / top) * 100}%` }} />
                  </span>
                )}
              </button>
              {open && parts(i)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
