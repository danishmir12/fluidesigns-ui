"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight, Check, Download, TriangleAlert } from "lucide-react";
import type { TrailArea, TrailPicture, TransformationTrailProps, TransformationTrailSize, TransformationTrailTokens, TransformationTrailVariant } from "./types";
import "./transformation-trail.css";

export const TRANSFORMATION_TRAIL_BASE_TOKENS: TransformationTrailTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  listWidth: 376,
  rowHeight: 48,
  rowRadius: 7,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  removedColor: "#f0702c",
  editedColor: "#c8321f",
};

export const TRANSFORMATION_TRAIL_SIZES: Record<TransformationTrailSize, Partial<TransformationTrailTokens>> = {
  sm: { padding: 14, fontSize: 12, listWidth: 344, rowHeight: 42 },
  md: { padding: 18, fontSize: 13, listWidth: 376, rowHeight: 48 },
  lg: { padding: 22, fontSize: 14.5, listWidth: 396, rowHeight: 54 },
};

export const TRANSFORMATION_TRAIL_VARIANTS: Record<TransformationTrailVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The steps, with the picked one beside them" },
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
    "--fdtt-list": px(t.listWidth),
    "--fdtt-row": px(t.rowHeight),
    "--fdtt-row-radius": px(t.rowRadius),
    "--fdtt-bg": t.background,
    "--fdtt-border": t.borderColor,
    "--fdtt-text": t.textColor,
    "--fdtt-muted": t.mutedColor,
    "--fdtt-primary": t.primaryColor,
    "--fdtt-on-primary": t.primaryTextColor,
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
  onDownload,
  onOpenStep,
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
        <div className="fdtt-body">
          <div className="fdtt-list">
            <p className="fdtt-cols" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} className="fdtt-row" />
            ))}
          </div>
          {variant === "full" && (
            <div className="fdtt-step">
              <p className="fdtt-by" />
              <span className="fdtt-picture" />
            </div>
          )}
        </div>
      </section>
    );
  if (!steps.length)
    return (
      <section {...root}>
        <header className="fdtt-head">
          <p>
            <strong>No steps yet</strong>
            Nothing has been done to this data.
          </p>
        </header>
      </section>
    );

  const wanted = steps.findIndex((s) => s.id === (stepId ?? own));
  const at = wanted >= 0 ? wanted : steps.length - 1;
  const step = steps[at];
  /** Without a picture beside them, or anyone listening, the steps are only to read. */
  const live = variant === "full" || onStepChange !== undefined;
  const Row = live ? "button" : "div";
  const total = steps[0].in;
  const end = steps[steps.length - 1].out;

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
      // Slow enough to read.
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

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowUp: at - 1, ArrowLeft: at - 1, ArrowDown: at + 1, ArrowRight: at + 1, Home: 0, End: steps.length - 1 }[e.key];
    if (to === undefined || !steps[to]) return;
    e.preventDefault();
    go(to);
    (e.currentTarget.children[to] as HTMLElement).focus();
  };

  return (
    <section {...root}>
      <header className="fdtt-head">
        <p>
          <strong>
            {count(end)} of {count(total)} {unit} kept
          </strong>
          {total > end ? `${count(total - end)} taken out along the way` : "Nothing was taken out"}
        </p>
        <div className="fdtt-actions">
          {onDownload && (
            <button type="button" className="fdtt-btn" data-kind="link" onClick={onDownload}>
              <Download aria-hidden />
              Download record
            </button>
          )}
          <button type="button" className="fdtt-btn fdtt-check" data-kind={check.phase === "idle" || check.phase === "checking" ? "primary" : undefined} data-phase={check.phase} disabled={check.phase === "checking"} title="Checks that no step was changed after it was recorded" onClick={verify}>
            {check.phase === "ok" && <Check aria-hidden />}
            {check.phase === "edited" && <TriangleAlert aria-hidden />}
            <span role="status">
              {check.phase === "checking"
                ? `Checking ${Math.min(check.passed + 1, steps.length)} of ${steps.length}`
                : check.phase === "ok"
                  ? "Nothing was changed"
                  : check.phase === "edited"
                    ? `${steps[edited].title} was changed`
                    : "Check for changes"}
            </span>
          </button>
        </div>
      </header>

      <div className="fdtt-body">
        <div className="fdtt-list">
          <p className="fdtt-cols" aria-hidden>
            <span>Step</span>
            <span>Taken out</span>
            <span>Left</span>
          </p>
          <div {...(live ? { role: "tablist", "aria-orientation": "vertical", onKeyDown: onKey } : { role: "list" })} aria-label="Steps">
            {steps.map((s, i) => (
              <Row
                key={s.id}
                className="fdtt-row"
                {...(live
                  ? {
                      type: "button",
                      role: "tab",
                      id: `${uid}-${i}`,
                      "aria-selected": i === at,
                      "aria-controls": variant === "full" ? `${uid}-step` : undefined,
                      tabIndex: i === at ? 0 : -1,
                      onClick: () => go(i),
                    }
                  : { role: "listitem" })}
                aria-label={`${s.title}: ${s.in > s.out ? `${count(s.in - s.out)} taken out, ` : ""}${count(s.out)} ${unit} left${i === edited ? ". Changed later" : ""}`}
                data-edited={i === edited || undefined}
              >
                <span>
                  {s.title}
                  {i === edited && <TriangleAlert aria-hidden />}
                </span>
                <span>{s.in > s.out && `−${count(s.in - s.out)}`}</span>
                <span>{count(s.out)}</span>
              </Row>
            ))}
          </div>
        </div>

        {variant === "full" && (
          <div className="fdtt-step" role="tabpanel" id={`${uid}-step`} aria-labelledby={`${uid}-${at}`}>
            <p className="fdtt-by" title={step.tool}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {step.by.avatarUrl && <img src={step.by.avatarUrl} alt="" />}
              <span>
                {step.by.name}, {dayOf(step.at)}
              </span>
              {onOpenStep && (
                <button type="button" className="fdtt-btn" data-kind="link" onClick={() => onOpenStep(step)}>
                  See the {unit}
                  <ArrowUpRight aria-hidden />
                </button>
              )}
            </p>
            {step.picture && <Picture key={step.picture.compare ? step.id : "same"} picture={step.picture} />}
            {at === edited && <p className="fdtt-changed">This step was changed after {steps[at + 1]?.title ?? "the next one"} was recorded.</p>}
            <p>{step.summary}</p>
            <div className="fdtt-facts">
              {!!(step.removed?.length || step.facts?.length) && (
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
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
