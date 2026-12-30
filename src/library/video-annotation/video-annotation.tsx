"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Diamond, Pause, Pencil, Play, Plus, Trash2, Undo2 } from "lucide-react";
import type { VideoAnnotationProps, VideoAnnotationSize, VideoAnnotationTokens, VideoAnnotationVariant, VideoBox, VideoLabel, VideoObject } from "./types";
import "./video-annotation.css";

export const VIDEO_ANNOTATION_BASE_TOKENS: VideoAnnotationTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  stripHeight: 40,
  laneHeight: 40,
  nameWidth: 104,
  lineWidth: 2,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  accent: "#ee4023",
};

export const VIDEO_ANNOTATION_SIZES: Record<VideoAnnotationSize, Partial<VideoAnnotationTokens>> = {
  sm: { padding: 14, fontSize: 12, stripHeight: 30, laneHeight: 34, nameWidth: 88 },
  md: { padding: 18, fontSize: 13, stripHeight: 40, laneHeight: 40, nameWidth: 104 },
  lg: { padding: 22, fontSize: 14.5, stripHeight: 52, laneHeight: 46, nameWidth: 128 },
};

export const VIDEO_ANNOTATION_VARIANTS: Record<VideoAnnotationVariant, { label: string; description: string }> = {
  editor: { label: "Editor", description: "Frame, filmstrip and a row per object" },
  strip: { label: "Filmstrip", description: "Frame and filmstrip, no rows" },
  frame: { label: "Frame only", description: "Just the footage, with play over it" },
};

export function resolveVideoAnnotationTokens(size: VideoAnnotationSize = "md", overrides?: Partial<VideoAnnotationTokens>): VideoAnnotationTokens {
  return { ...VIDEO_ANNOTATION_BASE_TOKENS, ...VIDEO_ANNOTATION_SIZES[size], ...overrides };
}

