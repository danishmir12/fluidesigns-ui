"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, Maximize2, Minimize2, Minus, Pause, Pencil, Play, Plus, Undo2 } from "lucide-react";
import type { LabelTimelineProps, LabelTimelineSize, LabelTimelineTokens, LabelTimelineVariant, TimelineLabel, TimelinePerson, TimelineSegment } from "./types";
import "./label-timeline.css";

export const LABEL_TIMELINE_BASE_TOKENS: LabelTimelineTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  pictureWidth: 408,
  mediaHeight: 48,
  rowHeight: 40,
  segmentRadius: 5,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  accent: "#ee4023",
};

export const LABEL_TIMELINE_SIZES: Record<LabelTimelineSize, Partial<LabelTimelineTokens>> = {
  sm: { padding: 14, fontSize: 12, pictureWidth: 312, mediaHeight: 38, rowHeight: 34 },
  md: { padding: 18, fontSize: 13, pictureWidth: 408, mediaHeight: 48, rowHeight: 40 },
  lg: { padding: 22, fontSize: 14.5, pictureWidth: 456, mediaHeight: 60, rowHeight: 46 },
};

export const LABEL_TIMELINE_VARIANTS: Record<LabelTimelineVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The picture or the words, with the timeline under them" },
  strip: { label: "Timeline only", description: "To sit under your own player" },
};

export function resolveLabelTimelineTokens(size: LabelTimelineSize = "md", overrides?: Partial<LabelTimelineTokens>): LabelTimelineTokens {
  return { ...LABEL_TIMELINE_BASE_TOKENS, ...LABEL_TIMELINE_SIZES[size], ...overrides };
}

