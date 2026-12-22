"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AudioLines, Check, CheckCheck, Maximize2, Minus, Pause, PencilLine, Play, Plus, Sparkles, X } from "lucide-react";
import type { LabelTimelineProps, LabelTimelineSize, LabelTimelineTokens, LabelTimelineVariant, TimelineSegment, TimelineTrack } from "./types";
import "./label-timeline.css";

export const LABEL_TIMELINE_BASE_TOKENS: LabelTimelineTokens = {
  radius: 14,
  trackHeight: 30,
  segmentRadius: 6,
  headerWidth: 164,
  waveHeight: 44,
  fontSize: 12.5,
  background: "#ffffff",
  laneColor: "#f7f7f9",
  borderColor: "#ececf0",
  textColor: "#1b1f2a",
  mutedColor: "#7a7f8c",
  accent: "#3b5bdb",
  flagColor: "#e8590c",
};

export const LABEL_TIMELINE_SIZES: Record<LabelTimelineSize, Partial<LabelTimelineTokens>> = {
  sm: { trackHeight: 24, fontSize: 11.5, headerWidth: 140, segmentRadius: 6, waveHeight: 36 },
  md: { trackHeight: 30, fontSize: 12.5, headerWidth: 164, segmentRadius: 6, waveHeight: 44 },
  lg: { trackHeight: 36, fontSize: 13.5, headerWidth: 184, segmentRadius: 7, waveHeight: 52 },
};

export const LABEL_TIMELINE_VARIANTS: Record<LabelTimelineVariant, { label: string; description: string }> = {
  tracks: { label: "Tracks", description: "Header column with avatar, name and role" },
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
    "--fdlt-wave-h": px(t.waveHeight),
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

/** 00:06.4, or with more decimals (00:06.412) when asked. */
export function formatTimecode(seconds: number, decimals = 1) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(decimals);
  return `${String(m).padStart(2, "0")}:${rest.padStart(decimals ? 3 + decimals : 2, "0")}`;
}

/** Ruler steps, from 1 ms to 10 min. */
const STEPS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
/** Space between labelled ticks, in px. */
const TICK_PX = 56;

