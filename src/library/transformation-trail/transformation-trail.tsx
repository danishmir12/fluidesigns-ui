"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Check, ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import type { TrailArea, TrailPicture, TransformationTrailProps, TransformationTrailSize, TransformationTrailTokens, TransformationTrailVariant } from "./types";
import "./transformation-trail.css";

export const TRANSFORMATION_TRAIL_BASE_TOKENS: TransformationTrailTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  pictureWidth: 408,
  flowHeight: 76,
  columnRadius: 4,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  keptColor: "#bcdcf5",
  removedColor: "#f0702c",
  editedColor: "#c8321f",
};

export const TRANSFORMATION_TRAIL_SIZES: Record<TransformationTrailSize, Partial<TransformationTrailTokens>> = {
  sm: { padding: 14, fontSize: 12, pictureWidth: 336, flowHeight: 60 },
  md: { padding: 18, fontSize: 13, pictureWidth: 408, flowHeight: 76 },
  lg: { padding: 22, fontSize: 14.5, pictureWidth: 456, flowHeight: 96 },
};

export const TRANSFORMATION_TRAIL_VARIANTS: Record<TransformationTrailVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The steps, with the picked one above them" },
  compact: { label: "Compact", description: "The steps alone, for a summary" },
};

export function resolveTransformationTrailTokens(size: TransformationTrailSize = "md", overrides?: Partial<TransformationTrailTokens>): TransformationTrailTokens {
  return { ...TRANSFORMATION_TRAIL_BASE_TOKENS, ...TRANSFORMATION_TRAIL_SIZES[size], ...overrides };
}

export function transformationTrailTokensToStyle(t: Partial<TransformationTrailTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdtt-radius": px(t.radius),
    "--fdtt-pad": px(t.padding),
    "--fdtt-font": px(t.fontSize),
    "--fdtt-picture": px(t.pictureWidth),
    "--fdtt-flow": px(t.flowHeight),
    "--fdtt-column-radius": px(t.columnRadius),
    "--fdtt-bg": t.background,
    "--fdtt-border": t.borderColor,
    "--fdtt-text": t.textColor,
    "--fdtt-muted": t.mutedColor,
    "--fdtt-kept": t.keptColor,
    "--fdtt-removed": t.removedColor,
    "--fdtt-edited": t.editedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Written out by hand, so the server and the browser agree. */
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const count = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const pct = (v: number) => `${v * 100}%`;
const place = (a: TrailArea): CSSProperties => ({ left: pct(a.x), top: pct(a.y), width: pct(a.w), height: pct(a.h) });
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Picture({ picture }: { picture: TrailPicture }) {
  /** How far across the comparison is: blurred to the right of it. */
  const [at, setAt] = useState(50);
  const compare = !!picture.compare && !!picture.hidden?.length;
  return (
    <figure className="fdtt-picture" style={{ "--at": compare ? `${at}%` : "0%" } as CSSProperties}>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture.src} alt={picture.alt} draggable={false} />
      {picture.hidden?.map((a, i) => (
        <span key={i} className="fdtt-blur" aria-hidden style={{ ...place(a), "--x": pct(a.x), "--w": a.w } as CSSProperties} />
      ))}
      {picture.marks?.map((a, i) => (
        <span key={i} className="fdtt-mark" data-low={a.y < 0.08 || undefined} style={place(a)}>
          {a.label && <span>{a.label}</span>}
        </span>
      ))}
      {compare && (
        <>
          <span className="fdtt-side">Before</span>
          <span className="fdtt-side" data-after>
            After
          </span>
          <span className="fdtt-handle" aria-hidden />
          <input type="range" min={0} max={100} value={at} aria-label="Compare before and after" aria-valuetext={`${at}% before`} onChange={(e) => setAt(Number(e.target.value))} />
        </>
      )}
    </figure>
  );
}

type Checking = { phase: "idle" | "checking" | "ok" | "edited"; passed: number };

