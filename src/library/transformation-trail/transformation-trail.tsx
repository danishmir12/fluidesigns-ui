"use client";

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Bot, Camera, Check, ChevronDown, FileSignature, HardDriveDownload, Link2, ListChecks, LoaderCircle, Package, ScanFace, Tags, Unlink } from "lucide-react";
import type {
  TrailActor,
  TrailCompare,
  TrailStep,
  TrailStepKind,
  TransformationTrailProps,
  TransformationTrailSize,
  TransformationTrailTokens,
  TransformationTrailVariant,
} from "./types";
import "./transformation-trail.css";

export const TRANSFORMATION_TRAIL_BASE_TOKENS: TransformationTrailTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  bandWidth: 64,
  background: "#ffffff",
  surface: "#f7f8fa",
  borderColor: "#e6e7ec",
  textColor: "#1b1f2a",
  mutedColor: "#6a7080",
  bandColor: "#1f6f5c",
  removedColor: "#b0601a",
  brokenColor: "#b93a32",
};

export const TRANSFORMATION_TRAIL_SIZES: Record<TransformationTrailSize, Partial<TransformationTrailTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, bandWidth: 52 },
  md: { fontSize: 13, padding: 18, radius: 14, bandWidth: 64 },
  lg: { fontSize: 14, padding: 24, radius: 16, bandWidth: 84 },
};

export const TRANSFORMATION_TRAIL_VARIANTS: Record<TransformationTrailVariant, { label: string; description: string }> = {
  ribbon: { label: "Ribbon", description: "A band as wide as the data left, narrowing where items were removed" },
  rail: { label: "Rail", description: "A plain line of steps, for narrow panels" },
  strip: { label: "Strip", description: "Steps side by side with the open one below" },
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
    "--fdtt-band-w": px(t.bandWidth),
    "--fdtt-bg": t.background,
    "--fdtt-surface": t.surface,
    "--fdtt-border": t.borderColor,
    "--fdtt-text": t.textColor,
    "--fdtt-muted": t.mutedColor,
    "--fdtt-band": t.bandColor,
    "--fdtt-removed": t.removedColor,
    "--fdtt-broken": t.brokenColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ICONS: Record<TrailStepKind, typeof Check> = {
  capture: Camera,
  ingest: HardDriveDownload,
  consent: FileSignature,
  deidentify: ScanFace,
  annotate: Tags,
  check: ListChecks,
  package: Package,
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");
const day = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
const stamp = (iso: string) => {
  const d = new Date(iso);
  return `${day(iso)} ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
};
const count = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Actor({ actor }: { actor: TrailActor }) {
  return (
    <span className="fdtt-actor">
      <span className="fdtt-avatar" data-system={actor.system || undefined} aria-hidden>
        {/* Plain <img>: the library stays framework-free. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {actor.avatarUrl ? <img src={actor.avatarUrl} alt="" /> : actor.system ? <Bot /> : initials(actor.name)}
      </span>
      {actor.name}
    </span>
  );
}

/** The same frame twice: the right side shows what the step hid. Drag the handle or use the arrow keys. */
function Compare({ compare }: { compare: TrailCompare }) {
  const [at, setAt] = useState(50);
  return (
    <figure className="fdtt-compare" style={{ ["--at" as string]: `${at}%` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={compare.imageUrl} alt={compare.alt} draggable={false} />
      <div className="fdtt-after" aria-hidden>
        {compare.masks.map((m, i) => (
          <Fragment key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={compare.imageUrl} alt="" draggable={false} style={{ clipPath: `inset(${m.y * 100}% ${(1 - m.x - m.w) * 100}% ${(1 - m.y - m.h) * 100}% ${m.x * 100}% round 8px)` }} />
            <span style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%`, height: `${m.h * 100}%` }}>
              <em>{m.label}</em>
            </span>
          </Fragment>
        ))}
      </div>
      <i className="fdtt-handle" aria-hidden />
      <span className="fdtt-side" data-side="before">Before</span>
      <span className="fdtt-side" data-side="after">After</span>
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Compare before and after" />
    </figure>
  );
}

type LinkState = "idle" | "checking" | "ok" | "broken";