export function labelTimelineTokensToStyle(t: Partial<LabelTimelineTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdlt-radius": px(t.radius),
    "--fdlt-pad": px(t.padding),
    "--fdlt-font": px(t.fontSize),
    "--fdlt-picture": px(t.pictureWidth),
    "--fdlt-media": px(t.mediaHeight),
    "--fdlt-row": px(t.rowHeight),
    "--fdlt-seg-radius": px(t.segmentRadius),
    "--fdlt-bg": t.background,
    "--fdlt-border": t.borderColor,
    "--fdlt-text": t.textColor,
    "--fdlt-muted": t.mutedColor,
    "--fdlt-primary": t.primaryColor,
    "--fdlt-on-primary": t.primaryTextColor,
    "--fdlt-accent": t.accent,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const round = (v: number) => Math.round(v * 1000) / 1000;

/** 0:06.4, or with more decimals when asked. */
export function formatTimecode(seconds: number, decimals = 1) {
  // Floors, so the clock never shows a moment that hasn't come yet.
  const unit = 10 ** decimals;
  const s = Math.floor(Math.max(0, seconds) * unit + 1e-6) / unit;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(decimals).padStart(decimals ? 3 + decimals : 2, "0")}`;
}

/** Steps between times on the ruler, from 1 ms to 10 min, and the least room each needs. */
const STEPS = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
const TICK_PX = 76;
const stepFor = (pxPerSecond: number) => STEPS.find((s) => s * pxPerSecond >= TICK_PX) ?? STEPS[STEPS.length - 1];
const decimalsFor = (step: number) => (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3);

/** Each answer given for a segment with who gave it, the most common first. */
export function answersOf(s: TimelineSegment): { label: string; people: string[] }[] {
  const out: { label: string; people: string[] }[] = [];
  for (const [person, label] of Object.entries(s.votes ?? {})) {
    const same = out.find((a) => a.label === label);
    if (same) same.people.push(person);
    else out.push({ label, people: [person] });
  }
  return out.sort((a, b) => b.people.length - a.people.length);
}

/** True while people gave different answers and nobody has made the call. */
export const isOpen = (s: TimelineSegment) => !s.settled && answersOf(s).length > 1;

/** True when somebody made a call that the answers alone don't give: people differed, or all said something else. */
export const isDecided = (s: TimelineSegment) => !!s.settled && answersOf(s).some((a) => a.label !== s.label);

const listOf = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

function Faces({ people }: { people: TimelinePerson[] }) {
  return (
    <span className="fdlt-faces" title={listOf(people.map((p) => p.name))}>
      {people.map((p) =>
        p.avatarUrl ? (
          // Plain <img>: the library stays framework-free.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={p.avatarUrl} alt="" />
        ) : (
          <span key={p.id}>{p.name.slice(0, 1)}</span>
        ),
      )}
    </span>
  );
}

/** White on a dark label, dark on a light one. */
const inkOn = (color: string) => {
  const hex = /^#([\da-f]{6})$/i.exec(color)?.[1];
  if (!hex) return undefined;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128 ? "#ffffff" : undefined;
};

/** Colours offered for a new label. Any other can be mixed. */
const LABEL_COLORS = ["#bce3f8", "#d8cbfb", "#fae08a", "#c1e7bb", "#fbc8b6", "#fab9d3", "#b4e6dc", "#c9d3fb", "#f8cd96", "#e2d5c3", "#e4e5e9"];

interface LabelMenuProps {
  labels: TimelineLabel[];
  /** The label it has now; null when that is still open. */
  value: string | null;
  onPick: (id: string) => void;
  /** Leave out to keep to the labels given. */
  onLabels?: (labels: TimelineLabel[], added?: string) => void;
  /** Labels in use can be renamed and recoloured, but not deleted. */
  inUse: (id: string) => boolean;
  /** What else to say on its row. */
  note?: (id: string) => ReactNode;
}

/** Pick a label, add one, or change one. */
function LabelMenu({ labels, value, onPick, onLabels, inUse, note, ...place }: LabelMenuProps) {
  const [form, setForm] = useState<{ id?: string; name: string; color: string } | null>(null);
  /** Back from the form, whose buttons are gone: New label takes the keyboard, so Escape still closes. */
  const [back, setBack] = useState(false);
  const leave = () => {
    setBack(true);
    setForm(null);
  };
  const name = form?.name.trim() ?? "";
  const taken = labels.some((l) => l.id !== form?.id && l.name.toLowerCase() === name.toLowerCase());

  const save = () => {
    if (!form || !name || taken) return;
    if (form.id) {
      onLabels?.(labels.map((l) => (l.id === form.id ? { ...l, name, color: form.color } : l)));
      return leave();
    }
    const base = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");
    let id = base;
    for (let n = 2; labels.some((l) => l.id === id); n++) id = `${base}-${n}`;
    onLabels?.([...labels, { id, name, color: form.color }], id);
  };

  if (form)
    return (
      <span
        {...place}
        className="fdlt-menu fdlt-form"
        role="dialog"
        aria-label={form.id ? "Edit label" : "New label"}
        // Typing here is only typing: no shortcuts. Escape still closes it.
        onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
      >
        <span className="fdlt-field">
          <i style={{ background: form.color }} />
          <input
            type="text"
            autoFocus
            maxLength={40}
            placeholder="Label name"
            aria-label="Label name"
            aria-invalid={taken || undefined}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && save()}
          />
        </span>
        <span className="fdlt-colors" role="group" aria-label="Colour">
          {LABEL_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={form.color === c} style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
          ))}
          <label title="Any colour" data-on={!LABEL_COLORS.includes(form.color) || undefined}>
            <input type="color" aria-label="Any colour" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </label>
        </span>
        <span className="fdlt-actions">
          {taken ? (
            <span role="alert">That name is taken</span>
          ) : (
            form.id &&
            !inUse(form.id) && (
              <button type="button" onClick={() => { onLabels?.(labels.filter((l) => l.id !== form.id)); leave(); }}>
                Delete
              </button>
            )
          )}
          <button type="button" onClick={leave}>
            Cancel
          </button>
          <button type="button" className="fdlt-save" disabled={!name || taken} onClick={save}>
            {form.id ? "Save" : "Add"}
          </button>
        </span>
      </span>
    );

  return (
    <span {...place} className="fdlt-menu" role="menu" aria-label="Label">
      <span className="fdlt-options" role="none">
        {labels.map((l) => (
          <span key={l.id} className="fdlt-option" role="none">
            <button type="button" role="menuitemradio" aria-checked={l.id === value} autoFocus={l.id === value} onClick={() => onPick(l.id)}>
              <i style={{ background: l.color }} />
              {l.name}
              {l.id === value && <Check aria-hidden />}
              {note?.(l.id)}
            </button>
            {onLabels && (
              <button type="button" className="fdlt-edit" aria-label={`Edit ${l.name}`} title="Change name or colour" onClick={() => setForm(l)}>
                <Pencil aria-hidden />
              </button>
            )}
          </span>
        ))}
      </span>
      {onLabels && (
        <button type="button" className="fdlt-add" autoFocus={back} onClick={() => setForm({ name: "", color: LABEL_COLORS.find((c) => !labels.some((l) => l.color.toLowerCase() === c)) ?? LABEL_COLORS[0] })}>
          <Plus aria-hidden />
          New label
        </button>
      )}
    </span>
  );
}

interface BlockProps {
  segment: TimelineSegment;
  labelOf: (id: string) => TimelineLabel;
  on: boolean;
  duration: number;
  /** Whether the name fits. When it doesn't, the block is colour only and names itself on hover: never a clipped word. */
  fits: boolean;
  editable: boolean;
  dragging: boolean;
  onGo: () => void;
  onArrow: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onEdgeDrag: (e: PointerEvent, side: "start" | "end") => void;
  onEdgeKey: (e: KeyboardEvent, side: "start" | "end") => void;
}

function Block({ segment: s, labelOf, on, duration, fits, editable, dragging, onGo, onArrow, onEdgeDrag, onEdgeKey }: BlockProps) {
  const l = labelOf(s.label);
  const open = isOpen(s);
  const said = answersOf(s).map((a) => labelOf(a.label).name).join(" or ");
  const what = open ? said : l.name;
  const decided = isDecided(s);
  return (
    <span className="fdlt-seg" data-on={on || undefined} style={{ left: `${(s.start / duration) * 100}%`, width: `${((s.end - s.start) / duration) * 100}%` }}>
      <button
        type="button"
        data-segment={s.id}
        data-open={open || undefined}
        aria-pressed={on}
        aria-label={`${what}, ${formatTimecode(s.start)} to ${formatTimecode(s.end)}${open ? ", to settle" : ""}`}
        // White until it is settled: a colour would say it had been decided.
        style={open ? undefined : { background: l.color, color: inkOn(l.color) }}
        // A press already moved the playhead here; this is for the keyboard.
        onClick={(e) => e.detail === 0 && onGo()}
        onKeyDown={onArrow}
      >
        {fits && <span>{open ? "?" : l.name}</span>}
      </button>
      {(open || decided || !fits) && !dragging && <span className="fdlt-tip">{decided ? `${what}. Reviewers marked ${said}` : what}</span>}
      {on &&
        editable &&
        (["start", "end"] as const).map((side) => (
          <span
            key={side}
            className="fdlt-edge"
            data-side={side}
            role="slider"
            tabIndex={0}
            aria-label={`${l.name} ${side === "start" ? "starts" : "ends"}`}
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={s[side]}
            aria-valuetext={formatTimecode(s[side], 2)}
            onPointerDown={(e) => onEdgeDrag(e, side)}
            onKeyDown={(e) => onEdgeKey(e, side)}
          />
        ))}
    </span>
  );
}

/** Follows a pointer until it lets go. */
function follow(move: (e: globalThis.PointerEvent) => void, end: (cancelled: boolean) => void) {
  const stop = (cancelled: boolean) => () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    end(cancelled);
  };
  const up = stop(false);
  const cancel = stop(true);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
}

export function LabelTimeline({
  duration,
  labels: givenLabels,
  onLabelsChange,
  fixedLabels = false,
  people = [],
  video,
  audio,
  segments,
  defaultSegments = [],
  onSegmentsChange,
  currentTime,
  defaultTime = 0,
  onTimeChange,
  snap = 1 / 30,
  readOnly = false,
  defaultExpanded = false,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: LabelTimelineProps) {
  const t = resolveLabelTimelineTokens(size, tokens);
  const [ownLabels, setOwnLabels] = useState<TimelineLabel[] | null>(null);
  const [ownSegments, setOwnSegments] = useState(defaultSegments);
  const [ownTime, setOwnTime] = useState(defaultTime);
  /** Segments mid-drag; written back once, when the drag ends. */
  const [draft, setDraft] = useState<TimelineSegment[] | null>(null);
  const [past, setPast] = useState<TimelineSegment[][]>([]);
  const [playing, setPlaying] = useState(false);
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [zoom, setZoomValue] = useState(1);
  const [width, setWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  /** Width of each label's name, by label id. */
  const [nameWidths, setNameWidths] = useState<Record<string, number>>({});

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ time: number; x: number } | null>(null);

  const ready = status === "ready";
  // Kept here until somebody else does.
  const labels = (!onLabelsChange && ownLabels) || givenLabels;
  const canEdit = ready && !readOnly;
  const committed = segments ?? ownSegments;
  const list = [...(draft ?? committed)].sort((a, b) => a.start - b.start);
  const time = clamp(currentTime ?? ownTime, 0, duration);
  const labelOf = (id: string): TimelineLabel => labels.find((l) => l.id === id) ?? { id, name: id, color: "#dcdde1" };
  const peopleOf = (ids: string[]) => ids.map((id) => people.find((p) => p.id === id) ?? { id, name: id });
  const segmentAt = (s: number) => list.find((x) => s >= x.start - 1e-6 && s < x.end - 1e-6) ?? (s >= duration - 1e-6 ? list.find((x) => x.end >= duration - 1e-6) : undefined);
  const current = ready ? segmentAt(time) : undefined;
  const open = list.filter(isOpen);
  const aspect = video?.aspectRatio ?? 16 / 9;

  /* ---------------------------------- Clock --------------------------------- */

  const emitTime = (s: number) => {
    const v = clamp(s, 0, duration);
    if (currentTime === undefined) setOwnTime(v);
    onTimeChange?.(v);
  };
  const seek = (s: number) => {
    const v = clamp(s, 0, duration);
    if (playing && mediaRef.current) mediaRef.current.currentTime = v;
    setMenu(false);
    emitTime(v);
  };
  const toggle = () => {
    setMenu(false);
    if (!playing && time >= duration - 0.05) {
      emitTime(0);
      if (mediaRef.current) mediaRef.current.currentTime = 0;
    }
    setPlaying(!playing);
  };
  const live = useRef({ emitTime, time });
  useEffect(() => {
    live.current = { emitTime, time };
  });
  // The recording leads while it plays. Without one, a plain clock does.
  useEffect(() => {
    if (!playing) return;
    const m = mediaRef.current;
    let on = true;
    let raf = 0;
    let last = 0;
    let at = live.current.time;
    m?.play().catch(() => on && setPlaying(false));
    const tick = (now: number) => {
      at = m ? m.currentTime : at + (last ? (now - last) / 1000 : 0);
      last = now;
      live.current.emitTime(at);
      if (m ? m.ended : at >= duration) return setPlaying(false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      m?.pause();
    };
  }, [playing, duration]);
  // While paused the recording goes where the clock is. A seek that arrives
  // during another waits for it, so dragging stays smooth.
  const wanted = useRef<number | null>(null);
  useEffect(() => {
    const m = mediaRef.current;
    if (!m || playing) return;
    const want = Math.min(time + 0.001, duration - 0.001);
    if (m.seeking) wanted.current = want;
    else if (Math.abs(m.currentTime - want) > 0.005) m.currentTime = want;
  }, [time, playing, duration]);
  const attach = (el: HTMLMediaElement | null) => {
    mediaRef.current = el;
  };
  const onSeeked = () => {
    const m = mediaRef.current;
    if (m && wanted.current !== null && !playing) m.currentTime = wanted.current;
    wanted.current = null;
  };

  /* ----------------------------------- Zoom --------------------------------- */

  const maxZoom = Math.max(1, width ? (duration * (TICK_PX / STEPS[0])) / width : 1);
  const content = (width || 760) * zoom;
  const step = stepFor(content / duration);
  const pct = (s: number) => `${(clamp(s, 0, duration) / duration) * 100}%`;
  // What's on screen, in seconds, with half a screen either side.
  const from = width ? (scrollLeft / content) * duration : 0;
  const span = duration / zoom;
  const v0 = Math.max(0, from - span / 2);
  const v1 = Math.min(duration, from + span * 1.5);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let on = true;
    // Once the page's font is in, so names are measured as they are drawn.
    document.fonts.ready.then(() => {
      const pen = document.createElement("canvas").getContext("2d");
      if (!on || !pen || !rootRef.current) return;
      pen.font = `500 ${t.fontSize}px ${getComputedStyle(rootRef.current).fontFamily}`;
      setNameWidths(Object.fromEntries(labels.map((l) => [l.id, pen.measureText(l.name).width])));
    });
    return () => {
      on = false;
    };
  }, [labels, t.fontSize]);
  // Keep the time under the pointer where it was.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const a = anchor.current;
    if (!el || !a) return;
    anchor.current = null;
    el.scrollLeft = (a.time / duration) * width * zoom - a.x;
    setScrollLeft(el.scrollLeft);
  }, [zoom, width, duration]);
  /** Zooms around x (px from the left edge); around the playhead when no x is given. */
  const setZoom = (next: number, x?: number) => {
    const z = clamp(next, 1, maxZoom);
    const el = scrollRef.current;
    if (!el || Math.abs(z - zoom) < 1e-6) return;
    const playX = (time / duration) * content - el.scrollLeft;
    const at = x ?? (playX >= 0 && playX <= width ? playX : width / 2);
    anchor.current = { time: ((el.scrollLeft + at) / content) * duration, x: at };
    setZoomValue(z);
  };
  const zoomBy = useRef<(factor: number, x: number) => void>(() => {});
  useEffect(() => {
    zoomBy.current = (factor, x) => setZoom(zoom * factor, x);
  });
  // Ctrl or ⌘ + scroll, and a trackpad pinch.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy.current(Math.exp(-e.deltaY * 0.0035), e.clientX - el.getBoundingClientRect().left);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  // When zoomed in, turn the page so the playhead stays in view.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!playing || !el || !width || zoom <= 1) return;
    const x = (time / duration) * width * zoom;
    if (x < el.scrollLeft || x > el.scrollLeft + width - 20) el.scrollLeft = Math.max(0, x - width * 0.1);
  }, [playing, time, width, zoom, duration]);

  /* --------------------------------- Editing -------------------------------- */

  const emit = (next: TimelineSegment[]) => {
    if (segments === undefined) setOwnSegments(next);
    onSegmentsChange?.(next);
  };
  const commit = (next: TimelineSegment[]) => {
    setPast((p) => [...p.slice(-49), committed]);
    emit(next);
  };
  const undo = () => {
    const before = past[past.length - 1];
    if (!before) return;
    setPast(past.slice(0, -1));
    setMenu(false);
    emit(before);
  };
  const settle = (id: string, label: string) => {
    setMenu(false);
    // The button pressed goes away, so keep the keyboard here (Ctrl or ⌘ + Z).
    rootRef.current?.focus({ preventScroll: true });
    const s = committed.find((x) => x.id === id);
    if (!s || (s.label === label && !isOpen(s))) return;
    // Going back to what everyone said is agreement again, not a call.
    commit(committed.map((x) => (x.id === id ? { ...x, label, settled: !(x.votes && Object.values(x.votes).every((v) => v === label)) } : x)));
  };
  /** Saves the labels. One that was just added goes straight on the current segment. */
  const changeLabels = (next: TimelineLabel[], added?: string) => {
    setOwnLabels(next);
    onLabelsChange?.(next);
    if (added && current) settle(current.id, added);
  };
  /** On a segment, in an answer, or somewhere Undo could bring it back. */
  const labelInUse = (id: string) => [committed, ...past].some((l) => l.some((s) => s.label === id || Object.values(s.votes ?? {}).includes(id)));
  /** Takes the final label off one segment, however long ago it was given. What people said is untouched. */
  const reopen = (id: string) => {
    setMenu(false);
    rootRef.current?.focus({ preventScroll: true });
    commit(committed.map((x) => (x.id === id ? { ...x, label: answersOf(x)[0]?.label ?? x.label, settled: false } : x)));
  };
  const nextOpen = () => {
    const next = open.find((s) => s.start > (current?.start ?? time)) ?? open[0];
    if (!next) return;
    setPlaying(false);
    seek(next.start);
    // Bring it into view when zoomed in.
    const el = scrollRef.current;
    const x = (next.start / duration) * content;
    if (el && (x < el.scrollLeft || x > el.scrollLeft + width - 60)) el.scrollLeft = Math.max(0, x - width * 0.2);
  };

  const timeAt = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return 0;
    return clamp(((clientX - el.getBoundingClientRect().left + el.scrollLeft) / content) * duration, 0, duration);
  };
  const scrub = (e: PointerEvent) => {
    if (!ready || e.button !== 0) return;
    // On a touch screen a sideways swipe over a zoomed timeline scrolls it.
    seek(timeAt(e.clientX));
    if (e.pointerType === "touch" && zoom > 1) return;
    follow((ev) => seek(timeAt(ev.clientX)), () => {});
  };

  /** Moves one edge. A neighbour that touches it moves too, so no gap opens. */
  const moveEdge = (id: string, side: "start" | "end", to: number): { next: TimelineSegment[]; at: number } => {
    const sorted = [...committed].sort((a, b) => a.start - b.start);
    const i = sorted.findIndex((s) => s.id === id);
    const s = sorted[i];
    const other = sorted[side === "end" ? i + 1 : i - 1];
    const touching = other && Math.abs((side === "end" ? other.start : other.end) - s[side]) < 1e-3;
    const least = Math.max(snap, 0.02);
    const lo = side === "end" ? s.start + least : touching ? other.start + least : (other?.end ?? 0);
    const hi = side === "start" ? s.end - least : touching ? other.end - least : (other?.start ?? duration);
    const at = round(clamp(Math.round(to / snap) * snap, lo, hi));
    return {
      at,
      next: committed.map((x) => (x.id === id ? { ...x, [side]: at } : touching && x.id === other.id ? { ...x, [side === "end" ? "start" : "end"]: at } : x)),
    };
  };
  /** The playhead sits just inside the segment whose edge moves, so it stays the current one. */
  const inside = (side: "start" | "end", at: number) => (side === "end" ? Math.max(0, at - 0.002) : at);
  const dragEdge = (e: PointerEvent, id: string, side: "start" | "end") => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setPlaying(false);
    setMenu(false);
    let next: TimelineSegment[] | null = null;
    follow(
      (ev) => {
        const moved = moveEdge(id, side, timeAt(ev.clientX));
        next = moved.next;
        setDraft(next);
        emitTime(inside(side, moved.at));
      },
      (cancelled) => {
        setDraft(null);
        if (next && !cancelled) commit(next);
      },
    );
  };
  const nudgeEdge = (e: KeyboardEvent, s: TimelineSegment, side: "start" | "end") => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    const moved = moveEdge(s.id, side, s[side] + by * snap * (e.shiftKey ? 10 : 1));
    if (moved.at === s[side]) return;
    commit(moved.next);
    emitTime(inside(side, moved.at));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ready) return;
    if (e.key === "Escape" && menu) {
      e.preventDefault();
      setMenu(false);
      rootRef.current?.querySelector<HTMLElement>(".fdlt-name")?.focus();
    } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && past.length) {
      e.preventDefault();
      undo();
    }
  };
  const onSegmentKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : -1;
    if (!list[to]) return;
    e.preventDefault();
    const row = e.currentTarget.closest(".fdlt-row");
    seek(list[to].start);
    row?.querySelector<HTMLElement>(`[data-segment="${list[to].id}"]`)?.focus();
  };

  // The menu closes when a press lands outside it.
  useEffect(() => {
    if (!menu) return;
    const close = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element).closest?.(".fdlt-pick")) setMenu(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [menu]);

  /* --------------------------------- What's said ----------------------------- */

  const lines = audio?.lines ?? [];
  // The line being said, or the last one said.
  const lineIndex = Math.max(0, lines.findLastIndex((l) => l.start <= time + 1e-6));
  const speaking = !!lines[lineIndex] && time >= lines[lineIndex].start - 1e-6 && time < lines[lineIndex].end;
  const placed = useRef(false);
  useEffect(() => {
    const box = linesRef.current;
    const line = box?.children[lineIndex] as HTMLElement | undefined;
    if (!box || !line) return;
    const still = !placed.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    placed.current = true;
    box.scrollTo({ top: line.offsetTop - (box.clientHeight - line.offsetHeight) / 2, behavior: still ? "auto" : "smooth" });
  }, [lineIndex, variant, size]);

  /* ---------------------------------- Drawing -------------------------------- */

  const ticks: number[] = [];
  for (let i = Math.floor(v0 / step); i * step <= v1 + 1e-9 && ticks.length < 200; i++) ticks.push(round(i * step));

  // Frames for what's in view, each about as wide as its height allows.
  const frames = (() => {
    const film = video?.filmstrip;
    if (!film) return [];
    const count = Math.max(1, Math.round(content / (t.mediaHeight * aspect)));
    const out: { left: number; width: number; frame: number }[] = [];
    for (let i = Math.floor((v0 / duration) * count); i < Math.min(count, Math.ceil((v1 / duration) * count)); i++) out.push({ left: i / count, width: 1 / count, frame: Math.min(film.frames - 1, Math.floor(((i + 0.5) / count) * film.frames)) });
    return out;
  })();

  // A bar every 4px. With two channels, one goes up from the middle and one down.
  const wave = (() => {
    if (!audio) return null;
    const count = Math.max(24, Math.min(900, Math.round((((v1 - v0) / duration) * content) / 4)));
    const two = audio.channels.length > 1;
    let said = "";
    let ahead = "";
    for (let i = 0; i < count; i++) {
      const a = v0 + ((v1 - v0) * i) / count;
      const b = v0 + ((v1 - v0) * (i + 1)) / count;
      const [up, down] = audio.channels.slice(0, 2).map(({ peaks }) => {
        let peak = 0;
        for (let k = Math.floor((a / duration) * peaks.length); k < Math.max(Math.floor((a / duration) * peaks.length) + 1, (b / duration) * peaks.length); k++) peak = Math.max(peak, peaks[k] ?? 0);
        return round(Math.max(0.6, peak * 48));
      });
      const bar = `M${i + 0.25} ${50 - up}h.5V${50 + (two ? down : up)}h-.5z`;
      if ((a + b) / 2 <= time) said += bar;
      else ahead += bar;
    }
    return { count, said, ahead };
  })();

  const answers = current ? answersOf(current) : [];
  const split = !!current && isOpen(current);
  const decided = !!current && isDecided(current);

  /** The button that was pressed goes away, so the keyboard carries on from the label. */
  const toName = () => rootRef.current?.querySelector<HTMLElement>(".fdlt-name")?.focus();

  const picker = current && (
    <span className="fdlt-pick">
      {canEdit ? (
        <button type="button" className="fdlt-name" aria-haspopup="menu" aria-expanded={menu} title="Change label" onClick={() => { setPlaying(false); setMenu(!menu); }}>
          {split ? "Which is it?" : labelOf(current.label).name}
          <ChevronDown aria-hidden />
        </button>
      ) : (
        <span className="fdlt-name">
          {split ? "To settle" : labelOf(current.label).name}
        </span>
      )}
      {menu && canEdit && (
        <LabelMenu
          labels={labels}
          value={split ? null : current.label}
          onPick={(id) => settle(current.id, id)}
          onLabels={fixedLabels ? undefined : changeLabels}
          inUse={labelInUse}
          note={(id) => (split || decided) && <Faces people={peopleOf(answers.find((a) => a.label === id)?.people ?? [])} />}
        />
      )}
    </span>
  );

  const undoFinal = current && decided && canEdit && (
    <button type="button" className="fdlt-undo" onClick={() => { reopen(current.id); toName(); }} title="Go back to what reviewers marked">
      <Undo2 aria-hidden />
      Undo final label
    </button>
  );

  const nextButton = (label: string) =>
    ready &&
    open.length > 0 && (
      <button type="button" className="fdlt-btn fdlt-next" onClick={nextOpen} title="Go to the next one people differ on">
        {label}
        <ChevronRight aria-hidden />
      </button>
    );

  const agreement = !answers.length
    ? null
    : answers[0].people.length === 1
      ? `Labelled by ${peopleOf(answers[0].people)[0].name.split(" ")[0]}`
      : `All ${answers[0].people.length} agree`;

  return (
    <div
      ref={rootRef}
      className={className ? `fdlt ${className}` : "fdlt"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      data-media={video ? "video" : audio ? "audio" : undefined}
      data-playing={playing || undefined}
      data-expanded={(video && expanded) || undefined}
      data-dragging={draft ? true : undefined}
      role="group"
      tabIndex={-1}
      aria-label="Label timeline"
      aria-busy={status === "loading" || undefined}
      style={labelTimelineTokensToStyle(t)}
      onKeyDown={onKeyDown}
    >
      {audio?.src && (
        <audio ref={attach} preload="metadata" onSeeked={onSeeked}>
          {[audio.src].flat().map((s) => (
            <source key={s} src={s} />
          ))}
        </audio>
      )}

      {variant === "full" && (
        <header className="fdlt-head">
          {ready ? <strong>{!list.length ? "No labels yet" : open.length ? `${list.length - open.length} of ${list.length} labels settled` : "All labels settled"}</strong> : <span className="fdlt-wait" />}
          {nextButton("Settle next")}
        </header>
      )}

      {variant === "full" && (
        <div className="fdlt-top">
          {video && (
            <div className="fdlt-picture" style={{ aspectRatio: aspect }}>
              {ready && (
                <video ref={attach} poster={video.poster} preload="auto" muted playsInline onSeeked={onSeeked} onClick={toggle} aria-hidden>
                  {[video.src].flat().map((s) => (
                    <source key={s} src={s} />
                  ))}
                </video>
              )}
              {ready && (
                <button type="button" className="fdlt-expand" aria-pressed={expanded} aria-label="Bigger picture" title={expanded ? "Smaller picture" : "Bigger picture"} onClick={() => setExpanded(!expanded)}>
                  {expanded ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
                </button>
              )}
            </div>
          )}
          {audio && lines.length > 0 && (
            <div className="fdlt-script">
              <div className="fdlt-words" ref={linesRef}>
                {ready &&
                  lines.map((l, i) => (
                    <button key={l.start} type="button" data-now={(i === lineIndex && speaking) || undefined} aria-current={(i === lineIndex && speaking) || undefined} onClick={() => seek(l.start)}>
                      <span>{(l.speaker !== lines[i - 1]?.speaker || (i === lineIndex && speaking)) && l.speaker}</span>
                      {l.text}
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="fdlt-moment">
            {ready && !current && <p className="fdlt-quiet">Nothing is labelled here.</p>}
            {split && !canEdit ? <p className="fdlt-ask">People differ here</p> : picker}
            {current && answers.length > 0 && (
              <div className="fdlt-panel">
                <header>
                  Reviewers marked
                  {undoFinal}
                </header>
                {split && canEdit ? (
                  <div className="fdlt-answers">
                    {answers.map((a) => (
                      <button key={a.label} type="button" onClick={() => { settle(current.id, a.label); toName(); }} aria-label={`Choose ${labelOf(a.label).name}, said by ${listOf(peopleOf(a.people).map((p) => p.name))}`}>
                        <b>{labelOf(a.label).name}</b>
                        <Faces people={peopleOf(a.people)} />
                        <span>Choose</span>
                      </button>
                    ))}
                  </div>
                ) : split || decided ? (
                  // Once it is settled this is a record, not a choice.
                  <ul className="fdlt-record">
                    {answers.map((a) => (
                      <li key={a.label}>
                        <b>{labelOf(a.label).name}</b>
                        <Faces people={peopleOf(a.people)} />
                        <span>{listOf(peopleOf(a.people).map((p) => p.name.split(" ")[0]))}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="fdlt-record">
                    <li>
                      <Faces people={peopleOf(answers.flatMap((a) => a.people))} />
                      <span>{agreement}</span>
                    </li>
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="fdlt-bar">
        <button type="button" className="fdlt-btn fdlt-play" onClick={toggle} disabled={!ready} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <span className="fdlt-clock">
          {formatTimecode(time)} <span>/ {formatTimecode(duration)}</span>
        </span>
        {variant === "strip" && picker}
        {variant === "strip" && undoFinal}
        <span className="fdlt-gap" />
        {past.length > 0 && (
          <button type="button" className="fdlt-btn" onClick={undo} aria-label="Undo" title="Undo last change">
            <Undo2 aria-hidden />
          </button>
        )}
        <span className="fdlt-zoom">
          <button type="button" className="fdlt-btn" onClick={() => setZoom(zoom / 2)} disabled={!ready || zoom <= 1} aria-label="Zoom out" title="Zoom out">
            <Minus aria-hidden />
          </button>
          <button type="button" className="fdlt-btn" onClick={() => setZoom(zoom * 2)} disabled={!ready || zoom >= maxZoom} aria-label="Zoom in" title="Zoom in">
            <Plus aria-hidden />
          </button>
        </span>
        {variant === "strip" && nextButton(`${open.length} to settle`)}
      </div>

      <div className="fdlt-time">
        <div className="fdlt-scroll" ref={scrollRef} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
          <div className="fdlt-canvas" style={{ width: `${zoom * 100}%`, touchAction: zoom > 1 ? "pan-x pan-y" : "pan-y" }} onPointerDown={scrub}>
            <div className="fdlt-ruler" aria-hidden>
              {ticks.map((s) => ((duration - s) / duration) * content > 34 && (
                <span key={s} style={{ left: pct(s) }}>
                  {formatTimecode(s, decimalsFor(step))}
                </span>
              ))}
            </div>

            {(video?.filmstrip || audio) && (
              <div className="fdlt-media" title={audio && audio.channels.length > 1 ? `${audio.channels[0].name} above, ${audio.channels[1].name} below` : undefined}>
                {ready &&
                  video?.filmstrip &&
                  frames.map((f) => (
                    <span
                      key={f.left}
                      className="fdlt-frame"
                      style={{
                        left: `${f.left * 100}%`,
                        width: `${f.width * 100}%`,
                        backgroundImage: `url(${video.filmstrip!.src})`,
                        // One frame fills the slot's height; the middle of it shows.
                        backgroundSize: `${t.mediaHeight * aspect * video.filmstrip!.frames}px 100%`,
                        backgroundPosition: `${(f.width * content) / 2 - (f.frame + 0.5) * t.mediaHeight * aspect}px 0`,
                      }}
                    />
                  ))}
                {ready && wave && (
                  <svg className="fdlt-wave" viewBox={`0 0 ${wave.count} 100`} preserveAspectRatio="none" style={{ left: pct(v0), width: pct(v1 - v0) }} aria-hidden>
                    <path d={wave.said} />
                    <path d={wave.ahead} data-ahead />
                  </svg>
                )}
              </div>
            )}

            <div className="fdlt-row" role="group" aria-label="Labels" data-empty={(ready && list.length === 0) || undefined}>
              {ready &&
                list.map((s, i) =>
                  s.end < v0 || s.start > v1 ? null : (
                    <Block
                      key={s.id}
                      segment={s}
                      labelOf={labelOf}
                      on={s.id === current?.id}
                      duration={duration}
                      fits={((s.end - s.start) / duration) * content >= (isOpen(s) ? 24 : (nameWidths[s.label] ?? labelOf(s.label).name.length * t.fontSize * 0.55) + 19)}
                      editable={canEdit}
                      dragging={!!draft}
                      onGo={() => seek(s.start)}
                      onArrow={(e) => onSegmentKey(e, i)}
                      onEdgeDrag={(e, side) => dragEdge(e, s.id, side)}
                      onEdgeKey={(e, side) => nudgeEdge(e, s, side)}
                    />
                  ),
                )}
            </div>

            {ready && <span className="fdlt-playhead" style={{ left: pct(time) }} aria-hidden />}
          </div>
        </div>
      </div>
    </div>
  );
}