export function TransformationTrail({
  steps,
  unit = "items",
  stepId,
  defaultStepId,
  onStepChange,
  verifyStep = (step, previous) => !previous || step.previousHash === previous.hash,
  onVerified,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: TransformationTrailProps) {
  const t = resolveTransformationTrailTokens(size, tokens);
  const uid = useId();
  const [own, setOwn] = useState(defaultStepId);
  const [check, setCheck] = useState<Checking>({ phase: "idle", passed: 0 });
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  const root = {
    className: className ? `fdtt ${className}` : "fdtt",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: transformationTrailTokensToStyle(t),
    "aria-label": "What was done to this data",
  };

  if (status === "loading")
    return (
      <section {...root} aria-busy>
        <div className="fdtt-head">
          <span className="fdtt-wait" />
        </div>
        {variant === "full" && (
          <div className="fdtt-step">
            <span className="fdtt-picture" />
          </div>
        )}
        <div className="fdtt-flow">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="fdtt-bar" />
          ))}
        </div>
      </section>
    );
  if (!steps.length)
    return (
      <section {...root}>
        <p>Nothing has been done to this data yet.</p>
      </section>
    );

  const wanted = steps.findIndex((s) => s.id === (stepId ?? own));
  const at = wanted >= 0 ? wanted : steps.length - 1;
  const step = steps[at];
  const total = steps[0].in;
  const end = steps[steps.length - 1].out;
  const share = (n: number) => (total ? n / total : 0);

  const go = (i: number) => {
    const next = steps[Math.min(steps.length - 1, Math.max(0, i))];
    if (next.id === step.id) return;
    setOwn(next.id);
    onStepChange?.(next.id);
  };

  /* ------------------------------ Later edits ------------------------------- */

  /** The step that no longer matches what the one after it recorded. */
  const edited = check.phase === "edited" ? Math.max(0, check.passed - 1) : -1;
  const verify = async () => {
    const me = ++run.current;
    setCheck({ phase: "checking", passed: 0 });
    for (let i = 0; i < steps.length; i++) {
      // Slow enough to follow along the steps.
      const [ok] = await Promise.all([verifyStep(steps[i], steps[i - 1]), pause(130)]);
      if (run.current !== me) return;
      if (!ok) {
        setCheck({ phase: "edited", passed: i });
        go(Math.max(0, i - 1));
        return onVerified?.({ ok: false, editedId: steps[Math.max(0, i - 1)].id });
      }
      setCheck({ phase: "checking", passed: i + 1 });
    }
    setCheck({ phase: "ok", passed: steps.length });
    onVerified?.({ ok: true });
  };

  /* -------------------------------- Steps ----------------------------------- */

  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(Math.floor(((e.clientX - box.left) / box.width) * steps.length));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: steps.length - 1 }[e.key];
    if (to === undefined || !steps[to]) return;
    e.preventDefault();
    go(to);
    (e.currentTarget.children[to] as HTMLElement).focus();
  };

  return (
    <section {...root}>
      <header className="fdtt-head">
        <strong>{count(step.out)}</strong>
        <p>
          of {count(total)} {unit} left
          <span>{at === steps.length - 1 ? `${count(total - end)} taken out along the way` : `${count(end)} by the end`}</span>
        </p>
        <button type="button" className="fdtt-check" data-phase={check.phase} disabled={check.phase === "checking"} title="Compares each step with what the next one recorded" onClick={verify}>
          {check.phase === "ok" && <Check aria-hidden />}
          {check.phase === "edited" && <TriangleAlert aria-hidden />}
          <span role="status">
            {check.phase === "checking"
              ? `Checking ${Math.min(check.passed + 1, steps.length)} of ${steps.length}`
              : check.phase === "ok"
                ? "No later edits"
                : check.phase === "edited"
                  ? `${steps[edited].title} was edited later`
                  : "Check for later edits"}
          </span>
        </button>
      </header>

      {variant === "full" && (
        <div className="fdtt-step" role="tabpanel" id={`${uid}-step`} aria-labelledby={`${uid}-${at}`}>
          {step.picture && <Picture key={step.picture.compare ? step.id : "same"} picture={step.picture} />}
          <div className="fdtt-about">
            <div className="fdtt-title">
              <b>{step.title}</b>
              <span className="fdtt-moves">
                <span>
                  {at + 1} of {steps.length}
                </span>
                <button type="button" disabled={at === 0} onClick={() => go(at - 1)} aria-label="Previous step" title="Previous">
                  <ChevronLeft aria-hidden />
                </button>
                <button type="button" disabled={at === steps.length - 1} onClick={() => go(at + 1)} aria-label="Next step" title="Next">
                  <ChevronRight aria-hidden />
                </button>
              </span>
            </div>
            <p>{step.summary}</p>
            <ul>
              {step.removed?.map((r) => (
                <li key={r.reason} data-removed>
                  {r.reason}
                  <b>−{count(r.count)}</b>
                </li>
              ))}
              {step.facts?.map((f) => (
                <li key={f.label}>
                  {f.label}
                  <b>{f.value}</b>
                </li>
              ))}
              {at === edited && (
                <li data-edited>
                  <span>
                    Recorded as <code>{steps[at + 1]?.previousHash}</code>
                  </span>
                  <span>
                    Now <code>{step.hash}</code>
                  </span>
                </li>
              )}
            </ul>
            <p className="fdtt-by">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {step.by.avatarUrl && <img src={step.by.avatarUrl} alt="" />}
              <span>
                {step.by.name}, {dayOf(step.at)}
                {step.tool && <span title="Tool and version">, {step.tool}</span>}
              </span>
            </p>
          </div>
        </div>
      )}

      <div className="fdtt-flow" role="tablist" aria-label="Steps" onPointerDown={scrub} onPointerMove={scrub} onKeyDown={onKey}>
        {steps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            id={`${uid}-${i}`}
            aria-selected={i === at}
            aria-controls={variant === "full" ? `${uid}-step` : undefined}
            tabIndex={i === at ? 0 : -1}
            aria-label={`${s.title}: ${count(s.out)} ${unit} left${s.in > s.out ? `, ${count(s.in - s.out)} taken out` : ""}${i === edited ? ", edited later" : ""}`}
            title={variant === "compact" ? s.title : undefined}
            data-edited={i === edited || undefined}
            // A press already picked it; this is for the keyboard.
            onClick={(e) => e.detail === 0 && go(i)}
          >
            <span className="fdtt-bar">
              {s.in > s.out && <i style={{ height: pct(share(s.in - s.out)) }} />}
              <b style={{ height: pct(share(s.out)) }}>{check.phase !== "idle" && i < check.passed && i !== edited && <Check aria-hidden />}</b>
            </span>
            <span className="fdtt-name">{s.title}</span>
            {s.in > s.out && <span className="fdtt-less">−{count(s.in - s.out)}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
