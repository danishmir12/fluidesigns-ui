"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ImageOff, LoaderCircle, Pause, Play, RotateCw } from "lucide-react";
import type { AnnotationPlayerProps, AnnotationPlayerSize, AnnotationPlayerTokens, AnnotationPlayerVariant } from "./types";
import "./annotation-player.css";

export const ANNOTATION_PLAYER_BASE_TOKENS: AnnotationPlayerTokens = {
  radius: 14,
  fontSize: 12.5,
  controlSize: 32,
  mediaBackground: "#0d0f18",
  barBackground: "#ffffff",
  borderColor: "#e9e9eb",
  textColor: "#181d27",
  mutedColor: "#717680",
  accent: "#2a4bd7",
};

export const ANNOTATION_PLAYER_SIZES: Record<AnnotationPlayerSize, Partial<AnnotationPlayerTokens>> = {
  sm: { fontSize: 11.5, controlSize: 26, radius: 10 },
  md: { fontSize: 12.5, controlSize: 32, radius: 14 },
  lg: { fontSize: 13.5, controlSize: 38, radius: 16 },
};

export const ANNOTATION_PLAYER_VARIANTS: Record<AnnotationPlayerVariant, { label: string; description: string }> = {
  default: { label: "Default", description: "Frame with a transport bar under it" },
  overlay: { label: "Overlay", description: "Controls float over the frame" },
  minimal: { label: "Minimal", description: "Frame and timecode, for thumbnails" },
};

export function resolveAnnotationPlayerTokens(size: AnnotationPlayerSize = "md", overrides?: Partial<AnnotationPlayerTokens>): AnnotationPlayerTokens {
  return { ...ANNOTATION_PLAYER_BASE_TOKENS, ...ANNOTATION_PLAYER_SIZES[size], ...overrides };
}