export function videoAnnotationTokensToStyle(t: Partial<VideoAnnotationTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdva-radius": px(t.radius),
    "--fdva-pad": px(t.padding),
    "--fdva-font": px(t.fontSize),
    "--fdva-strip": px(t.stripHeight),
    "--fdva-lane": px(t.laneHeight),
    "--fdva-names": px(t.nameWidth),
    "--fdva-line": px(t.lineWidth),
    "--fdva-bg": t.background,
    "--fdva-border": t.borderColor,
    "--fdva-text": t.textColor,
    "--fdva-muted": t.mutedColor,
    "--fdva-primary": t.primaryColor,
    "--fdva-on-primary": t.primaryTextColor,
    "--fdva-accent": t.accent,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/* ------------------------------- Boxes in time ------------------------------ */

/** Where an object's box is at a moment, or null when the object is off screen. */
export function boxAt(object: VideoObject, time: number): VideoBox | null {
  if (time < object.from - 1e-3 || time > object.to + 1e-3) return null;
  const keys = object.keyframes;
  const next = keys.findIndex((k) => k.t > time);
  if (next === 0) return keys[0];
  if (next === -1) return keys[keys.length - 1];
  const a = keys[next - 1];
  const b = keys[next];
  const u = (time - a.t) / (b.t - a.t);
  const mix = (p: number, q: number) => p + (q - p) * u;
  return { x: mix(a.x, b.x), y: mix(a.y, b.y), w: mix(a.w, b.w), h: mix(a.h, b.h) };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 1e4) / 1e4;
const keyIndex = (o: VideoObject, time: number, fps: number) => o.keyframes.findIndex((k) => Math.abs(k.t - time) < 0.5 / fps);

/** The object with a keyframe at `time`, replacing one already on that frame. */
function withKey(o: VideoObject, time: number, box: VideoBox, fps: number): VideoObject {
  const key = { t: round(time), x: round(box.x), y: round(box.y), w: round(box.w), h: round(box.h) };
  const rest = o.keyframes.filter((k) => Math.abs(k.t - time) >= 0.5 / fps);
  return { ...o, keyframes: [...rest, key].sort((a, b) => a.t - b.t) };
}

const clock = (s: number) => {
  const tenths = Math.floor(Math.max(0, s) * 10 + 1e-6);
  return `${Math.floor(tenths / 600)}:${String(Math.floor((tenths % 600) / 10)).padStart(2, "0")}.${tenths % 10}`;
};
const pct = (v: number) => `${v * 100}%`;
const EDGES = ["n", "e", "s", "w", "nw", "ne", "se", "sw"] as const;
type Edge = (typeof EDGES)[number];

/** Follows the pointer until it is let go. */
function follow(onMove: (e: globalThis.PointerEvent) => void, onEnd: () => void) {
  const end = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    onEnd();
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

/** White on a dark label, dark on a light one. */
const inkOn = (color: string) => {
  const hex = /^#([\da-f]{6})$/i.exec(color)?.[1];
  if (!hex) return undefined;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128 ? "#ffffff" : undefined;
};

/** Colours offered for a new label. Any other can be mixed. */
const LABEL_COLORS = ["#5ac8fa", "#ffd84a", "#8fe388", "#c9a7ff", "#ff9b7a", "#ff9ecb", "#5fe0cf", "#9db4ff", "#ffb84d", "#d9c7a8", "#e3e4e8"];

interface LabelMenuProps {
  labels: VideoLabel[];
  /** The label it has now; null when that is still open. */
  value: string | null;
  onPick: (id: string) => void;
  /** Leave out to keep to the labels given. */
  onLabels?: (labels: VideoLabel[], added?: string) => void;
  /** Labels in use can be renamed and recoloured, but not deleted. */
  inUse: (id: string) => boolean;
  "data-up"?: boolean;
  "data-end"?: boolean;
}

/** Pick a label, add one, or change one. */
function LabelMenu({ labels, value, onPick, onLabels, inUse, ...place }: LabelMenuProps) {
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
        className="fdva-menu fdva-form"
        role="dialog"
        aria-label={form.id ? "Edit label" : "New label"}
        // Typing here is only typing: no shortcuts. Escape still closes it.
        onKeyDown={(e) => e.key !== "Escape" && e.stopPropagation()}
      >
        <span className="fdva-field">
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
        <span className="fdva-colors" role="group" aria-label="Colour">
          {LABEL_COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={form.color === c} style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
          ))}
          <label title="Any colour" data-on={!LABEL_COLORS.includes(form.color) || undefined}>
            <input type="color" aria-label="Any colour" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </label>
        </span>
        <span className="fdva-actions">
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
          <button type="button" className="fdva-save" disabled={!name || taken} onClick={save}>
            {form.id ? "Save" : "Add"}
          </button>
        </span>
      </span>
    );

  return (
    <span {...place} className="fdva-menu" role="menu" aria-label="Label">
      <span className="fdva-options" role="none">
        {labels.map((l) => (
          <span key={l.id} className="fdva-option" role="none">
            <button type="button" role="menuitemradio" aria-checked={l.id === value} autoFocus={l.id === value} onClick={() => onPick(l.id)}>
              <i style={{ background: l.color }} />
              {l.name}
              {l.id === value && <Check aria-hidden />}
            </button>
            {onLabels && (
              <button type="button" className="fdva-edit" aria-label={`Edit ${l.name}`} title="Change name or colour" onClick={() => setForm(l)}>
                <Pencil aria-hidden />
              </button>
            )}
          </span>
        ))}
      </span>
      {onLabels && (
        <button type="button" className="fdva-add" autoFocus={back} onClick={() => setForm({ name: "", color: LABEL_COLORS.find((c) => !labels.some((l) => l.color.toLowerCase() === c)) ?? LABEL_COLORS[0] })}>
          <Plus aria-hidden />
          New label
        </button>
      )}
    </span>
  );
}

