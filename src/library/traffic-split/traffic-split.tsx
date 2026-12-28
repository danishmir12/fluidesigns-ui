"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Lock, Undo2 } from "lucide-react";
import type { ModelVersion, TrafficShares, TrafficSplitProps, TrafficSplitSize, TrafficSplitTokens, TrafficSplitVariant } from "./types";
import "./traffic-split.css";

export const TRAFFIC_SPLIT_BASE_TOKENS: TrafficSplitTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  rowHeight: 66,
  background: "#ffffff",
  surface: "#f5f7fd",
  borderColor: "#e2e6f3",
  textColor: "#161d38",
  mutedColor: "#5d6685",
  accent: "#3450d8",
  newColor: "#e08a3c",
  stableColor: "#4a63e0",
  alertColor: "#c4343c",
};

export const TRAFFIC_SPLIT_SIZES: Record<TrafficSplitSize, Partial<TrafficSplitTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, rowHeight: 58 },
  md: { fontSize: 13, padding: 18, radius: 14, rowHeight: 66 },
  lg: { fontSize: 14, padding: 24, radius: 16, rowHeight: 78 },
};

export const TRAFFIC_SPLIT_VARIANTS: Record<TrafficSplitVariant, { label: string; description: string }> = {
  flow: { label: "Flow", description: "Requests drawn as ribbons into each version" },
  list: { label: "List", description: "Versions and their share, no drawing" },
  bar: { label: "Bar", description: "Only the split, for a side panel" },
};

export function resolveTrafficSplitTokens(size: TrafficSplitSize = "md", overrides?: Partial<TrafficSplitTokens>): TrafficSplitTokens {
  return { ...TRAFFIC_SPLIT_BASE_TOKENS, ...TRAFFIC_SPLIT_SIZES[size], ...overrides };
}

export function trafficSplitTokensToStyle(t: Partial<TrafficSplitTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdts-radius": px(t.radius),
    "--fdts-pad": px(t.padding),
    "--fdts-font": px(t.fontSize),
    "--fdts-row": px(t.rowHeight),
    "--fdts-bg": t.background,
    "--fdts-surface": t.surface,
    "--fdts-border": t.borderColor,
    "--fdts-text": t.textColor,
    "--fdts-muted": t.mutedColor,
    "--fdts-accent": t.accent,
    "--fdts-new": t.newColor,
    "--fdts-stable": t.stableColor,
    "--fdts-alert": t.alertColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);
const sharesOf = (versions: ModelVersion[]): TrafficShares => Object.fromEntries(versions.map((v) => [v.id, v.share]));
const allTo = (versions: ModelVersion[], id: string): TrafficShares => Object.fromEntries(versions.map((v) => [v.id, v.id === id ? 100 : 0]));
const colour = (i: number) => (i === 0 ? "var(--fdts-new)" : i === 1 ? "var(--fdts-stable)" : "var(--fdts-muted)");

