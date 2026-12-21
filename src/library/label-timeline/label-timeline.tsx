"use client";

import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { Check, CheckCheck, PencilLine, Sparkles, X } from "lucide-react";
import type { LabelTimelineProps, LabelTimelineSize, LabelTimelineTokens, LabelTimelineVariant, TimelineSegment, TimelineTrack } from "./types";
import "./label-timeline.css";

export const LABEL_TIMELINE_BASE_TOKENS: LabelTimelineTokens = {
  radius: 12,
  trackHeight: 30,
  segmentRadius: 6,
  headerWidth: 168,
  fontSize: 12.5,
  background: "#ffffff",
  laneColor: "#f5f6f8",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  accent: "#2a4bd7",
  flagColor: "#e0612f",
};

export const LABEL_TIMELINE_SIZES: Record<LabelTimelineSize, Partial<LabelTimelineTokens>> = {
  sm: { trackHeight: 24, fontSize: 11.5, headerWidth: 148, segmentRadius: 5 },
  md: { trackHeight: 30, fontSize: 12.5, headerWidth: 168, segmentRadius: 6 },
  lg: { trackHeight: 36, fontSize: 13.5, headerWidth: 188, segmentRadius: 7 },
};

export const LABEL_TIMELINE_VARIANTS: Record<LabelTimelineVariant, { label: string; description: string }> = {
  tracks: { label: "Tracks", description: "Header column with avatar, name and stats" },
  compact: { label: "Compact", description: "Avatars only, for narrow panels" },
};

export function resolveLabelTimelineTokens(size: LabelTimelineSize = "md", overrides?: Partial<LabelTimelineTokens>): LabelTimelineTokens {
  return { ...LABEL_TIMELINE_BASE_TOKENS, ...LABEL_TIMELINE_SIZES[size], ...overrides };
}