export function annotationPlayerTokensToStyle(t: Partial<AnnotationPlayerTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdap-radius": px(t.radius),
    "--fdap-font": px(t.fontSize),
    "--fdap-ctl": px(t.controlSize),
    "--fdap-media-bg": t.mediaBackground,
    "--fdap-bar-bg": t.barBackground,
    "--fdap-border": t.borderColor,
    "--fdap-text": t.textColor,
    "--fdap-muted": t.mutedColor,
    "--fdap-accent": t.accent,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const tc = (s: number) => {
  const v = Math.max(0, s);
  const m = Math.floor(v / 60);
  return `${String(m).padStart(2, "0")}:${(v - m * 60).toFixed(1).padStart(4, "0")}`;
};

export function AnnotationPlayer({
  duration,
  poster,
  media,
  modality = "video",
  peaks,
  title,
  fps = 30,
  boxes = [],
  selectedBoxId,
  markers = [],
  currentTime,
  onTimeChange,
  playing,
  onPlayingChange,
  speeds = [0.5, 1, 2],
  onRetry,
  variant = "default",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AnnotationPlayerProps) {
  const t = resolveAnnotationPlayerTokens(size, tokens);
  const [ownTime, setOwnTime] = useState(0);
  const [ownPlaying, setOwnPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const time = currentTime ?? ownTime;
  const isPlaying = (playing ?? ownPlaying) && status === "ready";
  const ready = status === "ready";

  const timeRef = useRef(time);
  useEffect(() => {
    timeRef.current = time;
  });
  const cb = useRef({ onTimeChange, onPlayingChange, controlledTime: currentTime !== undefined, controlledPlay: playing !== undefined });
  useEffect(() => {
    cb.current = { onTimeChange, onPlayingChange, controlledTime: currentTime !== undefined, controlledPlay: playing !== undefined };
  });

  const seek = (s: number) => {
    const v = Math.min(duration, Math.max(0, s));
    if (!cb.current.controlledTime) setOwnTime(v);
    cb.current.onTimeChange?.(v);
  };
  const setPlay = (p: boolean) => {
    if (!cb.current.controlledPlay) setOwnPlaying(p);
    cb.current.onPlayingChange?.(p);
  };

  // The clock: advances while playing and stops at the end.
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = timeRef.current + ((now - last) / 1000) * speed;
      last = now;
      if (next >= duration) {
        seek(duration);
        setPlay(false);
        return;
      }
      seek(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, speed, duration]);

  const frame = Math.round(time * fps);
  const totalFrames = Math.round(duration * fps);
  const step = (dir: 1 | -1) => seek((frame + dir) / fps);
  const visible = boxes.filter((b) => (b.from === undefined || time >= b.from) && (b.to === undefined || time < b.to));
  const progress = `${(time / duration) * 100}%`;

  const onScrub = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const at = (x: number) => seek(((x - r.left) / r.width) * duration);
    at(e.clientX);
    el.setPointerCapture(e.pointerId);
    const move = (ev: globalThis.PointerEvent) => at(ev.clientX);
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, () => void> = {
      " ": () => setPlay(!isPlaying),
      k: () => setPlay(!isPlaying),
      ArrowLeft: () => (e.shiftKey ? seek(time - 1) : step(-1)),
      ArrowRight: () => (e.shiftKey ? seek(time + 1) : step(1)),
      Home: () => seek(0),
      End: () => seek(duration),
    };
    const fn = ready && map[e.key];
    if (fn && !(e.target instanceof HTMLButtonElement && e.key === " ")) {
      e.preventDefault();
      fn();
    }
  };

  const Scrubber = (
    <div
      className="fdap-scrub"
      role="slider"
      tabIndex={ready ? 0 : -1}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={Math.round(time * 10) / 10}
      aria-valuetext={`${tc(time)} of ${tc(duration)}`}
      onPointerDown={ready ? onScrub : undefined}
      onKeyDown={onKey}
    >
      <span className="fdap-scrub-track">
        {markers.map((m, i) => (
          <span key={i} className="fdap-marker" style={{ left: `${(m.start / duration) * 100}%`, width: `${((m.end - m.start) / duration) * 100}%`, background: m.color }} />
        ))}
        <span className="fdap-scrub-fill" style={{ width: progress }} />
      </span>
      <span className="fdap-scrub-knob" style={{ left: progress }} />
    </div>
  );

  const Transport = (
    <div className="fdap-transport">
      <button type="button" className="fdap-play" onClick={() => setPlay(!isPlaying)} disabled={!ready} aria-label={isPlaying ? "Pause" : "Play"}>
        {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
      </button>
      <span className="fdap-steps">
        <button type="button" className="fdap-icon" onClick={() => step(-1)} disabled={!ready} aria-label="Previous frame" title="Previous frame (←)">
          <ChevronLeft aria-hidden />
        </button>
        <button type="button" className="fdap-icon" onClick={() => step(1)} disabled={!ready} aria-label="Next frame" title="Next frame (→)">
          <ChevronRight aria-hidden />
        </button>
      </span>
      <span className="fdap-time">
        <strong>{tc(time)}</strong>
        <span>/ {tc(duration)}</span>
      </span>
      {Scrubber}
      {modality === "video" && (
        <span className="fdap-frame" title="Frame">
          F{String(frame).padStart(String(totalFrames).length, "0")}
        </span>
      )}
      <span className="fdap-speeds" role="group" aria-label="Playback speed">
        {speeds.map((s) => (
          <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} disabled={!ready}>
            {s}×
          </button>
        ))}
      </span>
    </div>
  );

  return (
    <div
      className={className ? `fdap ${className}` : "fdap"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-modality={modality}
      data-playing={isPlaying || undefined}
      style={annotationPlayerTokensToStyle(t)}
      role="group"
      aria-label={title ? `Player: ${title}` : "Player"}
      onKeyDown={variant === "minimal" ? undefined : onKey}
    >
      <div className="fdap-stage">
        {media ??
          (modality === "audio" ? (
            <div className="fdap-wave" aria-hidden>
              {(peaks ?? []).map((p, i, all) => (
                <span key={i} data-played={i / all.length <= time / duration || undefined} style={{ height: `${Math.max(6, p * 100)}%` }} />
              ))}
              {markers.map((m, i) => (
                <span key={`m${i}`} className="fdap-wave-span" style={{ left: `${(m.start / duration) * 100}%`, width: `${((m.end - m.start) / duration) * 100}%`, background: m.color }} />
              ))}
            </div>
          ) : (
            // Plain <img>: the library stays framework-free.
            // eslint-disable-next-line @next/next/no-img-element
            poster && ready && <img className="fdap-poster" src={poster} alt="" />
          ))}

        {ready &&
          visible.map((b) => (
            <span
              key={b.id}
              className="fdap-box"
              data-selected={b.id === selectedBoxId || undefined}
              style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%`, ["--seg" as string]: b.color }}
            >
              <span className="fdap-box-tag">
                {b.label}
                {b.confidence !== undefined && <em>{Math.round(b.confidence * 100)}%</em>}
              </span>
            </span>
          ))}

        {title && variant !== "minimal" && (
          <span className="fdap-title">
            <i aria-hidden />
            {title}
          </span>
        )}
        {variant === "minimal" && <span className="fdap-chip-time">{tc(time)}</span>}

        {status === "loading" && (
          <span className="fdap-veil">
            <LoaderCircle className="fdap-spin" aria-hidden />
            <span>Loading media</span>
          </span>
        )}
        {status === "error" && (
          <span className="fdap-veil" role="alert">
            <ImageOff aria-hidden />
            <span>Couldn’t load this clip</span>
            {onRetry && (
              <button type="button" className="fdap-retry" onClick={onRetry}>
                <RotateCw aria-hidden />
                Try again
              </button>
            )}
          </span>
        )}

        {variant === "overlay" && <div className="fdap-overlay-bar">{Transport}</div>}
      </div>
      {variant === "default" && <div className="fdap-bar">{Transport}</div>}
    </div>
  );
}