export function TransformationTrail({
  steps,
  title = "What was done to this data",
  unit = "items",
  openId,
  defaultOpenId = null,
  onOpenChange,
  verifyStep = (step, previous) => !previous || step.previousHash === previous.hash,
  onVerified,
  onOpenConsent,
  variant = "ribbon",
  size = "md",
  status = "ready",
  tokens,
  className,
}: TransformationTrailProps) {
  const t = resolveTransformationTrailTokens(size, tokens);
  const uid = useId();
  const [own, setOwn] = useState<string | null>(defaultOpenId);
  const open = openId === undefined ? own : openId;
  const [phase, setPhase] = useState<LinkState>("idle");
  /** Steps that have passed so far. */
  const [passed, setPassed] = useState(0);
  const run = useRef(0);
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );

  const setOpen = (id: string | null) => {
    if (openId === undefined) setOwn(id);
    onOpenChange?.(id);
  };

  const verify = async () => {
    const me = ++run.current;
    setPhase("checking");
    setPassed(0);
    for (let i = 0; i < steps.length; i++) {
      const [ok] = await Promise.all([verifyStep(steps[i], steps[i - 1]), pause(140)]);
      if (run.current !== me) return;
      if (!ok) {
        setPhase("broken");
        onVerified?.({ ok: false, brokenId: steps[i].id });
        return;
      }
      setPassed(i + 1);
    }
    setPhase("ok");
    onVerified?.({ ok: true });
  };
  const checkOf = (i: number): LinkState => (phase === "idle" ? "idle" : i < passed ? "ok" : i === passed ? (phase === "broken" ? "broken" : "checking") : "idle");

  const root = {
    className: className ? `fdtt ${className}` : "fdtt",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: transformationTrailTokensToStyle(t),
  };

  if (status === "loading" || !steps.length) {
    return (
      <div {...root} aria-busy={status === "loading"} aria-label="Transformation trail">
        <div className="fdtt-head">
          <h3>{title}</h3>
        </div>
        {status === "loading" ? (
          <div className="fdtt-skeleton">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} />
            ))}
          </div>
        ) : (
          <p className="fdtt-empty">Nothing has been done to this data yet.</p>
        )}
      </div>
    );
  }

  const first = steps[0].in;
  const last = steps[steps.length - 1].out;
  const share = (n: number) => (first ? n / first : 0);

  const detail = (s: TrailStep, i: number) => {
    const state = checkOf(i);
    return (
      <div className="fdtt-detail" id={`${uid}-${s.id}`}>
        <p>{s.summary}</p>
        {s.compare && <Compare compare={s.compare} />}
        {(s.removed?.length || s.facts?.length) && (
          <div className="fdtt-figures">
            {s.removed?.length ? (
              <dl data-kind="removed">
                <dt>Left out</dt>
                {s.removed.map((r) => (
                  <dd key={r.reason}>
                    <span>{r.reason}</span>
                    <strong>{count(r.count)}</strong>
                  </dd>
                ))}
              </dl>
            ) : null}
            {s.facts?.length ? (
              <dl>
                <dt>Recorded</dt>
                {s.facts.map((f) => (
                  <dd key={f.label}>
                    <span>{f.label}</span>
                    <strong>{f.value}</strong>
                  </dd>
                ))}
              </dl>
            ) : null}
          </div>
        )}
        <div className="fdtt-meta">
          <Actor actor={s.actor} />
          {s.tool && <code>{s.tool}</code>}
          <time dateTime={s.at}>{stamp(s.at)}</time>
          {s.consent &&
            (onOpenConsent ? (
              <button type="button" className="fdtt-consent" onClick={() => onOpenConsent(s.consent!)}>
                <FileSignature aria-hidden />
                Consent {s.consent}
              </button>
            ) : (
              <span className="fdtt-consent">
                <FileSignature aria-hidden />
                Consent {s.consent}
              </span>
            ))}
        </div>
        <div className="fdtt-link" data-state={state}>
          {state === "broken" ? <Unlink aria-hidden /> : <Link2 aria-hidden />}
          <code>{s.previousHash ?? "start"}</code>
          <span aria-hidden>→</span>
          <code>{s.hash}</code>
          {state === "broken" && <strong>The step before now reads {steps[i - 1]?.hash}</strong>}
        </div>
      </div>
    );
  };

  const badge = (i: number) => {
    const state = checkOf(i);
    if (state === "idle") return null;
    return (
      <span className="fdtt-check" data-state={state} aria-hidden>
        {state === "ok" ? <Check /> : state === "broken" ? <Unlink /> : <LoaderCircle className="fdtt-spin" />}
      </span>
    );
  };

  const verdict =
    phase === "ok"
      ? `All ${steps.length} steps link up. No fingerprint has changed.`
      : phase === "broken"
        ? `Chain breaks at step ${passed + 1}, ${steps[passed].title}.`
        : phase === "checking"
          ? `Checking step ${Math.min(passed + 1, steps.length)} of ${steps.length}`
          : "";
  const openStep = steps.findIndex((s) => s.id === open);

  return (
    <section {...root} aria-label={title}>
      <header className="fdtt-head">
        <div>
          <h3>{title}</h3>
          <p>
            {count(first)} {unit} in, <strong>{count(last)}</strong> out, {steps.length} steps
          </p>
        </div>
        <button type="button" className="fdtt-btn" onClick={verify} disabled={phase === "checking"}>
          {phase === "checking" ? <LoaderCircle className="fdtt-spin" aria-hidden /> : <Link2 aria-hidden />}
          {phase === "ok" || phase === "broken" ? "Check again" : "Check the chain"}
        </button>
      </header>
      <div className="fdtt-verdict" data-state={phase} role="status">
        {verdict && (
          <span>
            {phase === "ok" ? <Check aria-hidden /> : phase === "broken" ? <Unlink aria-hidden /> : <LoaderCircle className="fdtt-spin" aria-hidden />}
            {verdict}
            {phase === "broken" && (
              <button type="button" onClick={() => setOpen(steps[passed].id)}>
                Show it
              </button>
            )}
          </span>
        )}
      </div>

      {variant === "strip" ? (
        <>
          <ol className="fdtt-cells" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(104px, 1fr))` }}>
            {steps.map((s, i) => {
              const Icon = ICONS[s.kind];
              return (
                <li key={s.id}>
                  <button type="button" aria-expanded={open === s.id} aria-controls={`${uid}-${s.id}`} data-check={checkOf(i)} onClick={() => setOpen(open === s.id ? null : s.id)}>
                    <span className="fdtt-column" aria-hidden>
                      {s.in > s.out && <i style={{ bottom: `${share(s.out) * 100}%`, height: `${(share(s.in) - share(s.out)) * 100}%` }} />}
                      <b style={{ height: `${share(s.out) * 100}%` }} />
                    </span>
                    <span className="fdtt-cell-title">
                      <Icon aria-hidden />
                      {s.title}
                    </span>
                    <span className="fdtt-cell-count">
                      {count(s.out)}
                      {s.in > s.out && <em>−{count(s.in - s.out)}</em>}
                    </span>
                    {badge(i)}
                  </button>
                </li>
              );
            })}
          </ol>
          {openStep >= 0 && <div className="fdtt-below">{detail(steps[openStep], openStep)}</div>}
        </>
      ) : (
        <ol className="fdtt-steps">
          {steps.map((s, i) => {
            const Icon = ICONS[s.kind];
            const isOpen = open === s.id;
            const a = share(s.in) * 100;
            const b = share(s.out) * 100;
            const isLast = i === steps.length - 1;
            return (
              <li key={s.id} data-open={isOpen || undefined} data-check={checkOf(i)}>
                <span className="fdtt-band" data-first={i === 0 || undefined} data-last={isLast || undefined} aria-hidden>
                  {variant === "ribbon" && (
                    <>
                      <svg viewBox="0 0 100 40" preserveAspectRatio="none">
                        {a > b && <path className="fdtt-peel" d={`M${b} 0H${a}C${a} 18 ${a + 5} 28 ${a + 15} 33C${a + 4} 37 ${b} 34 ${b} 20Z`} />}
                        <path className="fdtt-flow" d={`M0 0H${a}C${a} 20 ${b} 14 ${b} 40H0Z`} />
                      </svg>
                      <i style={{ width: `${b}%` }} />
                    </>
                  )}
                  <span className="fdtt-node">
                    <Icon />
                    {badge(i)}
                  </span>
                </span>
                <div className="fdtt-body">
                  <button type="button" className="fdtt-row" aria-expanded={isOpen} aria-controls={`${uid}-${s.id}`} onClick={() => setOpen(isOpen ? null : s.id)}>
                    <span className="fdtt-row-main">
                      <strong>{s.title}</strong>
                      <small>
                        {s.actor.name}, {day(s.at)}
                      </small>
                    </span>
                    {s.in > s.out && <span className="fdtt-removed">−{count(s.in - s.out)}</span>}
                    <span className="fdtt-out">{count(s.out)}</span>
                    <ChevronDown className="fdtt-chev" aria-hidden />
                  </button>
                  {isOpen && detail(s, i)}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