export function TrafficSplit({
  versions,
  title = "Versions and traffic",
  requestsPerMinute,
  errorLimit = 2,
  onApply,
  variant = "flow",
  size = "md",
  status = "ready",
  tokens,
  className,
}: TrafficSplitProps) {
  const t = resolveTrafficSplitTokens(size, tokens);
  const [saved, setSaved] = useState<TrafficShares>(() => sharesOf(versions));
  const [draft, setDraft] = useState<TrafficShares>(saved);
  const [undoTo, setUndoTo] = useState<TrafficShares | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const bar = useRef<HTMLDivElement>(null);

  const root = {
    className: className ? `fdts ${className}` : "fdts",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: trafficSplitTokensToStyle(t),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <header className="fdts-head">
          <h3>{title}</h3>
        </header>
        <div className="fdts-skeleton">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const share = (id: string) => draft[id] ?? 0;
  const label = (id: string) => versions.find((v) => v.id === id)?.label ?? id;
  const changed = versions.some((v) => share(v.id) !== (saved[v.id] ?? 0));
  const locked = status === "locked" || busy;
  // A version dragged to 0% stays on the bar until the change is applied.
  const live = versions.filter((v) => share(v.id) > 0 || (saved[v.id] ?? 0) > 0);
  const newestLive = versions.findIndex((v) => (saved[v.id] ?? 0) > 0);

  const save = async (next: TrafficShares, reason: "split" | "rollback" | "promote" | "undo", said: string) => {
    const before = saved;
    setBusy(true);
    setAsking(null);
    setMessage("");
    try {
      await onApply?.(next, reason);
      setSaved(next);
      setDraft(next);
      setUndoTo(reason === "undo" ? null : before);
      setMessage(said);
    } catch {
      setDraft(before);
      setMessage("That did not go through. Traffic has not moved.");
    } finally {
      setBusy(false);
    }
  };

  /** Moves the edge after live[i] to `at` percent; only its two neighbours change. */
  const moveEdge = (i: number, at: number) => {
    const start = live.slice(0, i).reduce((s, v) => s + share(v.id), 0);
    const room = share(live[i].id) + share(live[i + 1].id);
    const first = Math.round(Math.min(room, Math.max(0, at - start)));
    setMessage("");
    setAsking(null);
    setDraft({ ...draft, [live[i].id]: first, [live[i + 1].id]: room - first });
  };
  const drag = (i: number) => (e: PointerEvent<HTMLElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !bar.current) return;
    const box = bar.current.getBoundingClientRect();
    moveEdge(i, ((e.clientX - box.left) / box.width) * 100);
  };
  const keys = (i: number, at: number) => (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10, Home: -100, End: 100 }[e.key];
    if (!step) return;
    e.preventDefault();
    moveEdge(i, at + step);
  };

  const split = (
    <div className="fdts-split" data-locked={locked || undefined}>
      <div className="fdts-bar" ref={bar}>
        {live.map((v) => {
          const s = share(v.id);
          return (
            <span key={v.id} className="fdts-part" style={{ width: `${s}%`, "--c": colour(versions.indexOf(v)) } as CSSProperties}>
              {s >= 12 && `${s}%`}
            </span>
          );
        })}
        {!locked &&
          live.slice(0, -1).map((v, i) => {
            const at = live.slice(0, i + 1).reduce((sum, x) => sum + share(x.id), 0);
            return (
              <span
                key={v.id}
                className="fdts-edge"
                role="slider"
                tabIndex={0}
                aria-label={`Traffic on ${v.label}`}
                aria-valuemin={0}
                aria-valuemax={share(v.id) + share(live[i + 1].id)}
                aria-valuenow={share(v.id)}
                aria-valuetext={`${share(v.id)}% on ${v.label}, ${share(live[i + 1].id)}% on ${live[i + 1].label}`}
                style={{ left: `${at}%` }}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={drag(i)}
                onKeyDown={keys(i, at)}
              />
            );
          })}
      </div>
      <div className="fdts-foot">
        <p role="status">
          {busy
            ? "Moving traffic"
            : changed
              ? `Not applied yet: ${live.map((v) => `${v.label} ${share(v.id)}%`).join(", ")}`
              : message || (status === "locked" ? "Only a release manager can move traffic." : live.length > 1 ? "Drag the edge to move traffic." : `All traffic is on ${live[0]?.label}.`)}
        </p>
        {changed && !busy ? (
          <span className="fdts-actions">
            <button type="button" className="fdts-quiet" onClick={() => setDraft(saved)}>
              Reset
            </button>
            <button type="button" className="fdts-main" onClick={() => save(draft, "split", "Split applied.")}>
              Apply
            </button>
          </span>
        ) : (
          undoTo &&
          !locked && (
            <button type="button" className="fdts-quiet" onClick={() => save(undoTo, "undo", "Back to the split before.")}>
              <Undo2 aria-hidden />
              Undo
            </button>
          )
        )}
      </div>
    </div>
  );

  // The drawing: one stream on the left, fanned out to the centre of each row.
  const thick = t.rowHeight - 24;
  const height = versions.length * t.rowHeight;
  const ribbons = versions.map((v, i) => {
    const before = versions.slice(0, i).reduce((sum, x) => sum + share(x.id), 0);
    const w = (share(v.id) / 100) * thick;
    const left = (height - thick) / 2 + (before / 100) * thick;
    const right = i * t.rowHeight + (t.rowHeight - w) / 2;
    return { id: v.id, w, fill: colour(i), d: `M0,${left} C50,${left} 50,${right} 100,${right} L100,${right + w} C50,${right + w} 50,${left + w} 0,${left + w} Z` };
  });

  const rows = (
    <ul className="fdts-rows">
      {versions.map((v, i) => {
        const s = share(v.id);
        const running = (saved[v.id] ?? 0) > 0;
        const bad = v.errorRate !== undefined && v.errorRate >= errorLimit;
        const kind = i > newestLive ? "rollback" : !running ? "try" : (saved[v.id] ?? 0) < 100 ? "promote" : null;
        return (
          <li key={v.id} data-live={s > 0 || undefined} style={{ "--c": colour(i) } as CSSProperties}>
            {asking === v.id ? (
              <div className="fdts-ask" role="group" aria-label={`Move all traffic to ${v.label}`}>
                <strong>Send all traffic to {v.label}?</strong>
                <span className="fdts-actions">
                  <button type="button" className="fdts-quiet" onClick={() => setAsking(null)}>
                    Cancel
                  </button>
                  <button type="button" className="fdts-main" autoFocus onClick={() => save(allTo(versions, v.id), kind === "promote" ? "promote" : "rollback", `All traffic is on ${v.label}.`)}>
                    {kind === "promote" ? "Promote" : "Roll back"}
                  </button>
                </span>
              </div>
            ) : (
              <>
                <span className="fdts-share">{s}%</span>
                <span className="fdts-name">
                  <strong>{v.label}</strong>
                  <small title={v.deployed}>{v.note}</small>
                </span>
                <span className="fdts-figures">
                  {v.errorRate === undefined || !running ? (
                    <small>{v.deployed}</small>
                  ) : (
                    <>
                      <span data-bad={bad || undefined}>{v.errorRate}% errors</span>
                      {v.p95Ms !== undefined && <small>{ms(v.p95Ms)}</small>}
                    </>
                  )}
                </span>
                <span className="fdts-act">
                  {!locked && kind === "try" && (
                    <button
                      type="button"
                      onClick={() => {
                        const from = live.reduce((a, b) => (share(b.id) > share(a.id) ? b : a));
                        setMessage("");
                        setDraft({ ...draft, [v.id]: share(v.id) + 10, [from.id]: share(from.id) - 10 });
                      }}
                      disabled={s > 0}
                    >
                      Try with 10%
                    </button>
                  )}
                  {!locked && (kind === "rollback" || kind === "promote") && (
                    <button type="button" onClick={() => setAsking(v.id)} aria-label={`${kind === "promote" ? "Promote" : "Roll back to"} ${v.label}`}>
                      {kind === "promote" ? "Promote" : "Roll back"}
                    </button>
                  )}
                </span>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section {...root} aria-label={title}>
      <header className="fdts-head">
        <h3>{title}</h3>
        {status === "locked" && (
          <span className="fdts-locked">
            <Lock aria-hidden />
            View only
          </span>
        )}
      </header>
      {variant === "bar" ? (
        <>
          <ul className="fdts-key">
            {live.map((v) => (
              <li key={v.id} style={{ "--c": colour(versions.indexOf(v)) } as CSSProperties}>
                <i aria-hidden />
                <strong>{v.label}</strong>
                {share(v.id)}%
              </li>
            ))}
          </ul>
          {split}
        </>
      ) : (
        <>
          <div className="fdts-body">
            {variant === "flow" && (
              <div className="fdts-flow" aria-hidden style={{ height }}>
                <span>
                  <strong>{requestsPerMinute === undefined ? "All" : requestsPerMinute.toLocaleString("en-GB")}</strong>
                  <small>{requestsPerMinute === undefined ? "requests" : "requests a minute"}</small>
                </span>
                <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
                  {ribbons.map((r) => r.w > 0 && <path key={r.id} d={r.d} style={{ fill: r.fill }} />)}
                </svg>
              </div>
            )}
            {rows}
          </div>
          {split}
        </>
      )}
      <span className="fdts-sr">{asking ? `Confirm moving all traffic to ${label(asking)}` : ""}</span>
    </section>
  );
}
