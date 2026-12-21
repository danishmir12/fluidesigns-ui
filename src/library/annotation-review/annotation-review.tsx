"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import {
  AlertTriangle,
  AudioLines,
  BookOpen,
  Box,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Pause,
  PencilLine,
  Play,
  RotateCw,
  Undo2,
  X,
} from "lucide-react";
import type {
  AnnotationLabel,
  AnnotationReviewProps,
  AnnotationReviewSize,
  AnnotationReviewTokens,
  AnnotationReviewVariant,
  AnnotationSegment,
  Annotator,
  ReviewDecision,
} from "./types";
import "./annotation-review.css";

export const ANNOTATION_REVIEW_BASE_TOKENS: AnnotationReviewTokens = {
  radius: 14,
  padding: 16,
  trackHeight: 28,
  segmentRadius: 6,
  panelWidth: 300,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f7f8fb",
  borderColor: "#e6e8ef",
  textColor: "#161a26",
  mutedColor: "#626a7e",
  accent: "#2a4bd7",
  onAccent: "#ffffff",
  acceptColor: "#13845a",
  fixColor: "#b7700b",
  rejectColor: "#c4372f",
  disagreeColor: "#d9542b",
  mediaBackground: "#11131c",
};

export const ANNOTATION_REVIEW_SIZES: Record<AnnotationReviewSize, Partial<AnnotationReviewTokens>> = {
  sm: { padding: 12, trackHeight: 22, fontSize: 12, panelWidth: 272, segmentRadius: 5 },
  md: { padding: 16, trackHeight: 28, fontSize: 13, panelWidth: 300, segmentRadius: 6 },
  lg: { padding: 20, trackHeight: 34, fontSize: 14, panelWidth: 340, segmentRadius: 7 },
};

export const ANNOTATION_REVIEW_VARIANTS: Record<AnnotationReviewVariant, { label: string; description: string }> = {
  split: { label: "Split", description: "Media and timeline beside the review panel" },
  stacked: { label: "Stacked", description: "Review panel under the timeline" },
  timeline: { label: "Timeline only", description: "Tracks and panel, no media preview" },
};

export const DEFAULT_REJECT_REASONS = ["Wrong boundaries", "Label not in guidelines", "Unusable media", "Privacy issue"];

export function resolveAnnotationReviewTokens(size: AnnotationReviewSize = "md", overrides?: Partial<AnnotationReviewTokens>): AnnotationReviewTokens {
  return { ...ANNOTATION_REVIEW_BASE_TOKENS, ...ANNOTATION_REVIEW_SIZES[size], ...overrides };
}

