"use client";

import { useState, type CSSProperties } from "react";
import { Cloud, Globe, Lock, Server } from "lucide-react";
import type { ModelHealth, ModelPlacementProps, ModelPlacementSize, ModelPlacementTokens, ModelPlacementVariant, PlacedModel, PlacementSite, SiteKind } from "./types";
import "./model-placement.css";

export const MODEL_PLACEMENT_BASE_TOKENS: ModelPlacementTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  wallWidth: 1.5,
  background: "#ffffff",
  surface: "#f7f7f7",
  borderColor: "#ebebeb",
  wallColor: "#1c1c1e",
  textColor: "#1c1c1e",
  mutedColor: "#6e6e73",
  accent: "#3450d8",
  healthyColor: "#1d7f4f",
  slowColor: "#94600f",
  downColor: "#c0362f",
};

export const MODEL_PLACEMENT_SIZES: Record<ModelPlacementSize, Partial<ModelPlacementTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 10, wallWidth: 1 },
  md: { fontSize: 13, padding: 18, radius: 12, wallWidth: 1.5 },
  lg: { fontSize: 14, padding: 24, radius: 14, wallWidth: 2 },
};

export const MODEL_PLACEMENT_VARIANTS: Record<ModelPlacementVariant, { label: string; description: string }> = {
  plan: { label: "Floor plan", description: "Your walls, the rooms inside and what sits outside" },
  list: { label: "List", description: "Rows with a location filter" },
  panel: { label: "Panel", description: "Grouped by place, for a side panel" },
};

export function resolveModelPlacementTokens(size: ModelPlacementSize = "md", overrides?: Partial<ModelPlacementTokens>): ModelPlacementTokens {
  return { ...MODEL_PLACEMENT_BASE_TOKENS, ...MODEL_PLACEMENT_SIZES[size], ...overrides };
}

export function modelPlacementTokensToStyle(t: Partial<ModelPlacementTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdmp-radius": px(t.radius),
    "--fdmp-pad": px(t.padding),
    "--fdmp-font": px(t.fontSize),
    "--fdmp-wall-w": px(t.wallWidth),
    "--fdmp-bg": t.background,
    "--fdmp-surface": t.surface,
    "--fdmp-border": t.borderColor,
    "--fdmp-wall": t.wallColor,
    "--fdmp-text": t.textColor,
    "--fdmp-muted": t.mutedColor,
    "--fdmp-accent": t.accent,
    "--fdmp-healthy": t.healthyColor,
    "--fdmp-slow": t.slowColor,
    "--fdmp-down": t.downColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const KINDS: Record<SiteKind, { label: string; Icon: typeof Cloud }> = {
  "on-premises": { label: "On-premises", Icon: Server },
  "your-cloud": { label: "Your cloud", Icon: Cloud },
  region: { label: "Provider region", Icon: Globe },
};
const HEALTH: Record<ModelHealth, string> = { healthy: "Healthy", slow: "Slow", down: "Down" };
const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);

/** One bar per running copy; empty bars are copies that are not ready. */
function Rack({ model }: { model: PlacedModel }) {
  return (
    <span className="fdmp-rack" aria-hidden>
      {Array.from({ length: model.copies.total }, (_, i) => (
        <i key={i} data-on={i < model.copies.ready || undefined} />
      ))}
    </span>
  );
}