export function labelTimelineTokensToStyle(t: Partial<LabelTimelineTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdlt-radius": px(t.radius),
    "--fdlt-track-h": px(t.trackHeight),
    "--fdlt-seg-radius": px(t.segmentRadius),
    "--fdlt-head-w": px(t.headerWidth),
    "--fdlt-font": px(t.fontSize),
    "--fdlt-bg": t.background,
    "--fdlt-lane": t.laneColor,
    "--fdlt-border": t.borderColor,
    "--fdlt-text": t.textColor,
    "--fdlt-muted": t.mutedColor,
    "--fdlt-accent": t.accent,
    "--fdlt-flag": t.flagColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** 00:06.4 */
export function formatTimecode(seconds: number) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${(s - m * 60).toFixed(1).padStart(4, "0")}`;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function TrackMark({ track }: { track: TimelineTrack }) {
  if (track.kind === "consensus")
    return (
      <span className="fdlt-mark" data-kind="consensus" aria-hidden>
        <CheckCheck />
      </span>
    );
  if (track.kind === "model")
    return (
      <span className="fdlt-mark" data-kind="model" aria-hidden>
        <Sparkles />
      </span>
    );
  return (
    <span className="fdlt-mark" data-kind="person" aria-hidden>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {track.avatarUrl ? <img src={track.avatarUrl} alt="" /> : initials(track.name)}
    </span>
  );
}

const STATUS_ICON = { accepted: Check, fixed: PencilLine, rejected: X } as const;

/** Picks a tick step that leaves roughly 6–10 labelled ticks. */
function tickStep(duration: number) {
  for (const s of [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]) if (duration / s <= 10) return s;
  return 600;
}

export function LabelTimeline({
  duration,
  labels,
  tracks,
  segments,
  currentTime = 0,
  onSeek,
  selectedId,
  onSelect,
  variant = "tracks",
  size = "md",
  status = "ready",
  showRuler = true,
  showLegend = true,
  showPlayhead = true,
  tokens,
  className,
}: LabelTimelineProps) {
  const t = resolveLabelTimelineTokens(size, tokens);
  const labelOf = (id: string | null) => labels.find((l) => l.id === id);
  const pct = (s: number) => `${(Math.min(duration, Math.max(0, s)) / duration) * 100}%`;
  const step = tickStep(duration);
  const ticks = Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) => i * step);
  const minor = Array.from({ length: Math.floor(duration / (step / 4)) + 1 }, (_, i) => (i * step) / 4).filter((s) => s % step !== 0);
  const selected = segments.find((s) => s.id === selectedId);
  const ready = status === "ready";

  const seek = (e: PointerEvent<HTMLDivElement>) => {
    if (!onSeek || (e.target as HTMLElement).closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(Math.min(duration, Math.max(0, ((e.clientX - r.left) / r.width) * duration)));
  };

  // Left / right arrows move between segments of the same track.
  const onSegmentKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const lane = e.currentTarget.parentElement;
    const buttons = lane ? Array.from(lane.querySelectorAll<HTMLButtonElement>("button.fdlt-seg")) : [];
    const i = buttons.indexOf(e.currentTarget);
    const next = buttons[i + (e.key === "ArrowRight" ? 1 : -1)];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const totals = labels
    .map((l) => ({ ...l, seconds: segments.filter((s) => s.label === l.id && tracks.find((tr) => tr.id === s.trackId)?.kind === "consensus").reduce((a, s) => a + s.end - s.start, 0) }))
    .filter((l) => l.seconds > 0);

  return (
    <div
      className={className ? `fdlt ${className}` : "fdlt"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      role="group"
      aria-label="Label timeline"
      aria-busy={status === "loading" || undefined}
      style={labelTimelineTokensToStyle(t)}
    >
      {showRuler && (
        <div className="fdlt-row fdlt-row--ruler">
          <div className="fdlt-head fdlt-head--ruler">
            <span className="fdlt-clock">{formatTimecode(currentTime)}</span>
          </div>
          <div className="fdlt-ruler" onPointerDown={seek} aria-hidden>
            {minor.map((s) => (
              <span key={`m${s}`} className="fdlt-minor" style={{ left: pct(s) }} />
            ))}
            {ticks.map((s) => (
              <span key={s} className="fdlt-tick" style={{ left: pct(s) }}>
                <span>{formatTimecode(s).replace(/\.0$/, "")}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="fdlt-body">
        {tracks.map((track) => {
          const own = segments.filter((s) => s.trackId === track.id).sort((a, b) => a.start - b.start);
          return (
            <div key={track.id} className="fdlt-row" data-kind={track.kind ?? "person"} data-track={track.id}>
              <div className="fdlt-head" title={variant === "compact" ? track.name : undefined}>
                <TrackMark track={track} />
                <span className="fdlt-who">
                  <span className="fdlt-name">{track.name}</span>
                  {track.subtitle && <span className="fdlt-sub">{track.subtitle}</span>}
                </span>
              </div>
              <div className="fdlt-lane" onPointerDown={seek}>
                {ready &&
                  own.map((s) => {
                    const l = labelOf(s.label);
                    const Icon = s.status ? STATUS_ICON[s.status] : null;
                    const name = l?.name ?? (track.kind === "consensus" ? "No consensus" : "Skipped");
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className="fdlt-seg"
                        data-empty={!l || undefined}
                        data-flagged={s.flagged || undefined}
                        data-selected={s.id === selectedId || undefined}
                        data-status={s.status}
                        style={{ left: pct(s.start), width: `calc(${pct(s.end - s.start)} - 2px)`, ["--seg" as string]: l?.color ?? t.mutedColor }}
                        onClick={() => onSelect?.(s)}
                        onKeyDown={onSegmentKey}
                        aria-pressed={s.id === selectedId}
                        aria-label={`${track.name}: ${name}, ${formatTimecode(s.start)} to ${formatTimecode(s.end)}${s.flagged ? ", disagreement" : ""}${s.status ? `, ${s.status}` : ""}`}
                        title={`${name} · ${formatTimecode(s.start)}–${formatTimecode(s.end)}`}
                      >
                        {Icon && <Icon className="fdlt-status" aria-hidden />}
                        <span className="fdlt-seg-name">{name}</span>
                      </button>
                    );
                  })}
                {status === "loading" && <span className="fdlt-skel" />}
              </div>
            </div>
          );
        })}

        {status === "empty" && (
          <div className="fdlt-empty">
            <strong>No labels yet</strong>
            <span>Segments appear here as soon as the first annotator submits.</span>
          </div>
        )}

        {ready && (selected || showPlayhead) && (
          <div className="fdlt-overlay" aria-hidden>
            {selected && <span className="fdlt-band" style={{ left: pct(selected.start), width: pct(selected.end - selected.start) }} />}
            {showPlayhead && (
              <span className="fdlt-playhead" style={{ left: pct(currentTime) }}>
                {showRuler && <span className="fdlt-playhead-cap" />}
              </span>
            )}
          </div>
        )}
      </div>

      {showLegend && ready && totals.length > 0 && (
        <div className="fdlt-legend">
          {totals.map((l) => (
            <span key={l.id} className="fdlt-chip" style={{ ["--seg" as string]: l.color }}>
              <i aria-hidden />
              {l.name}
              <em>{l.seconds.toFixed(1)}s</em>
            </span>
          ))}
          {segments.some((s) => s.flagged) && (
            <span className="fdlt-chip fdlt-chip--flag">
              <i aria-hidden />
              {segments.filter((s) => s.flagged && tracks.find((tr) => tr.id === s.trackId)?.kind === "consensus").length} to settle
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export type { TimelineSegment };