export function annotationReviewTokensToStyle(t: Partial<AnnotationReviewTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdar-radius": px(t.radius),
    "--fdar-pad": px(t.padding),
    "--fdar-track-h": px(t.trackHeight),
    "--fdar-seg-radius": px(t.segmentRadius),
    "--fdar-panel-w": px(t.panelWidth),
    "--fdar-font": px(t.fontSize),
    "--fdar-bg": t.background,
    "--fdar-surface": t.surface,
    "--fdar-border": t.borderColor,
    "--fdar-text": t.textColor,
    "--fdar-muted": t.mutedColor,
    "--fdar-accent": t.accent,
    "--fdar-on-accent": t.onAccent,
    "--fdar-accept": t.acceptColor,
    "--fdar-fix": t.fixColor,
    "--fdar-reject": t.rejectColor,
    "--fdar-disagree": t.disagreeColor,
    "--fdar-media-bg": t.mediaBackground,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/* --------------------------------- Helpers --------------------------------- */

/** The label most annotators gave, how many gave it, and how many voted. A tie has no consensus. */
export function consensusOf(seg: AnnotationSegment): { label: string | null; agree: number; total: number } {
  const votes = Object.values(seg.votes);
  const counts = new Map<string, number>();
  for (const v of votes) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let label: string | null = null;
  let best = 0;
  let tie = false;
  for (const [l, n] of counts) {
    if (n > best) {
      label = l;
      best = n;
      tie = false;
    } else if (n === best) tie = true;
  }
  return { label: tie ? null : label, agree: tie ? 0 : best, total: votes.length };
}

/** Average share of annotators that agree with each segment's majority, 0–1. */
export function overallAgreement(segments: AnnotationSegment[]): number {
  if (!segments.length) return 0;
  const sum = segments.reduce((acc, s) => {
    const c = consensusOf(s);
    return acc + (c.total ? c.agree / c.total : 0);
  }, 0);
  return sum / segments.length;
}

export function formatTime(seconds: number) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, "0")}:${rest.toFixed(1).padStart(4, "0")}`;
}

const initialsOf = (a: Annotator) =>
  a.initials ??
  a.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const AVATAR_TINTS = ["#e8ecff", "#e3f4ec", "#fdf0dc", "#f6e6f3", "#e4f1f7"];
const AVATAR_INKS = ["#2a3d9e", "#1d6b4b", "#8a5310", "#87346f", "#1f5e78"];

function Avatar({ person, index }: { person: Annotator; index: number }) {
  return (
    <span className="fdar-avatar" style={{ background: AVATAR_TINTS[index % 5], color: AVATAR_INKS[index % 5] }} title={person.name}>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : initialsOf(person)}
    </span>
  );
}

function Kbd({ show, children }: { show: boolean; children: string }) {
  return show ? (
    <kbd className="fdar-kbd" aria-hidden>
      {children}
    </kbd>
  ) : null;
}

const MODALITY = {
  video: { icon: Clapperboard, label: "Video" },
  audio: { icon: AudioLines, label: "Audio" },
  scene: { icon: Box, label: "Scene" },
} as const;

const DECISION_COPY = {
  accepted: { label: "Accepted", icon: Check },
  fixed: { label: "Fixed", icon: PencilLine },
  rejected: { label: "Rejected", icon: X },
} as const;

/* ------------------------------ Built-in media ------------------------------ */

function Waveform({
  peaks,
  duration,
  segments,
  labelOf,
  time,
  selectedId,
}: {
  peaks: number[];
  duration: number;
  segments: AnnotationSegment[];
  labelOf: (id: string | null) => AnnotationLabel | undefined;
  time: number;
  selectedId?: string;
}) {
  const n = peaks.length || 1;
  return (
    <svg className="fdar-wave" viewBox={`0 0 ${n * 4} 100`} preserveAspectRatio="none" aria-hidden>
      {segments.map((s) => {
        const l = labelOf(consensusOf(s).label);
        return (
          <rect
            key={s.id}
            x={(s.start / duration) * n * 4}
            width={((s.end - s.start) / duration) * n * 4}
            y={0}
            height={100}
            fill={l?.color ?? "currentColor"}
            opacity={s.id === selectedId ? 0.32 : 0.12}
          />
        );
      })}
      {peaks.map((p, i) => {
        const h = Math.max(3, p * 84);
        const played = (i + 0.5) / n <= time / duration;
        return <rect key={i} x={i * 4 + 0.6} width={2.4} y={50 - h / 2} height={h} rx={1.2} className={played ? "fdar-wave-played" : "fdar-wave-bar"} />;
      })}
    </svg>
  );
}

function FrameArt() {
  // An abstract frame: a horizon, a work surface and soft light. Real players replace it via `media`.
  return (
    <svg className="fdar-frame-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="fdar-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3150" />
          <stop offset="1" stopColor="#171b2c" />
        </linearGradient>
        <radialGradient id="fdar-light" cx="0.78" cy="0.12" r="0.7">
          <stop offset="0" stopColor="#fff3d6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="90" fill="url(#fdar-sky)" />
      <path d="M0 58 L160 50 L160 90 L0 90 Z" fill="#232843" />
      <path d="M0 58 L160 50" stroke="#3a4166" strokeWidth="0.6" />
      <rect x="22" y="22" width="26" height="30" rx="1.5" fill="#1f2440" opacity="0.7" />
      <rect x="104" y="18" width="34" height="20" rx="1.5" fill="#1f2440" opacity="0.7" />
      <ellipse cx="80" cy="70" rx="34" ry="6" fill="#1a1e33" />
      <rect width="160" height="90" fill="url(#fdar-light)" />
    </svg>
  );
}

/* --------------------------------- Component -------------------------------- */

export function AnnotationReview({
  title,
  meta,
  modality = "video",
  duration,
  labels,
  annotators,
  segments,
  media,
  waveform,
  position,
  currentTime,
  onTimeChange,
  selectedId: selectedProp,
  defaultSelectedId,
  onSelect,
  onDecision,
  onSubmit,
  onPrevious,
  onNext,
  rejectReasons = DEFAULT_REJECT_REASONS,
  variant = "split",
  size = "md",
  status = "ready",
  errorMessage = "Couldn't save your last decision.",
  onRetry,
  showGuidelines = true,
  showAgreement = true,
  showShortcuts = true,
  tokens,
  className,
}: AnnotationReviewProps) {
  const t = resolveAnnotationReviewTokens(size, tokens);
  const ordered = useMemo(() => [...segments].sort((a, b) => a.start - b.start), [segments]);
  const labelMap = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);
  const labelOf = useCallback((id: string | null | undefined) => (id ? labelMap.get(id) : undefined), [labelMap]);

  const [selectedLocal, setSelectedLocal] = useState(defaultSelectedId ?? ordered[0]?.id);
  const selectedId = selectedProp ?? selectedLocal;
  const selected = ordered.find((s) => s.id === selectedId) ?? ordered[0];

  const [timeLocal, setTimeLocal] = useState(selected?.start ?? 0);
  const time = currentTime ?? timeLocal;
  const [playing, setPlaying] = useState(false);

  const [decisions, setDecisions] = useState<Record<string, ReviewDecision>>(() =>
    Object.fromEntries(segments.filter((s) => s.decision).map((s) => [s.id, s.decision!])),
  );
  const [mode, setMode] = useState<"idle" | "fix" | "reject">("idle");
  const [reason, setReason] = useState<string | null>(null);
  const [submittedLocal, setSubmittedLocal] = useState(false);

  const effective = status === "ready" && submittedLocal ? "submitted" : status;
  const locked = effective !== "ready" && effective !== "error";
  const busy = effective === "loading" || effective === "empty";

  /* Clock: advances the playhead while playing, unless the parent drives it. */
  const timeRef = useRef(time);
  useEffect(() => {
    timeRef.current = time;
  }, [time]);
  const seek = useCallback(
    (s: number) => {
      const v = Math.min(duration, Math.max(0, s));
      setTimeLocal(v);
      onTimeChange?.(v);
    },
    [duration, onTimeChange],
  );
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = timeRef.current + (now - last) / 1000;
      last = now;
      if (next >= duration) {
        seek(duration);
        setPlaying(false);
        return;
      }
      seek(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration, seek]);

  const select = (id: string, jump = true) => {
    setSelectedLocal(id);
    onSelect?.(id);
    setMode("idle");
    setReason(null);
    const s = ordered.find((x) => x.id === id);
    if (jump && s) seek(s.start);
  };
  const step = (dir: 1 | -1) => {
    const i = ordered.findIndex((s) => s.id === selected?.id);
    const next = ordered[Math.min(ordered.length - 1, Math.max(0, i + dir))];
    if (next) select(next.id);
  };
  const nextOpen = (fromId: string) => {
    const i = ordered.findIndex((s) => s.id === fromId);
    return [...ordered.slice(i + 1), ...ordered.slice(0, i)].find((s) => !decisions[s.id] && s.id !== fromId);
  };

  const decide = (d: ReviewDecision) => {
    if (!selected || locked) return;
    setDecisions((prev) => ({ ...prev, [selected.id]: d }));
    onDecision?.(selected.id, d);
    setMode("idle");
    setReason(null);
    // Move on to the next segment that still needs a decision.
    const n = nextOpen(selected.id);
    if (n) select(n.id);
  };
  const undo = () => {
    if (!selected || locked) return;
    setDecisions((prev) => {
      const next = { ...prev };
      delete next[selected.id];
      return next;
    });
  };

  const cons = selected ? consensusOf(selected) : null;
  const consLabel = labelOf(cons?.label);
  const decision = selected ? decisions[selected.id] : undefined;
  const guideLabel = labelOf(decision?.label) ?? consLabel ?? labelOf(selected && Object.values(selected.votes).find(Boolean));

  const accept = () => {
    if (cons?.label) decide({ type: "accepted", label: cons.label });
    else setMode("fix");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    if (busy || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === " " && el.tagName !== "BUTTON") {
      e.preventDefault();
      setPlaying((p) => !p);
    } else if (k === "j" || k === "k") {
      e.preventDefault();
      step(k === "j" ? -1 : 1);
    } else if (!locked && mode === "idle" && k === "a") {
      e.preventDefault();
      accept();
    } else if (!locked && mode === "idle" && k === "f") {
      e.preventDefault();
      setMode("fix");
    } else if (!locked && mode === "idle" && k === "r") {
      e.preventDefault();
      setMode("reject");
    } else if (mode !== "idle" && k === "escape") {
      e.preventDefault();
      setMode("idle");
    } else if (mode === "fix" && /^[1-9]$/.test(k) && labels[Number(k) - 1]) {
      e.preventDefault();
      decide({ type: "fixed", label: labels[Number(k) - 1].id });
    }
  };

  const seekFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * duration);
  };

  const counts = { accepted: 0, fixed: 0, rejected: 0 };
  for (const s of ordered) {
    const d = decisions[s.id];
    if (d) counts[d.type]++;
  }
  const reviewed = counts.accepted + counts.fixed + counts.rejected;
  const remaining = ordered.length - reviewed;
  const agreement = overallAgreement(ordered);
  const agreeLevel = agreement >= 0.8 ? "high" : agreement >= 0.6 ? "mid" : "low";
  const pct = (s: number) => `${(s / duration) * 100}%`;
  const activeAtPlayhead = ordered.find((s) => time >= s.start && time < s.end);
  const ticks = Array.from(
    { length: Math.floor(duration / (duration > 40 ? 10 : duration > 16 ? 4 : 2)) + 1 },
    (_, i) => i * (duration > 40 ? 10 : duration > 16 ? 4 : 2),
  );
  const ModalityIcon = MODALITY[modality].icon;
  const sk = showShortcuts;

  return (
    <section
      className={className ? `fdar ${className}` : "fdar"}
      data-variant={variant}
      data-size={size}
      data-status={effective}
      data-modality={modality}
      aria-label={typeof title === "string" ? `Review ${title}` : "Annotation review"}
      aria-busy={effective === "loading" || undefined}
      onKeyDown={onKeyDown}
      style={annotationReviewTokensToStyle(t)}
    >
      <header className="fdar-head">
        <div className="fdar-titles">
          <div className="fdar-eyebrow">
            <span className="fdar-modality">
              <ModalityIcon aria-hidden />
              {MODALITY[modality].label}
            </span>
            {position && (
              <span>
                Item {position.index} of {position.total}
              </span>
            )}
          </div>
          {effective === "loading" ? <span className="fdar-skel fdar-skel--title" /> : <h3 className="fdar-title">{title}</h3>}
          {meta && effective !== "loading" && <div className="fdar-meta">{meta}</div>}
        </div>
        <div className="fdar-head-side">
          {showAgreement && !busy && (
            <div className="fdar-agree" data-level={agreeLevel} title="Average share of annotators agreeing with each segment's majority label">
              <svg viewBox="0 0 36 36" className="fdar-ring" aria-hidden>
                <circle cx="18" cy="18" r="15" className="fdar-ring-track" />
                <circle cx="18" cy="18" r="15" className="fdar-ring-value" strokeDasharray={`${agreement * 94.25} 94.25`} />
              </svg>
              <div className="fdar-agree-copy">
                <strong>{Math.round(agreement * 100)}%</strong>
                <span>agreement</span>
              </div>
              <span className="fdar-stack" aria-label={`${annotators.length} annotators: ${annotators.map((a) => a.name).join(", ")}`}>
                {annotators.map((a, i) => (
                  <Avatar key={a.id} person={a} index={i} />
                ))}
              </span>
            </div>
          )}
          {(onPrevious || onNext) && (
            <div className="fdar-pager">
              <button type="button" className="fdar-icon-btn" onClick={onPrevious} disabled={!onPrevious} aria-label="Previous item">
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" className="fdar-icon-btn" onClick={onNext} disabled={!onNext} aria-label="Next item">
                <ChevronRight aria-hidden />
              </button>
            </div>
          )}
        </div>
      </header>

      {effective === "error" && (
        <div className="fdar-banner" data-tone="error" role="alert">
          <AlertTriangle aria-hidden />
          <span>{errorMessage}</span>
          {onRetry && (
            <button type="button" className="fdar-link-btn" onClick={onRetry}>
              <RotateCw aria-hidden /> Retry
            </button>
          )}
        </div>
      )}
      {effective === "submitted" && (
        <div className="fdar-banner" data-tone="done" role="status">
          <CheckCheck aria-hidden />
          <span>
            Review submitted: {counts.accepted} accepted, {counts.fixed} fixed, {counts.rejected} rejected.
          </span>
          {submittedLocal && status === "ready" && (
            <button type="button" className="fdar-link-btn" onClick={() => setSubmittedLocal(false)}>
              <Undo2 aria-hidden /> Reopen
            </button>
          )}
        </div>
      )}

      {effective === "empty" ? (
        <div className="fdar-empty">
          <span className="fdar-empty-mark">
            <CheckCheck aria-hidden />
          </span>
          <strong>Queue clear</strong>
          <p>Every item in this batch has a decision. New items land here as annotators finish them.</p>
        </div>
      ) : (
        <div className="fdar-body">
          <div className="fdar-work">
            {variant !== "timeline" && (
              <div className="fdar-media" data-modality={modality}>
                {effective === "loading" ? (
                  <span className="fdar-skel fdar-skel--media" />
                ) : media ? (
                  media
                ) : modality === "audio" ? (
                  <Waveform peaks={waveform ?? []} duration={duration} segments={ordered} labelOf={labelOf} time={time} selectedId={selected?.id} />
                ) : (
                  <>
                    <FrameArt />
                    {(modality === "scene" ? ordered : activeAtPlayhead ? [activeAtPlayhead] : []).map((s) => {
                      if (!s.box) return null;
                      const l = labelOf(decisions[s.id]?.label ?? consensusOf(s).label);
                      return (
                        <span
                          key={s.id}
                          className="fdar-box"
                          data-selected={s.id === selected?.id || undefined}
                          style={{
                            left: `${s.box.x * 100}%`,
                            top: `${s.box.y * 100}%`,
                            width: `${s.box.w * 100}%`,
                            height: `${s.box.h * 100}%`,
                            ["--seg" as string]: l?.color ?? t.disagreeColor,
                          }}
                        >
                          <span className="fdar-box-tag">{l?.name ?? "Split"}</span>
                        </span>
                      );
                    })}
                    <span className="fdar-timecode">{formatTime(time)}</span>
                  </>
                )}
              </div>
            )}

            <div className="fdar-transport">
              <button
                type="button"
                className="fdar-play"
                onClick={() => setPlaying((p) => !p)}
                disabled={busy}
                aria-label={playing ? "Pause" : "Play"}
                aria-keyshortcuts="Space"
              >
                {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
              </button>
              <span className="fdar-clock">
                <strong>{formatTime(time)}</strong> / {formatTime(duration)}
              </span>
              <span className="fdar-transport-hint">
                {sk && (
                  <>
                    <Kbd show>J</Kbd>
                    <Kbd show>K</Kbd> segments
                  </>
                )}
              </span>
            </div>

            <div className="fdar-timeline" role="group" aria-label="Annotation timeline">
              <div className="fdar-row fdar-row--ruler" aria-hidden>
                <span className="fdar-row-name" />
                <div className="fdar-lane fdar-ruler">
                  {ticks.map((s) => (
                    <span key={s} className="fdar-tick" style={{ left: pct(s) }}>
                      {formatTime(s).replace(/\.0$/, "")}
                    </span>
                  ))}
                </div>
              </div>
              <div className="fdar-tracks">
                <div className="fdar-row fdar-row--consensus">
                  <span className="fdar-row-name" title="Consensus">
                    <span className="fdar-row-name-icon" aria-hidden>
                      <CheckCheck />
                    </span>
                    <span className="fdar-row-name-text">Consensus</span>
                  </span>
                  <div className="fdar-lane" onPointerDown={seekFromPointer}>
                    {effective === "loading"
                      ? null
                      : ordered.map((s) => {
                          const c = consensusOf(s);
                          const d = decisions[s.id];
                          const l = labelOf(d?.label ?? c.label);
                          const DIcon = d ? DECISION_COPY[d.type].icon : null;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              className="fdar-seg fdar-seg--consensus"
                              data-split={!l || undefined}
                              data-selected={s.id === selected?.id || undefined}
                              data-decision={d?.type}
                              style={{ left: pct(s.start), width: pct(s.end - s.start), ["--seg" as string]: l?.color ?? t.disagreeColor }}
                              onClick={() => select(s.id)}
                              aria-pressed={s.id === selected?.id}
                              aria-label={`${l?.name ?? "No consensus"}, ${formatTime(s.start)} to ${formatTime(s.end)}, ${c.agree} of ${c.total} agree${d ? `, ${DECISION_COPY[d.type].label.toLowerCase()}` : ""}`}
                            >
                              {DIcon && <DIcon className="fdar-seg-icon" aria-hidden />}
                              <span className="fdar-seg-text">{l?.name ?? "Split"}</span>
                            </button>
                          );
                        })}
                  </div>
                </div>
                {annotators.map((a, ai) => (
                  <div key={a.id} className="fdar-row" data-annotator={a.id}>
                    <span className="fdar-row-name">
                      <Avatar person={a} index={ai} />
                      <span className="fdar-row-label">{a.name.split(" ")[0]}</span>
                    </span>
                    <div className="fdar-lane" onPointerDown={seekFromPointer}>
                      {effective !== "loading" &&
                        ordered.map((s) => {
                          const v = s.votes[a.id] ?? null;
                          const l = labelOf(v);
                          const c = consensusOf(s);
                          return (
                            <span
                              key={s.id}
                              className="fdar-seg"
                              data-skipped={!v || undefined}
                              data-differs={(v && c.label && v !== c.label) || undefined}
                              data-selected={s.id === selected?.id || undefined}
                              style={{ left: pct(s.start), width: pct(s.end - s.start), ["--seg" as string]: l?.color ?? t.mutedColor }}
                              title={`${a.name}: ${l?.name ?? "skipped"}`}
                            >
                              <span className="fdar-seg-text">{l?.name ?? "Skipped"}</span>
                            </span>
                          );
                        })}
                    </div>
                  </div>
                ))}
                {effective === "loading" && (
                  <div className="fdar-tracks-skel" aria-hidden>
                    <span className="fdar-skel" />
                  </div>
                )}
                {selected && effective !== "loading" && (
                  <div className="fdar-overlay" aria-hidden>
                    <span className="fdar-band" style={{ left: pct(selected.start), width: pct(selected.end - selected.start) }} />
                    <span className="fdar-playhead" style={{ left: pct(time) }} />
                  </div>
                )}
              </div>
            </div>
          </div>

          <aside className="fdar-panel" aria-label="Segment review">
            {effective === "loading" || !selected ? (
              <div className="fdar-panel-skel" aria-hidden>
                <span className="fdar-skel" />
                <span className="fdar-skel" />
                <span className="fdar-skel fdar-skel--short" />
              </div>
            ) : (
              <>
                <div className="fdar-panel-main">
                  <div className="fdar-seg-head">
                    <div className="fdar-seg-title">
                      <span className="fdar-pill" style={{ ["--seg" as string]: consLabel?.color ?? t.disagreeColor }} data-split={!consLabel || undefined}>
                        <span className="fdar-dot" aria-hidden />
                        {consLabel?.name ?? "No consensus"}
                      </span>
                      <span className="fdar-range">
                        {formatTime(selected.start)}–{formatTime(selected.end)}
                      </span>
                    </div>
                    {showAgreement && cons && (
                      <span
                        className="fdar-agree-chip"
                        data-level={cons.total && cons.agree / cons.total >= 0.99 ? "high" : cons.agree / Math.max(1, cons.total) >= 0.6 ? "mid" : "low"}
                      >
                        {cons.agree} of {cons.total} agree
                      </span>
                    )}
                  </div>

                  <ul className="fdar-votes" aria-label="Annotator labels">
                    {annotators.map((a, ai) => {
                      const v = selected.votes[a.id] ?? null;
                      const l = labelOf(v);
                      const differs = !!v && !!cons?.label && v !== cons.label;
                      return (
                        <li key={a.id} data-differs={differs || undefined}>
                          <Avatar person={a} index={ai} />
                          <span className="fdar-vote-name">{a.name}</span>
                          {differs && <span className="fdar-differs">differs</span>}
                          <span className="fdar-vote-label" style={{ ["--seg" as string]: l?.color ?? t.mutedColor }} data-skipped={!v || undefined}>
                            <span className="fdar-dot" aria-hidden />
                            {l?.name ?? "Skipped"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="fdar-decide" data-mode={decision ? "done" : mode}>
                    {decision ? (
                      <div className="fdar-outcome" data-decision={decision.type} role="status">
                        {(() => {
                          const D = DECISION_COPY[decision.type];
                          return <D.icon aria-hidden />;
                        })()}
                        <span>
                          <strong>{DECISION_COPY[decision.type].label}</strong>
                          {decision.type === "rejected"
                            ? decision.reason
                              ? `: ${decision.reason}`
                              : ""
                            : ` as ${labelOf(decision.label)?.name ?? decision.label}`}
                        </span>
                        {!locked && (
                          <button type="button" className="fdar-link-btn" onClick={undo}>
                            <Undo2 aria-hidden /> Undo
                          </button>
                        )}
                      </div>
                    ) : mode === "fix" ? (
                      <div className="fdar-fix" role="group" aria-label="Choose the right label">
                        <div className="fdar-sub">Choose the right label{sk && <span className="fdar-sub-hint"> · 1–{Math.min(9, labels.length)}</span>}</div>
                        <div className="fdar-choices">
                          {labels.map((l, i) => (
                            <button
                              key={l.id}
                              type="button"
                              className="fdar-choice"
                              style={{ ["--seg" as string]: l.color }}
                              onClick={() => decide({ type: "fixed", label: l.id })}
                              data-current={l.id === cons?.label || undefined}
                            >
                              <span className="fdar-dot" aria-hidden />
                              {l.name}
                              {sk && i < 9 && <Kbd show>{String(i + 1)}</Kbd>}
                            </button>
                          ))}
                        </div>
                        <button type="button" className="fdar-link-btn" onClick={() => setMode("idle")}>
                          Cancel
                        </button>
                      </div>
                    ) : mode === "reject" ? (
                      <div className="fdar-reject" role="group" aria-label="Reject segment">
                        <div className="fdar-sub">Why reject it?</div>
                        <div className="fdar-reasons">
                          {rejectReasons.map((r) => (
                            <button key={r} type="button" className="fdar-reason" aria-pressed={reason === r} onClick={() => setReason(r)}>
                              {r}
                            </button>
                          ))}
                        </div>
                        <div className="fdar-actions">
                          <button
                            type="button"
                            className="fdar-btn"
                            data-tone="reject"
                            disabled={!reason}
                            onClick={() => decide({ type: "rejected", reason: reason ?? undefined })}
                          >
                            Reject segment
                          </button>
                          <button type="button" className="fdar-link-btn" onClick={() => setMode("idle")}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="fdar-actions fdar-actions--main">
                        <button type="button" className="fdar-btn" data-tone="accept" onClick={accept} disabled={locked} aria-keyshortcuts="A">
                          <Check aria-hidden /> Accept <Kbd show={sk}>A</Kbd>
                        </button>
                        <button type="button" className="fdar-btn" data-tone="fix" onClick={() => setMode("fix")} disabled={locked} aria-keyshortcuts="F">
                          <PencilLine aria-hidden /> Fix <Kbd show={sk}>F</Kbd>
                        </button>
                        <button type="button" className="fdar-btn" data-tone="reject" onClick={() => setMode("reject")} disabled={locked} aria-keyshortcuts="R">
                          <X aria-hidden /> Reject <Kbd show={sk}>R</Kbd>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="fdar-panel-side">
                  {showGuidelines && guideLabel?.guideline && (
                    <div className="fdar-guide" style={{ ["--seg" as string]: guideLabel.color }}>
                      <div className="fdar-guide-head">
                        <BookOpen aria-hidden />
                        Guideline · <strong>{guideLabel.name}</strong>
                      </div>
                      <p>{guideLabel.guideline}</p>
                      {guideLabel.examples && (
                        <dl className="fdar-examples">
                          {guideLabel.examples.do && (
                            <div data-kind="do">
                              <dt>Label it</dt>
                              <dd>{guideLabel.examples.do}</dd>
                            </div>
                          )}
                          {guideLabel.examples.dont && (
                            <div data-kind="dont">
                              <dt>Don&apos;t</dt>
                              <dd>{guideLabel.examples.dont}</dd>
                            </div>
                          )}
                        </dl>
                      )}
                    </div>
                  )}

                  <div className="fdar-foot">
                    <div className="fdar-progress" aria-label={`${reviewed} of ${ordered.length} segments reviewed`} role="img">
                      {(["accepted", "fixed", "rejected"] as const).map((k) => (
                        <span key={k} data-decision={k} style={{ width: `${(counts[k] / Math.max(1, ordered.length)) * 100}%` }} />
                      ))}
                    </div>
                    <div className="fdar-foot-row">
                      <span className="fdar-foot-count">
                        <strong>{reviewed}</strong> of {ordered.length} reviewed
                      </span>
                      <button
                        type="button"
                        className="fdar-btn"
                        data-tone="primary"
                        disabled={locked || remaining > 0}
                        title={remaining > 0 ? `${remaining} segment${remaining === 1 ? "" : "s"} still need a decision` : undefined}
                        onClick={() => {
                          setSubmittedLocal(true);
                          onSubmit?.(decisions);
                        }}
                      >
                        {effective === "submitted" ? "Submitted" : remaining > 0 ? `${remaining} left` : "Submit review"}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