function Spark({ values }: { values: number[] }) {
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(22 - ((v - min) / span) * 20).toFixed(1)}`).join(" ");
  return (
    <svg className="fdmp-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden>
      <polyline points={points} />
    </svg>
  );
}

export function ModelPlacement({
  sites,
  models,
  title = "Where your models run",
  wallLabel = "Inside your walls",
  selectedId,
  defaultSelectedId = null,
  onSelect,
  showDetail = true,
  variant = "plan",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ModelPlacementProps) {
  const [inner, setInner] = useState<string | null>(defaultSelectedId);
  const [kind, setKind] = useState<SiteKind | null>(null);
  const picked = selectedId === undefined ? inner : selectedId;
  const root = {
    className: className ? `fdmp ${className}` : "fdmp",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: modelPlacementTokensToStyle(resolveModelPlacementTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <header className="fdmp-head">
          <h3>{title}</h3>
        </header>
        <div className="fdmp-skeleton">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const select = (id: string | null) => {
    setInner(id);
    onSelect?.(id);
  };
  const siteOf = (m: PlacedModel) => sites.find((s) => s.id === m.siteId);
  const troubled = models.filter((m) => m.health !== "healthy");
  const current = models.find((m) => m.id === picked);
  const inside = sites.filter((s) => s.kind !== "region");
  const outside = sites.filter((s) => s.kind === "region");
  const kinds = (Object.keys(KINDS) as SiteKind[]).filter((k) => sites.some((s) => s.kind === k));
  // Steps through the models that need a look, one per click.
  const nextTroubled = () => select(troubled[(troubled.findIndex((m) => m.id === picked) + 1) % troubled.length].id);

  const tile = (m: PlacedModel) => (
    <li key={m.id}>
      <button type="button" className="fdmp-model" data-health={m.health} aria-pressed={picked === m.id} onClick={() => select(picked === m.id ? null : m.id)}>
        <strong>{m.name}</strong>
        <Rack model={m} />
        <span className="fdmp-reading">
          <i aria-hidden />
          {m.health === "healthy" ? (
            <>
              <span className="fdmp-sr">Healthy, </span>
              {ms(m.p95Ms)}
            </>
          ) : (
            HEALTH[m.health]
          )}
        </span>
      </button>
    </li>
  );
  const room = (s: PlacementSite) => {
    const { Icon } = KINDS[s.kind];
    const here = models.filter((m) => m.siteId === s.id);
    return (
      <section key={s.id} className="fdmp-room" data-kind={s.kind} aria-label={`${s.name}, ${s.place}`}>
        <h4>
          <Icon aria-hidden />
          <span>
            {s.name}
            <small>{s.place}</small>
          </span>
        </h4>
        {here.length ? <ul>{here.map(tile)}</ul> : <p className="fdmp-vacant">No models here</p>}
      </section>
    );
  };

  const detail = current && (
    <div className="fdmp-detail">
      <div className="fdmp-say">
        <strong>
          {current.name} <span>{current.version}</span>
        </strong>
        <p>{current.note ?? `${HEALTH[current.health]} in ${siteOf(current)?.name ?? "an unknown place"}.`}</p>
      </div>
      <dl>
        <div>
          <dt>Runs on</dt>
          <dd>{current.hardware}</dd>
        </div>
        <div>
          <dt>Copies ready</dt>
          <dd>
            {current.copies.ready} of {current.copies.total}
          </dd>
        </div>
        <div>
          <dt>Slowest 5%</dt>
          <dd className="fdmp-latency" data-health={current.health}>
            {current.health === "down" ? "No answers" : ms(current.p95Ms)}
            {current.trend && current.trend.length > 1 && current.health !== "down" && <Spark values={current.trend} />}
          </dd>
        </div>
      </dl>
    </div>
  );

  const listed = models.filter((m) => !kind || siteOf(m)?.kind === kind);

  return (
    <section {...root} aria-label={title}>
      <header className="fdmp-head">
        <h3>{title}</h3>
        {models.length > 0 &&
          (troubled.length ? (
            <button type="button" className="fdmp-alert" data-health={troubled.some((m) => m.health === "down") ? "down" : "slow"} onClick={nextTroubled}>
              <i aria-hidden />
              {troubled.length} {troubled.length === 1 ? "needs" : "need"} a look
            </button>
          ) : (
            <p className="fdmp-fine">
              <i aria-hidden />
              All {models.length} healthy
            </p>
          ))}
      </header>

      {models.length === 0 ? (
        <p className="fdmp-empty">Nothing is deployed yet. The first model you deploy will show here, in the place it runs.</p>
      ) : variant === "plan" ? (
        <div className="fdmp-plan">
          <div className="fdmp-walls">
            <span className="fdmp-wall-label">{wallLabel}</span>
            {inside.map(room)}
          </div>
          {outside.map((s) => (
            <div key={s.id} className="fdmp-outside">
              <span className="fdmp-link">
                <Lock aria-hidden />
                <span>{s.link ?? "Public internet"}</span>
              </span>
              {room(s)}
            </div>
          ))}
        </div>
      ) : variant === "panel" ? (
        <div className="fdmp-groups">{sites.map(room)}</div>
      ) : (
        <>
          <div className="fdmp-kinds" role="group" aria-label="Filter by location">
            {[null, ...kinds].map((k) => (
              <button key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k ? KINDS[k].label : "Everywhere"}
              </button>
            ))}
          </div>
          <ul className="fdmp-rows">
            {listed.map((m) => {
              const s = siteOf(m);
              const { Icon } = KINDS[s?.kind ?? "region"];
              return (
                <li key={m.id}>
                  <button type="button" className="fdmp-row" data-health={m.health} aria-pressed={picked === m.id} onClick={() => select(picked === m.id ? null : m.id)}>
                    <strong>{m.name}</strong>
                    <span className="fdmp-where">
                      <Icon aria-hidden />
                      {s?.name}
                      <small>{s?.place}</small>
                    </span>
                    <Rack model={m} />
                    <span className="fdmp-reading">
                      <i aria-hidden />
                      {HEALTH[m.health]}
                    </span>
                    <span className="fdmp-ms">{m.health === "down" ? "–" : ms(m.p95Ms)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {showDetail && models.length > 0 && (
        <div role="status" className="fdmp-foot">
          {detail ?? <p className="fdmp-hint">Pick a model to see what it runs on and how it is doing.</p>}
        </div>
      )}
    </section>
  );
}