/** The smallest step that keeps labelled ticks at least TICK_PX apart. */
function stepFor(pxPerSecond: number, minStep: number) {
  for (const s of STEPS) if (s >= minStep && s * pxPerSecond >= TICK_PX) return s;
  return STEPS[STEPS.length - 1];
}
const minorCount = (step: number) => {
  const lead = Number(step.toExponential().split("e")[0]);
  return lead === 2 ? 4 : lead === 1.5 || lead === 3 ? 3 : 5;
};
const decimalsFor = (step: number) => (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3);
const stepName = (step: number) => (step < 1 ? `${Math.round(step * 1000)} ms` : step < 60 ? `${step} s` : `${step / 60} min`);
/** Tick label: 0:04, 0:04.5, 0:04.25, 0:04.125. */
function tickLabel(seconds: number, step: number) {
  const d = decimalsFor(step);
  const m = Math.floor(seconds / 60 + 1e-9);
  const s = Math.max(0, seconds - m * 60);
  return `${m}:${s.toFixed(d).padStart(d ? 3 + d : 2, "0")}`;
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

/**
 * How much of a segment's label fits. "full": the whole name (and icon).
 * "color": the name won't fit, so the segment is colour only, never a
 * clipped word; the readout, the selection pin and zooming in name it.
 * "sliver": a few pixels, drawn as a solid mark.
 */
function fitFor(px: number, name: string, fontSize: number, icon: boolean, flagged = false) {
  if (px < 8) return "sliver";
  return px >= name.length * fontSize * 0.6 + 18 + (icon ? 16 : 0) + (flagged ? 10 : 0) ? "full" : "color";
}

export function LabelTimeline({
  duration,
  labels,
  tracks,
  segments,
  currentTime = 0,
  onSeek,
  playing = false,
  onPlayingChange,
  selectedId,
  onSelect,
  waveform,
  waveformLabel = "Audio",
  zoom: zoomProp,
  defaultZoom = 1,
  onZoomChange,
  minStep = 0.001,
  variant = "tracks",
  size = "md",
  status = "ready",
  showToolbar = true,
  showRuler = true,
  showLegend = true,
  showPlayhead = true,
  tokens,
  className,
}: LabelTimelineProps) {
  const t = resolveLabelTimelineTokens(size, tokens);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [ownZoom, setOwnZoom] = useState(defaultZoom);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusLabel, setFocusLabel] = useState<string | null>(null);
  const pending = useRef<{ time: number; x: number } | null>(null);
  const scrub = useRef(false);

  const zoom = zoomProp ?? ownZoom;
  const maxZoom = Math.max(1, width ? (duration * (TICK_PX / minStep)) / width : 1);
  const content = width * zoom;
  // Before the first measure (and on the server), assume an 800px lane.
  const step = stepFor(((width || 800) * zoom) / duration, minStep);
  const decimals = Math.max(1, decimalsFor(step));
  const labelOf = (id: string | null) => labels.find((l) => l.id === id);
  const pct = (s: number) => `${(Math.min(duration, Math.max(0, s)) / duration) * 100}%`;
  const ready = status === "ready";

  // What's on screen, in seconds, with half a screen either side.
  const v0 = width ? (scrollLeft / content) * duration : 0;
  const v1 = width ? ((scrollLeft + width) / content) * duration : duration;
  const pad = (v1 - v0) / 2;
  const inView = (a: number, b: number) => b >= v0 - pad && a <= v1 + pad;

  // Measure the visible lane width. When it changes, keep the same time at the left edge.
  const zoomForResize = useRef(zoom);
  useEffect(() => {
    zoomForResize.current = zoom;
  }, [zoom]);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let last = el.clientWidth;
    const ro = new ResizeObserver(() => {
      const next = el.clientWidth;
      if (next === last) return;
      if (last && el.scrollLeft > 0) pending.current = { time: (el.scrollLeft / (last * zoomForResize.current)) * duration, x: 0 };
      last = next;
      setWidth(next);
    });
    ro.observe(el);
    setWidth(last);
    return () => ro.disconnect();
  }, [duration]);

  // Keep the anchor time under the same x after a zoom.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const p = pending.current;
    if (!el || !p || !width) return;
    pending.current = null;
    el.scrollLeft = (p.time / duration) * width * zoom - p.x;
    setScrollLeft(el.scrollLeft);
  }, [zoom, width, duration]);

  /**
   * Zooms around a point of the lanes (px from their left edge). Without one,
   * it zooms around the playhead, or the middle when the playhead is off screen.
   */
  const setZoom = (next: number, anchorX?: number) => {
    const z = Math.min(maxZoom, Math.max(1, next));
    if (z === zoom) return;
    const el = scrollRef.current;
    const left = el ? el.scrollLeft : 0;
    const playX = (currentTime / duration) * content - left;
    const x = anchorX ?? (playX >= 0 && playX <= width ? playX : width / 2);
    pending.current = { time: width ? ((left + x) / content) * duration : 0, x };
    if (zoomProp === undefined) setOwnZoom(z);
    onZoomChange?.(z);
  };

  // Ctrl/⌘ + wheel (and trackpad pinch) zooms around the pointer.
  const zoomRef = useRef(setZoom);
  useEffect(() => {
    zoomRef.current = setZoom;
  });
  const zoomNow = useRef(zoom);
  useEffect(() => {
    zoomNow.current = zoom;
  }, [zoom]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomRef.current(zoomNow.current * Math.exp(-e.deltaY * 0.0035), e.clientX - r.left);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // While playing, page the lanes along so the playhead never runs off screen.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!playing || !el || !width || zoom <= 1.01) return;
    const x = (currentTime / duration) * width * zoom;
    if (x < el.scrollLeft || x > el.scrollLeft + width - 24) {
      el.scrollLeft = Math.max(0, x - width * 0.12);
      setScrollLeft(el.scrollLeft);
    }
  }, [playing, currentTime, width, zoom, duration]);

  const timeAt = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const x = clientX - r.left + el.scrollLeft;
    return Math.min(duration, Math.max(0, (x / (content || r.width)) * duration));
  };
  const seek = (e: PointerEvent<HTMLDivElement>) => {
    if (!onSeek || (e.target as HTMLElement).closest("button")) return;
    onSeek(timeAt(e.clientX));
  };
  const scrubStart = (e: PointerEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    scrub.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onSeek(timeAt(e.clientX));
  };
  const scrubMove = (e: PointerEvent<HTMLDivElement>) => {
    if (scrub.current && onSeek) onSeek(timeAt(e.clientX));
  };
  const scrubEnd = () => void (scrub.current = false);

  // Left / right arrows move between segments of the same track.
  const onSegmentKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const lane = e.currentTarget.parentElement;
    const buttons = lane ? Array.from(lane.querySelectorAll<HTMLButtonElement>("button.fdlt-seg")) : [];
    const next = buttons[buttons.indexOf(e.currentTarget) + (e.key === "ArrowRight" ? 1 : -1)];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const consensusId = tracks.find((tr) => tr.kind === "consensus")?.id;
  const consensus = segments.filter((s) => s.trackId === consensusId).sort((a, b) => a.start - b.start);
  const totals = labels.map((l) => ({ ...l, seconds: consensus.filter((s) => s.label === l.id).reduce((a, s) => a + s.end - s.start, 0) })).filter((l) => l.seconds > 0);
  const toSettle = consensus.filter((s) => s.flagged);
  const selected = segments.find((s) => s.id === selectedId);
  const shown = segments.find((s) => s.id === hoverId) ?? selected;
  const shownTrack = shown && tracks.find((tr) => tr.id === shown.trackId);
  const shownLabel = shown && labelOf(shown.label);
  const nameFor = (s: TimelineSegment) => labelOf(s.label)?.name ?? (s.trackId === consensusId ? "No consensus" : "Skipped");

  // Ticks in view.
  const first = Math.max(0, Math.floor((v0 - pad) / step)) * step;
  const last = Math.min(duration, v1 + pad);
  const ticks: number[] = [];
  for (let s = first; s <= last + 1e-9 && ticks.length < 400; s += step) ticks.push(Number(s.toFixed(6)));
  const minorStep = step / minorCount(step);
  const minors: number[] = [];
  for (const s of ticks) for (let i = 1; i < minorCount(step); i++) if (s + i * minorStep < duration) minors.push(s + i * minorStep);

  // Waveform bars for what's in view, about one every 3px.
  const wave = (() => {
    if (!waveform?.length) return null;
    const a = Math.max(0, v0 - pad);
    const b = Math.min(duration, v1 + pad);
    const bars = Math.max(40, Math.min(900, Math.round((((b - a) / duration) * (content || 600)) / 3)));
    const out: { h: number; color: string }[] = [];
    for (let i = 0; i < bars; i++) {
      const t0 = a + ((b - a) * i) / bars;
      const t1 = a + ((b - a) * (i + 1)) / bars;
      const i0 = Math.floor((t0 / duration) * waveform.length);
      const i1 = Math.max(i0 + 1, Math.ceil((t1 / duration) * waveform.length));
      let peak = 0;
      for (let k = i0; k < i1 && k < waveform.length; k++) peak = Math.max(peak, waveform[k]);
      const mid = (t0 + t1) / 2;
      const under = consensus.find((s) => s.start <= mid && s.end > mid);
      const color = labelOf(under?.label ?? null)?.color ?? t.mutedColor;
      out.push({ h: Math.max(0.04, Math.min(1, peak)), color: focusLabel && under?.label !== focusLabel ? t.mutedColor : color });
    }
    return { a, b, out };
  })();

  const zoomPos = maxZoom > 1 ? Math.round((Math.log(zoom) / Math.log(maxZoom)) * 100) : 0;

  return (
    <div
      className={className ? `fdlt ${className}` : "fdlt"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-zoomed={zoom > 1.01 || undefined}
      role="group"
      aria-label="Label timeline"
      aria-busy={status === "loading" || undefined}
      style={labelTimelineTokensToStyle(t)}
    >
      {showToolbar && (
        <div className="fdlt-bar">
          {onPlayingChange && (
            <button
              type="button"
              className="fdlt-play"
              onClick={() => onPlayingChange(!playing)}
              aria-label={playing ? "Pause" : "Play"}
              aria-pressed={playing}
              disabled={!ready}
            >
              {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            </button>
          )}
          <span className="fdlt-clock" aria-label="Playhead">
            {formatTimecode(currentTime, decimals)}
          </span>
          <div className="fdlt-readout" aria-live="polite">
            {ready && shown ? (
              <>
                <span className="fdlt-readout-label" style={{ ["--seg" as string]: shownLabel?.color ?? t.mutedColor }}>
                  <i aria-hidden />
                  {nameFor(shown)}
                </span>
                <span className="fdlt-readout-meta" title={`${shownTrack?.name ?? ""} · ${(shown.end - shown.start).toFixed(decimals > 1 ? 3 : 1)}s`}>
                  {formatTimecode(shown.start, decimals)}–{formatTimecode(shown.end, decimals)}
                </span>
              </>
            ) : (
              <span className="fdlt-readout-hint">Hover or select a segment</span>
            )}
          </div>
          <div className="fdlt-zoom" role="group" aria-label="Zoom">
            <button type="button" className="fdlt-zbtn" onClick={() => setZoom(zoom / 1.8)} disabled={zoom <= 1} aria-label="Zoom out">
              <Minus aria-hidden />
            </button>
            <input
              type="range"
              className="fdlt-zrange"
              min={0}
              max={100}
              value={zoomPos}
              disabled={maxZoom <= 1}
              onChange={(e) => setZoom(Math.exp((Number(e.target.value) / 100) * Math.log(maxZoom)))}
              aria-label="Zoom level"
              aria-valuetext={`Ruler step ${stepName(step)}`}
            />
            <button type="button" className="fdlt-zbtn" onClick={() => setZoom(zoom * 1.8)} disabled={zoom >= maxZoom} aria-label="Zoom in">
              <Plus aria-hidden />
            </button>
            <span className="fdlt-step" title="Ruler step">
              {stepName(step)}
            </span>
            <button type="button" className="fdlt-zbtn" onClick={() => setZoom(1)} disabled={zoom <= 1} aria-label="Fit whole clip" title="Fit">
              <Maximize2 aria-hidden />
            </button>
          </div>
        </div>
      )}

      <div className="fdlt-grid">
        <div className="fdlt-heads">
          {showRuler && <div className="fdlt-head fdlt-head--ruler" />}
          {waveform && (
            <div className="fdlt-head fdlt-head--wave">
              <span className="fdlt-mark" data-kind="wave" aria-hidden>
                <AudioLines />
              </span>
              <span className="fdlt-who">
                <span className="fdlt-name">{waveformLabel}</span>
              </span>
            </div>
          )}
          {tracks.map((track) => (
            <div key={track.id} className="fdlt-head" data-kind={track.kind ?? "person"} title={track.subtitle ? `${track.name} · ${track.subtitle}` : track.name}>
              <TrackMark track={track} />
              <span className="fdlt-who">
                <span className="fdlt-name">{track.name}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="fdlt-scroll" ref={scrollRef} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
          <div className="fdlt-canvas" style={{ width: `${zoom * 100}%` }}>
            <div className="fdlt-gridlines" aria-hidden>
              {ticks.map((s) => (
                <span key={s} style={{ left: pct(s) }} />
              ))}
            </div>

            {showRuler && (
              <div className="fdlt-ruler" onPointerDown={scrubStart} onPointerMove={scrubMove} onPointerUp={scrubEnd} onPointerCancel={scrubEnd} aria-hidden>
                {minors.map((s) => (
                  <span key={`m${s}`} className="fdlt-minor" style={{ left: pct(s) }} />
                ))}
                {ticks.map((s) => (
                  <span key={s} className="fdlt-tick" data-edge={s === 0 ? "start" : s >= duration - 1e-9 ? "end" : undefined} style={{ left: pct(s) }}>
                    <span>{tickLabel(s, step)}</span>
                  </span>
                ))}
                {ready && selected && width > 0 && fitFor(((selected.end - selected.start) / duration) * content, nameFor(selected), t.fontSize, !!selected.status, !!selected.flagged) !== "full" && (
                  <span className="fdlt-flagpin" style={{ left: pct(selected.end), ["--seg" as string]: labelOf(selected.label)?.color ?? t.mutedColor }}>
                    {nameFor(selected)}
                  </span>
                )}
              </div>
            )}

            {waveform && (
              <div className="fdlt-lane fdlt-lane--wave" onPointerDown={seek}>
                {ready && wave && (
                  <svg
                    className="fdlt-wave"
                    viewBox={`0 0 ${wave.out.length} 100`}
                    preserveAspectRatio="none"
                    style={{ left: pct(wave.a), width: pct(wave.b - wave.a) }}
                    aria-hidden
                  >
                    {wave.out.map((w, i) => (
                      <rect
                        key={i}
                        x={i + 0.18}
                        width={0.64}
                        y={50 - w.h * 48}
                        height={w.h * 96}
                        rx={0.3}
                        fill={w.color}
                        // Played audio in its label colour, the rest faded, like a voice note.
                        opacity={wave.a + ((i + 0.5) / wave.out.length) * (wave.b - wave.a) <= currentTime ? 0.9 : 0.32}
                      />
                    ))}
                  </svg>
                )}
                {status === "loading" && <span className="fdlt-skel" />}
              </div>
            )}

            {tracks.map((track) => {
              const own = segments.filter((s) => s.trackId === track.id && inView(s.start, s.end)).sort((a, b) => a.start - b.start);
              return (
                <div key={track.id} className="fdlt-lane" data-kind={track.kind ?? "person"} data-track={track.id} onPointerDown={seek}>
                  {ready &&
                    own.map((s) => {
                      const l = labelOf(s.label);
                      const Icon = s.status ? STATUS_ICON[s.status] : null;
                      const name = nameFor(s);
                      const segPx = ((s.end - s.start) / duration) * content;
                      const fit = width ? fitFor(segPx, name, t.fontSize, !!Icon, !!s.flagged) : "full";
                      // A segment that starts off screen keeps its name in view.
                      const hidden = width && s.start < v0 ? ((v0 - s.start) / duration) * content : 0;
                      const nameRoom = name.length * t.fontSize * 0.6 + 18 + (Icon ? 16 : 0);
                      const shift = fit === "full" && hidden > 0 ? Math.max(0, Math.min(hidden, segPx - nameRoom)) : 0;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          className="fdlt-seg"
                          data-fit={fit}
                          data-empty={!l || undefined}
                          data-flagged={s.flagged || undefined}
                          data-selected={s.id === selectedId || undefined}
                          data-dim={(focusLabel && s.label !== focusLabel) || undefined}
                          data-status={s.status}
                          style={{ left: pct(s.start), width: `calc(${pct(s.end - s.start)} - 2px)`, paddingLeft: shift ? shift + 8 : undefined, ["--seg" as string]: l?.color ?? t.mutedColor }}
                          onClick={() => onSelect?.(s)}
                          onKeyDown={onSegmentKey}
                          onPointerEnter={() => setHoverId(s.id)}
                          onPointerLeave={() => setHoverId((h) => (h === s.id ? null : h))}
                          onFocus={() => setHoverId(s.id)}
                          onBlur={() => setHoverId((h) => (h === s.id ? null : h))}
                          aria-pressed={s.id === selectedId}
                          title={s.note ? `“${s.note}”` : undefined}
                          aria-label={`${track.name}: ${name}, ${formatTimecode(s.start)} to ${formatTimecode(s.end)}${s.flagged ? ", disagreement" : ""}${s.status ? `, ${s.status}` : ""}`}
                        >
                          {fit === "full" && Icon && <Icon className="fdlt-status" aria-hidden />}
                          {fit === "full" && <span className="fdlt-seg-name">{name}</span>}
                        </button>
                      );
                    })}
                  {status === "loading" && <span className="fdlt-skel" />}
                </div>
              );
            })}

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
        </div>

        {status === "empty" && (
          <div className="fdlt-empty">
            <strong>No labels yet</strong>
            <span>Segments appear here as soon as the first annotator submits.</span>
          </div>
        )}
      </div>

      {showLegend && ready && totals.length > 0 && (
        <div className="fdlt-legend">
          {totals.map((l) => (
            <button
              key={l.id}
              type="button"
              className="fdlt-chip"
              style={{ ["--seg" as string]: l.color }}
              aria-pressed={focusLabel === l.id}
              data-dim={(focusLabel && focusLabel !== l.id) || undefined}
              onClick={() => setFocusLabel((f) => (f === l.id ? null : l.id))}
              title={focusLabel === l.id ? "Show all labels" : `Pick out ${l.name}`}
            >
              <i aria-hidden />
              {l.name}
              <em>{l.seconds.toFixed(1)}s</em>
            </button>
          ))}
          {toSettle.length > 0 && (
            <button
              type="button"
              className="fdlt-chip fdlt-chip--flag"
              onClick={() => {
                const i = toSettle.findIndex((s) => s.id === selectedId);
                onSelect?.(toSettle[(i + 1) % toSettle.length]);
              }}
              title="Jump to the next span to settle"
            >
              <i aria-hidden />
              {toSettle.length} to settle
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export type { TimelineSegment };