export function VideoAnnotation({
  src,
  poster,
  duration,
  fps = 30,
  aspectRatio = 16 / 9,
  filmstrip,
  labels: givenLabels,
  onLabelsChange,
  fixedLabels = false,
  objects,
  defaultObjects = [],
  onObjectsChange,
  selectedId,
  defaultSelectedId = null,
  onSelectedChange,
  currentTime,
  defaultTime = 0,
  onTimeChange,
  speeds = [0.25, 0.5, 1, 2],
  readOnly = false,
  showPath = true,
  onRetry,
  variant = "editor",
  size = "md",
  status = "ready",
  tokens,
  className,
}: VideoAnnotationProps) {
  const t = resolveVideoAnnotationTokens(size, tokens);
  const sources = src === undefined ? [] : Array.isArray(src) ? src : [src];

  const [ownObjects, setOwnObjects] = useState(defaultObjects);
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelectedId);
  const [ownTime, setOwnTime] = useState(defaultTime);
  /** Objects as they look mid-drag; written back once, when the drag ends. */
  const [draft, setDraft] = useState<VideoObject[] | null>(null);
  const [past, setPast] = useState<VideoObject[][]>([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [ownLabels, setOwnLabels] = useState<VideoLabel[] | null>(null);
  // Kept here until somebody else does.
  const labels = (!onLabelsChange && ownLabels) || givenLabels;
  /** The box being drawn, before it becomes an object. */
  const [sketch, setSketch] = useState<VideoBox | null>(null);
  const [dragging, setDragging] = useState(false);
  const [stripWidth, setStripWidth] = useState(0);
  const [lastLabel, setLastLabel] = useState(givenLabels[0]?.id ?? "");

  const committed = objects ?? ownObjects;
  const list = draft ?? committed;
  const time = clamp(currentTime ?? ownTime, 0, duration);
  const selected = list.find((o) => o.id === (selectedId === undefined ? ownSelected : selectedId)) ?? null;
  const state = failed && status === "ready" ? "error" : status;
  const ready = state === "ready";
  const canEdit = ready && !readOnly;

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSeek = useRef<number | null>(null);

  /* ---------------------------------- Clock --------------------------------- */

  const emitTime = (s: number) => {
    const v = clamp(s, 0, duration);
    if (currentTime === undefined) setOwnTime(v);
    onTimeChange?.(v);
  };
  /** Moves to the start of the nearest frame. */
  const seek = (s: number) => {
    const v = clamp(Math.round(s * fps) / fps, 0, duration);
    if (playing && videoRef.current) videoRef.current.currentTime = v;
    emitTime(v);
  };
  /** Stops playback so an edit lands on the frame people are looking at. Returns that frame's time. */
  const hold = () => {
    if (!playing) return time;
    const v = videoRef.current;
    const at = v ? Math.floor(v.currentTime * fps + 1e-3) / fps : Math.round(time * fps) / fps;
    setPlaying(false);
    emitTime(at);
    return at;
  };
  const toggle = () => {
    if (!ready) return;
    if (playing) return void hold();
    setMenu(false);
    if (time >= duration - 1.5 / fps) {
      emitTime(0);
      if (videoRef.current) videoRef.current.currentTime = 0;
    }
    setPlaying(true);
  };

  const live = useRef({ emitTime, time });
  useEffect(() => {
    live.current = { emitTime, time };
  });
  // The video leads while it plays. Without one, a plain clock does.
  useEffect(() => {
    if (!playing) return;
    const v = videoRef.current;
    let on = true;
    let raf = 0;
    let last = 0;
    let at = live.current.time;
    if (v) {
      v.playbackRate = speed;
      v.play().catch(() => on && setPlaying(false));
    }
    const tick = (now: number) => {
      at = v ? v.currentTime : at + (last ? (now - last) / 1000 : 0) * speed;
      last = now;
      live.current.emitTime(at);
      if (v ? v.ended : at >= duration) return setPlaying(false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      v?.pause();
    };
  }, [playing, speed, duration]);
  // While paused the video goes where the clock is. Seeks that arrive during a
  // seek wait for it, so dragging the filmstrip stays smooth.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || playing) return;
    const want = Math.min(time + 0.5 / fps, duration - 0.001);
    if (v.seeking) pendingSeek.current = want;
    else if (Math.abs(v.currentTime - want) > 0.4 / fps) v.currentTime = want;
  }, [time, playing, fps, duration]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStripWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [variant]);

  /* --------------------------------- Editing -------------------------------- */

  const select = (id: string | null) => {
    if (selectedId === undefined) setOwnSelected(id);
    if (id !== selected?.id) {
      setMenu(false);
      onSelectedChange?.(id);
    }
  };
  const emit = (next: VideoObject[]) => {
    if (objects === undefined) setOwnObjects(next);
    onObjectsChange?.(next);
  };
  const commit = (next: VideoObject[]) => {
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
  const change = (id: string, fn: (o: VideoObject) => VideoObject) => committed.map((o) => (o.id === id ? fn(o) : o));

  const labelOf = (id: string): VideoLabel => labels.find((l) => l.id === id) ?? { id, name: id, color: "#d9dade" };
  const nameOf = (o: VideoObject) => {
    if (o.name) return o.name;
    const same = list.filter((x) => x.label === o.label);
    return same.length > 1 ? `${labelOf(o.label).name} ${same.indexOf(o) + 1}` : labelOf(o.label).name;
  };

  const add = (box: VideoBox, at: number) => {
    let n = committed.length + 1;
    while (committed.some((o) => o.id === `box-${n}`)) n++;
    const id = `box-${n}`;
    commit([...committed, withKey({ id, label: lastLabel, from: round(at), to: duration, keyframes: [] }, at, box, fps)]);
    select(id);
    setMenu(true);
  };
  const remove = (id: string) => {
    commit(committed.filter((o) => o.id !== id));
    select(null);
    setMenu(false);
    rootRef.current?.focus();
  };
  const relabel = (id: string, label: string) => {
    setLastLabel(label);
    setMenu(false);
    if (committed.find((o) => o.id === id)?.label !== label) commit(change(id, (o) => ({ ...o, label })));
  };

  /** Saves the labels. One that was just added goes straight on the selected box. */
  const changeLabels = (next: VideoLabel[], added?: string) => {
    setOwnLabels(next);
    onLabelsChange?.(next);
    if (!next.some((l) => l.id === lastLabel)) setLastLabel(next[0]?.id ?? "");
    if (added && selected) relabel(selected.id, added);
  };
  /** On a box, or somewhere Undo could bring it back. */
  const labelInUse = (id: string) => [committed, ...past].some((l) => l.some((o) => o.label === id));

  /** Moves a box, or resizes it when an edge is given. Lands as a keyframe on the current frame. */
  const grab = (e: PointerEvent, o: VideoObject, edge?: Edge) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const at = hold();
    select(o.id);
    const box = boxAt(o, at);
    const r = stageRef.current?.getBoundingClientRect();
    if (!canEdit || !box || !r) return;
    const { clientX, clientY } = e;
    let next: VideoObject[] | null = null;
    follow(
      (ev) => {
        const dx = ev.clientX - clientX;
        const dy = ev.clientY - clientY;
        if (!next && Math.hypot(dx, dy) < 3) return;
        const fx = dx / r.width;
        const fy = dy / r.height;
        let to: VideoBox;
        if (edge) {
          const xs = [box.x + (edge.includes("w") ? fx : 0), box.x + box.w + (edge.includes("e") ? fx : 0)].map((v) => clamp(v, 0, 1)).sort((a, b) => a - b);
          const ys = [box.y + (edge.includes("n") ? fy : 0), box.y + box.h + (edge.includes("s") ? fy : 0)].map((v) => clamp(v, 0, 1)).sort((a, b) => a - b);
          to = { x: xs[0], y: ys[0], w: Math.max(0.006, xs[1] - xs[0]), h: Math.max(0.01, ys[1] - ys[0]) };
        } else {
          to = { ...box, x: clamp(box.x + fx, 0, 1 - box.w), y: clamp(box.y + fy, 0, 1 - box.h) };
        }
        next = change(o.id, (x) => withKey(x, at, to, fps));
        setMenu(false);
        setDragging(true);
        setDraft(next);
      },
      () => {
        setDragging(false);
        setDraft(null);
        if (next) commit(next);
      },
    );
  };

  const draw = (e: PointerEvent) => {
    if (e.button !== 0 || !ready) return;
    const at = hold();
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    const point = (ev: { clientX: number; clientY: number }) => [clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)];
    const [x0, y0] = point(e);
    let box: VideoBox | null = null;
    follow(
      (ev) => {
        if (!canEdit) return;
        const [x1, y1] = point(ev);
        const b = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
        box = b.w * r.width > 6 && b.h * r.height > 6 ? b : null;
        if (box) select(null);
        setDragging(!!box);
        setSketch(box);
      },
      () => {
        setSketch(null);
        setDragging(false);
        if (box) add(box, at);
        else select(null);
      },
    );
  };

  const scrub = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !ready) return;
    const r = e.currentTarget.getBoundingClientRect();
    const to = (x: number) => seek(((x - r.left) / r.width) * duration);
    to(e.clientX);
    follow((ev) => to(ev.clientX), () => {});
  };

  /** Drags the moment an object comes on or goes off screen. */
  const trim = (e: PointerEvent<HTMLElement>, o: VideoObject, side: "from" | "to") => {
    if (e.button !== 0) return;
    e.stopPropagation();
    hold();
    select(o.id);
    const r = e.currentTarget.closest("[data-lane]")?.getBoundingClientRect();
    if (!canEdit || !r) return;
    let next: VideoObject[] | null = null;
    follow(
      (ev) => {
        const at = clamp(Math.round(((ev.clientX - r.left) / r.width) * duration * fps) / fps, 0, duration);
        const v = round(side === "from" ? Math.min(at, o.to - 1 / fps) : Math.max(at, o.from + 1 / fps));
        next = change(o.id, (x) => ({ ...x, [side]: v }));
        setDraft(next);
        seek(v);
      },
      () => {
        setDraft(null);
        if (next) commit(next);
      },
    );
  };

  const box = selected && boxAt(selected, time);
  const atKey = selected ? keyIndex(selected, time, fps) : -1;
  const before = selected?.keyframes.filter((k) => k.t < time - 0.5 / fps).pop();
  const after = selected?.keyframes.find((k) => k.t > time + 0.5 / fps);
  const toggleKey = () => {
    if (!selected || !box) return;
    if (atKey === -1) commit(change(selected.id, (o) => withKey(o, time, box, fps)));
    else if (selected.keyframes.length > 1) commit(change(selected.id, (o) => ({ ...o, keyframes: o.keyframes.filter((_, i) => i !== atKey) })));
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!ready) return;
    const el = e.target as HTMLElement;
    const run = (fn: () => void) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    };
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !readOnly) return run(undo);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && (menu || selected)) return run(() => (menu ? setMenu(false) : select(null)));
    if (e.key === "," || e.key === ".") return run(() => seek(hold() + (e.key === "," ? -1 : 1) / fps));
    if (e.key === " " && el.tagName !== "BUTTON") return run(toggle);
    if ((e.key === "Delete" || e.key === "Backspace") && selected && canEdit) return run(() => remove(selected.id));
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!arrow) return;
    if (el.closest("[role=menu]")) {
      const items = [...el.closest("[role=menu]")!.querySelectorAll<HTMLElement>("[role=menuitemradio], .fdva-add")];
      return run(() => items[(items.indexOf(el) + (arrow[0] + arrow[1]) + items.length) % items.length].focus());
    }
    if (el.dataset.box && selected && box && canEdit) {
      const by = e.shiftKey ? 0.01 : 0.002;
      return run(() => {
        const at = hold();
        const from = boxAt(selected, at) ?? box;
        commit(change(selected.id, (o) => withKey(o, at, { ...from, x: clamp(from.x + arrow[0] * by, 0, 1 - from.w), y: clamp(from.y + arrow[1] * by, 0, 1 - from.h) }, fps)));
      });
    }
    if (arrow[0] && el.getAttribute("role") === "slider") run(() => seek(hold() + (arrow[0] * (e.shiftKey ? fps : 1)) / fps));
  };

  /* ---------------------------------- Parts --------------------------------- */

  const visible = list
    .map((o) => ({ o, box: boxAt(o, time) }))
    .filter((v): v is { o: VideoObject; box: VideoBox } => !!v.box)
    // Small boxes sit on top of the big ones they are inside of.
    .sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h);
  const tagged = dragging && !selected ? undefined : (visible.find((v) => v.o.id === hovered && v.o.id !== selected?.id) ?? undefined);
  const current = visible.find((v) => v.o.id === selected?.id);
  const path = showPath && ready && selected && selected.keyframes.length > 1 ? selected.keyframes.map((k) => ({ t: k.t, x: (k.x + k.w / 2) * 100, y: (k.y + k.h / 2) * 100 })) : null;
  const here = box ? { t: time, x: (box.x + box.w / 2) * 100, y: (box.y + box.h / 2) * 100 } : null;
  const line = (points: { x: number; y: number }[]) => points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");

  /** Tags sit above their box, or inside it at the top of the frame, and never run off the right. */
  const tagPlace = (b: VideoBox): CSSProperties => ({
    top: pct(b.y),
    ...(b.x > 0.72 ? { right: pct(1 - b.x - b.w) } : { left: pct(b.x) }),
    transform: b.y > 0.08 ? "translateY(calc(-100% - 5px))" : "translateY(5px)",
  });

  const measured = sketch ?? (dragging ? box : null);
  const pixels = measured && sizeText(measured, aspectRatio);

  const slots = filmstrip && stripWidth ? Math.max(1, Math.round(stripWidth / (t.stripHeight * aspectRatio))) : 0;
  // A time every 76px or more, on whole seconds.
  const every = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => (s / duration) * stripWidth >= 76) ?? 600;
  const ticks = stripWidth ? Array.from({ length: Math.floor(duration / every) + 1 }, (_, i) => i * every).filter((s) => ((duration - s) / duration) * stripWidth > 34) : [];
  const PlayIcon = playing ? Pause : Play;
  const playButton = (
    <button type="button" className="fdva-btn fdva-play" onClick={toggle} disabled={!ready} aria-label={playing ? "Pause" : "Play"}>
      <PlayIcon aria-hidden />
    </button>
  );

  return (
    <div
      ref={rootRef}
      className={className ? `fdva ${className}` : "fdva"}
      data-variant={variant}
      data-size={size}
      data-status={state}
      data-playing={playing || undefined}
      data-dragging={dragging || undefined}
      data-readonly={!canEdit || undefined}
      style={{ ...videoAnnotationTokensToStyle(t), ["--fdva-at" as string]: time / duration }}
      role="group"
      aria-label="Video annotation"
      tabIndex={-1}
      onKeyDown={onKey}
    >
      {variant !== "frame" && (
        <header className="fdva-head">
          {state === "loading" ? <span className="fdva-wait" /> : <strong>{list.length ? `${list.length} ${list.length === 1 ? "thing" : "things"} labelled` : "Nothing labelled yet"}</strong>}
          {!readOnly && state !== "error" && (
            <button type="button" className="fdva-btn fdva-new" disabled={!ready} title="Add a box, or drag on the frame" onClick={() => add({ x: 0.42, y: 0.38, w: 0.16, h: 0.24 }, hold())}>
              <Plus aria-hidden />
              Add box
            </button>
          )}
        </header>
      )}
      <div
        ref={stageRef}
        className="fdva-stage"
        style={{ aspectRatio }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
          e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
        }}
      >
        {sources.length > 0 && state !== "error" ? (
          <video
            ref={videoRef}
            poster={poster}
            preload="auto"
            muted
            playsInline
            tabIndex={-1}
            aria-hidden
            onSeeked={(e) => {
              if (pendingSeek.current === null) return;
              e.currentTarget.currentTime = pendingSeek.current;
              pendingSeek.current = null;
            }}
          >
            {sources.map((s, i) => (
              <source key={s} src={s} onError={i === sources.length - 1 ? () => setFailed(true) : undefined} />
            ))}
          </video>
        ) : (
          // Plain <img>: the library stays framework-free.
          // eslint-disable-next-line @next/next/no-img-element
          poster && <img src={poster} alt="" draggable={false} />
        )}

        {ready && <div className="fdva-surface" onPointerDown={draw} />}

        {path && (
          <svg className="fdva-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <polyline data-ahead points={line([...(here ? [here] : []), ...path.filter((p) => p.t > time)])} />
            <polyline points={line([...path.filter((p) => p.t <= time), ...(here ? [here] : [])])} />
            {path.map((p) => (
              <path key={p.t} data-ahead={p.t > time || undefined} d={`M${p.x} ${p.y}h0`} />
            ))}
          </svg>
        )}

        {ready &&
          visible.map(({ o, box: b }) => {
            const on = o.id === selected?.id;
            return (
              <button
                key={o.id}
                type="button"
                className="fdva-box"
                data-box={o.id}
                data-selected={on || undefined}
                data-hovered={o.id === hovered || undefined}
                data-key={keyIndex(o, time, fps) !== -1 || undefined}
                aria-pressed={on}
                aria-label={`${nameOf(o)}, ${clock(o.from)} to ${clock(o.to)}`}
                style={{ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h), ["--c" as string]: labelOf(o.label).color }}
                onPointerDown={(e) => grab(e, o)}
                onPointerEnter={() => setHovered(o.id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && select(o.id)}
              >
                {on && canEdit && EDGES.map((edge) => <i key={edge} data-edge={edge} onPointerDown={(e) => grab(e, o, edge)} />)}
              </button>
            );
          })}

        {ready && tagged && (
          <span className="fdva-tag" style={{ ...tagPlace(tagged.box), ["--c" as string]: labelOf(tagged.o.label).color, color: inkOn(labelOf(tagged.o.label).color) }}>
            <span>{nameOf(tagged.o)}</span>
          </span>
        )}
        {ready && current && !dragging && (
          <span className="fdva-tag" data-current style={{ ...tagPlace(current.box), ["--c" as string]: labelOf(current.o.label).color, color: inkOn(labelOf(current.o.label).color) }}>
            {canEdit ? (
              <>
                <button type="button" aria-haspopup="menu" aria-expanded={menu} title="Change label" onClick={() => { hold(); setMenu(!menu); }}>
                  {nameOf(current.o)}
                  <ChevronDown aria-hidden />
                </button>
                <button type="button" aria-label={`Delete ${nameOf(current.o)}`} title="Delete" onClick={() => remove(current.o.id)}>
                  <Trash2 aria-hidden />
                </button>
              </>
            ) : (
              <span>{nameOf(current.o)}</span>
            )}
            {menu && canEdit && (
              <LabelMenu
                data-up={current.box.y > 0.5 || undefined}
                data-end={current.box.x > 0.72 || undefined}
                labels={labels}
                value={current.o.label}
                onPick={(id) => relabel(current.o.id, id)}
                onLabels={fixedLabels ? undefined : changeLabels}
                inUse={labelInUse}
              />
            )}
          </span>
        )}

        {sketch && <span className="fdva-sketch" style={{ left: pct(sketch.x), top: pct(sketch.y), width: pct(sketch.w), height: pct(sketch.h), ["--c" as string]: labelOf(lastLabel).color }} />}
        {measured && pixels && (
          <span className="fdva-measure" style={{ left: pct(measured.x + measured.w / 2), top: pct(measured.y + measured.h), transform: `translate(-50%, ${measured.y + measured.h > 0.92 ? "calc(-100% - 6px)" : "6px"})` }}>
            {pixels}
          </span>
        )}

        {variant === "frame" && ready && (
          <div className="fdva-float">
            {playButton}
            <span className="fdva-clock">{clock(time)}</span>
          </div>
        )}
        {state === "loading" && <span className="fdva-notice">Loading footage</span>}
        {state === "error" && (
          <span className="fdva-notice" role="alert">
            This footage didn’t load
            {onRetry && (
              <button
                type="button"
                onClick={() => {
                  setFailed(false);
                  onRetry();
                }}
              >
                Try again
              </button>
            )}
          </span>
        )}
      </div>

      {variant !== "frame" && (
        <>
          <div className="fdva-bar">
            {playButton}
            <span className="fdva-clock">
              {clock(time)} <span>/ {clock(duration)}</span>
            </span>
            <button type="button" className="fdva-btn fdva-speed" disabled={!ready} title="Playback speed" aria-label={`Playback speed ${speed}×`} onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}>
              {speed}×
            </button>
            <span className="fdva-gap" />
            {!readOnly && (
              <>
                <span className="fdva-keys" role="group" aria-label="Keyframes">
                  <button type="button" className="fdva-btn" disabled={!ready || !before} aria-label="Previous keyframe" title="Previous keyframe" onClick={() => { hold(); if (before) seek(before.t); }}>
                    <ChevronLeft aria-hidden />
                  </button>
                  <button type="button" className="fdva-btn" data-on={atKey !== -1 || undefined} disabled={!ready || !box || playing || (atKey !== -1 && selected?.keyframes.length === 1)} aria-pressed={atKey !== -1} aria-label="Keyframe here" title={atKey === -1 ? "Add a keyframe here" : "Remove this keyframe"} onClick={toggleKey}>
                    <Diamond aria-hidden />
                  </button>
                  <button type="button" className="fdva-btn" disabled={!ready || !after} aria-label="Next keyframe" title="Next keyframe" onClick={() => { hold(); if (after) seek(after.t); }}>
                    <ChevronRight aria-hidden />
                  </button>
                </span>
                <button type="button" className="fdva-btn" disabled={!ready || !past.length} aria-label="Undo" title="Undo" onClick={undo}>
                  <Undo2 aria-hidden />
                </button>
              </>
            )}
          </div>

          <div className="fdva-time">
            <div className="fdva-ruler" aria-hidden>
              {variant === "editor" && <span>Labelled</span>}
              <div>
                {ticks.map((s) => (
                  <span key={s} style={{ left: pct(s / duration) }}>{`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}</span>
                ))}
              </div>
            </div>
            <div
              ref={stripRef}
              className="fdva-strip"
              role="slider"
              tabIndex={ready ? 0 : -1}
              aria-label="Position in the video"
              aria-valuemin={0}
              aria-valuemax={duration}
              aria-valuenow={Math.round(time * 10) / 10}
              aria-valuetext={`${clock(time)} of ${clock(duration)}`}
              onPointerDown={scrub}
            >
              {Array.from({ length: slots }, (_, i) => {
                const frames = filmstrip!.frames;
                const f = Math.min(frames - 1, Math.floor(((i + 0.5) / slots) * frames));
                return <span key={i} style={{ backgroundImage: `url("${filmstrip!.src}")`, backgroundSize: `${frames * 100}% 100%`, backgroundPosition: `${(f / Math.max(1, frames - 1)) * 100}% 0` }} />;
              })}
            </div>

            {variant === "editor" && (
              <ul className="fdva-lanes">
                {list.map((o) => {
                  const on = o.id === selected?.id;
                  const go = (at?: number) => {
                    hold();
                    select(o.id);
                    if (at !== undefined) seek(at);
                    else if (!boxAt(o, time)) seek(time < o.from ? o.from : o.to);
                  };
                  return (
                    <li key={o.id} data-selected={on || undefined} data-hovered={o.id === hovered || undefined} data-off={!boxAt(o, time) || undefined} style={{ ["--c" as string]: labelOf(o.label).color }} onPointerEnter={() => setHovered(o.id)} onPointerLeave={() => setHovered(null)}>
                      <button type="button" className="fdva-name" aria-pressed={on} disabled={!ready} onClick={() => go()} title={nameOf(o)}>
                        <i />
                        <span>{nameOf(o)}</span>
                      </button>
                      <div data-lane className="fdva-lane" onPointerDown={(e) => { select(o.id); scrub(e); }}>
                        <span className="fdva-span" style={{ left: pct(o.from / duration), width: pct((o.to - o.from) / duration) }}>
                          {canEdit && <i data-side="from" data-keyed={o.keyframes.some((k) => Math.abs(k.t - o.from) < 1 / fps) || undefined} onPointerDown={(e) => trim(e, o, "from")} />}
                          {canEdit && <i data-side="to" data-keyed={o.keyframes.some((k) => Math.abs(k.t - o.to) < 1 / fps) || undefined} onPointerDown={(e) => trim(e, o, "to")} />}
                        </span>
                        {o.keyframes.map((k) => (
                          <span key={k.t} className="fdva-key" data-here={Math.abs(k.t - time) < 0.5 / fps || undefined} style={{ left: pct(k.t / duration) }} onPointerDown={(e) => { e.stopPropagation(); go(k.t); }} />
                        ))}
                      </div>
                    </li>
                  );
                })}
                {list.length === 0 && <li className="fdva-none">{state === "loading" ? "" : readOnly ? "Nothing is labelled in this video." : "Drag on the frame to draw the first box."}</li>}
              </ul>
            )}
            <span className="fdva-playhead" aria-hidden />
          </div>
        </>
      )}
    </div>
  );
}

/** Box size in pixels of a 720p-tall frame, for the readout while drawing. */
function sizeText(b: VideoBox, aspectRatio: number) {
  return `${Math.round(b.w * 720 * aspectRatio)} × ${Math.round(b.h * 720)}`;
}
