"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowUpRight,
  MousePointer2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
} from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import type {
  ComponentDefinition,
  Config,
  ConfigValue,
  DemoClip,
  DemoScript,
  DemoStep,
  DemoTarget,
} from "@/registry/types";
import { cn } from "@/lib/cn";
import { PreviewCard } from "@/components/playground/preview-card";
import { WipTag, componentTag } from "@/components/shell/wip-tag";
import { CodeDialog } from "@/components/previews/code-dialog";

/* -------------------------------------------------------------------------- */
/*  A pausable clock. Every wait and cursor animation in a demo runs on it, so */
/*  pausing freezes the demo mid-step and resuming continues from that point.  */
/* -------------------------------------------------------------------------- */

class Aborted extends Error {}

type Clock = {
  playing: boolean;
  speed: number;
  run: number;
  /** The run the script loop is executing; differs from `run` once it is stopped. */
  activeRun?: number;
};

/**
 * Base pacing for every demo: all waits, cursor moves and typing take this
 * many times their scripted duration at 1× speed. Raise it to slow every demo.
 */
const PACE = 1.6;

function tick(
  clock: Clock,
  run: number,
  ms: number,
  onFrame?: (t: number) => void,
): Promise<void> {
  ms *= PACE;
  return new Promise((resolve, reject) => {
    let elapsed = 0;
    let last = performance.now();
    const frame = (now: number) => {
      if (clock.run !== run) return reject(new Aborted());
      const dt = Math.min(now - last, 100);
      last = now;
      if (clock.playing) elapsed += dt * clock.speed;
      const t = ms <= 0 ? 1 : Math.min(1, elapsed / ms);
      onFrame?.(t);
      if (t >= 1) resolve();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function resolveTarget(target: DemoTarget, root: HTMLElement): Element | null {
  if (typeof target === "function") return target(root) ?? null;
  return (
    root.querySelector(target) ??
    document.querySelector(`[data-radix-popper-content-wrapper] ${target}`)
  );
}

function setNativeValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  value: string,
) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Scrolls any horizontally scrolling ancestor (inside `root`) so `el` is visible. */
function revealInScroller(el: Element, root: HTMLElement): boolean {
  let moved = false;
  for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
    if (p.scrollWidth <= p.clientWidth + 1) continue;
    const ox = getComputedStyle(p).overflowX;
    if (ox !== "auto" && ox !== "scroll") continue;
    const box = el.getBoundingClientRect();
    const view = p.getBoundingClientRect();
    let delta = 0;
    if (box.right > view.right - 8) delta = box.right - view.right + 48;
    else if (box.left < view.left + 8) delta = box.left - view.left - 48;
    if (Math.abs(delta) > 1) {
      p.scrollTo({ left: p.scrollLeft + delta, behavior: "smooth" });
      moved = true;
    }
  }
  return moved;
}

/** Only one preview plays at a time; starting one pauses the others. */
const PLAY_EVENT = "fd-demo-play";
let activeDemo: string | null = null;
/** Visibility of every preview that may autoplay (paused-by-hand ones are left out). */
const visibility = new Map<string, number>();
const RANK_EVENT = "fd-demo-rank";

function mostVisible(): string | null {
  let best: string | null = null;
  let ratio = 0.35;
  for (const [key, r] of visibility)
    if (r > ratio + 0.02 || (best === null && r >= ratio))
      [best, ratio] = [key, r];
  return best;
}

/* -------------------------------------------------------------------------- */

type Cursor = { x: number; y: number; visible: boolean; down: boolean };

export function DemoPlayer({ slug }: { slug: string }) {
  const def = COMPONENTS[slug];
  if (!def) return null;
  return (
    <div className="flex flex-col gap-8">
      {def.demo ? (
        <ScriptedPreview slug={slug} />
      ) : (
        <StaticPreview slug={slug} />
      )}
      {def.clips && def.clips.length > 0 && (
        <section
          aria-label={`${def.name} interactions`}
          data-clips={slug}
          className="flex flex-col gap-4"
        >
          <h3 className="text-[13px] font-medium text-muted">
            More {def.name.toLowerCase()} interactions
          </h3>
          <div
            className={cn(
              "grid gap-x-6 gap-y-8",
              def.previewLayout === "flush" && "lg:grid-cols-2",
            )}
          >
            {def.clips.map((clip) => (
              <ClipPlayer key={clip.id} slug={slug} clip={clip} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * A short interaction clip. "auto" clips loop while at least half on screen;
 * "hover" clips play while the pointer is over the card and reset on leave.
 * Clicking inside a clip stops it so the component can be used directly.
 */
function ClipPlayer({ slug, clip }: { slug: string; clip: DemoClip<Config> }) {
  const def = COMPONENTS[slug];
  const demo = useDemoScript(def, clip);
  const { config, applyPatch, mount, step, cursor, stageRef, steps } = demo;
  const { start, reset, stop, setPlaying: setClockPlaying, hasStarted } = demo;
  const [playing, setPlaying] = useState(false);
  const takenOver = useRef(false);
  const ref = useRef<HTMLElement>(null);

  const play = useCallback(
    (on: boolean) => {
      setClockPlaying(on);
      setPlaying(on);
    },
    [setClockPlaying],
  );

  useEffect(() => {
    if (clip.trigger !== "auto") return;
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.intersectionRatio >= 0.5;
        if (!visible) takenOver.current = false;
        if (takenOver.current) return;
        play(visible);
        if (visible && !hasStarted()) void start();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [clip.trigger, play, start, hasStarted]);

  // An open menu sets `pointer-events: none` on the body, which fires a
  // leave/enter pair on the card; neither should restart the clip.
  const menuOpen = () => document.body.style.pointerEvents === "none";
  const onEnter = () => {
    if (clip.trigger !== "hover" || takenOver.current || playing) return;
    play(true);
    void start();
  };
  const onLeave = () => {
    if (clip.trigger !== "hover" || menuOpen()) return;
    takenOver.current = false;
    play(false);
    reset();
  };
  const onStagePointerDown = (e: React.PointerEvent) => {
    if (!e.isTrusted || !playing) return;
    takenOver.current = true;
    stop();
    play(false);
  };

  const current = steps[step];
  const hover = clip.trigger === "hover";

  return (
    <section
      ref={ref}
      data-clip={clip.id}
      data-trigger={clip.trigger}
      data-playing={playing || undefined}
      aria-label={clip.title}
      className="flex min-w-0 flex-col gap-2.5"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-[14px] font-medium text-ink">{clip.title}</h4>
          {clip.description && (
            <p className="mt-0.5 text-[12.5px] leading-5 text-muted">
              {clip.description}
            </p>
          )}
        </div>
        <div className="mt-0.5 flex max-w-[60%] flex-none items-center gap-1.5">
          <CodeDialog
            slug={slug}
            config={clip.config}
            title={clip.title}
            size="sm"
          />
          <span
            className={cn(
              "inline-flex h-6 min-w-0 shrink items-center gap-1 rounded-full border px-2 text-[11.5px] font-medium",
              playing
                ? "border-accent/25 bg-accent/[0.06] text-accent"
                : "border-line text-muted",
            )}
          >
            {hover ? (
              <MousePointer2 size={12} className="flex-none" />
            ) : (
              <Repeat size={12} className="flex-none" />
            )}
            <span className="truncate" data-clip-label>
              {playing
                ? (current?.label ?? "Playing")
                : hover
                  ? "Hover to play"
                  : "Plays in view"}
            </span>
          </span>
        </div>
      </header>
      <PreviewCard
        key={mount}
        def={def}
        config={config}
        setConfig={applyPatch}
        stageRef={stageRef}
        onPointerDownCapture={onStagePointerDown}
        overlay={<DemoCursor cursor={cursor} />}
        showInfo={false}
        compact
      />
    </section>
  );
}

function StaticPreview({ slug }: { slug: string }) {
  const def = COMPONENTS[slug];
  const [config, setConfig] = useState<Config>(def.defaults);
  const tag = componentTag(slug);
  return (
    <section
      data-demo={slug}
      aria-label={`${def.name} preview`}
      className="flex flex-col gap-3"
    >
      <header className="flex items-center gap-3">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em]">
          {def.name}
          {tag && <WipTag>{tag}</WipTag>}
        </h2>
        <span className="text-[12.5px] text-subtle">No scripted demo yet</span>
      </header>
      <PreviewCard
        def={def}
        config={config}
        setConfig={(p) => setConfig((c) => ({ ...c, ...p }) as Config)}
      />
    </section>
  );
}

/**
 * Runs a demo script against a live preview: owns the preview's config, the
 * cursor and the pausable clock. Players decide when to play, pause or reset.
 */
function useDemoScript(
  def: ComponentDefinition<Config>,
  script: DemoScript<Config>,
) {
  const steps = script.steps as DemoStep<Config>[];
  const initial = useMemo(
    () => ({ ...def.defaults, ...(script.config ?? {}) }) as Config,
    [def, script],
  );
  const stageRef = useRef<HTMLDivElement>(null);
  const clock = useRef<Clock>({ playing: false, speed: 1, run: 0 });

  const [config, setConfigState] = useState<Config>(initial);
  const [mount, setMount] = useState(0);
  const [step, setStep] = useState(-1);
  const [cursor, setCursorState] = useState<Cursor>({
    x: 40,
    y: 40,
    visible: false,
    down: false,
  });
  const cursorRef = useRef<Cursor>({
    x: 40,
    y: 40,
    visible: false,
    down: false,
  });
  const setCursor = useCallback((update: (p: Cursor) => Cursor) => {
    cursorRef.current = update(cursorRef.current);
    setCursorState(cursorRef.current);
  }, []);

  const applyPatch = useCallback(
    (patch: Partial<Config>) =>
      setConfigState((prev) => {
        let next = prev;
        for (const [key, value] of Object.entries(patch)) {
          next = { ...next, [key]: value as ConfigValue };
          next = {
            ...next,
            ...(def.onChange?.(key, value as ConfigValue, next) ?? {}),
          } as Config;
        }
        return next;
      }),
    [def],
  );

  /** Runs the script from the start. Steps before `jumpTo` are fast-forwarded. */
  const start = useCallback(
    async (jumpTo = 0) => {
      const run = ++clock.current.run;
      const c = clock.current;
      c.activeRun = run;
      setConfigState(initial);
      setMount((m) => m + 1);
      setStep(-1);
      setCursor((p) => ({ ...p, visible: false, down: false }));
      try {
        await tick(c, run, jumpTo > 0 ? 0 : 500);
        while (true) {
          for (let i = 0; i < steps.length; i++) {
            const s = steps[i];
            const fast = i < jumpTo;
            setStep(i);
            await perform(s, fast, run);
          }
          jumpTo = 0;
          setCursor((p) => ({ ...p, visible: false }));
          await tick(c, run, 2200);
          setConfigState(initial);
          setMount((m) => m + 1);
          setStep(-1);
          await tick(c, run, 600);
        }
      } catch (e) {
        if (!(e instanceof Aborted)) throw e;
      }

      async function perform(s: DemoStep<Config>, fast: boolean, run: number) {
        const root = stageRef.current;
        if (!root) return;
        if (s.action === "config") {
          applyPatch(s.patch);
          await tick(c, run, fast ? 0 : (s.hold ?? 1100));
          return;
        }
        if (s.action === "wait") {
          await tick(c, run, fast ? 0 : (s.hold ?? 1000));
          return;
        }
        // Wait (up to ~1.5s) for the target to render, e.g. a menu opening.
        let el: Element | null = null;
        for (let n = 0; n < 30 && !(el = resolveTarget(s.target, root)); n++)
          await tick(c, run, 50);
        if (!el) return;

        // Bring targets in sideways-scrolling areas (wide tables) into view.
        if (revealInScroller(el, root) && !fast) await tick(c, run, 320);

        const box = el.getBoundingClientRect();
        const stage = root.getBoundingClientRect();
        const to = {
          x: box.left - stage.left + box.width / 2,
          y: box.top - stage.top + box.height / 2,
        };
        if (fast) setCursor((p) => ({ ...p, ...to, visible: true }));
        else {
          const from = cursorRef.current.visible
            ? { x: cursorRef.current.x, y: cursorRef.current.y }
            : { x: to.x + 60, y: to.y + 50 };
          setCursor((p) => ({ ...p, visible: true }));
          await tick(c, run, 520, (t) => {
            const k = ease(t);
            setCursor((p) => ({
              ...p,
              x: from.x + (to.x - from.x) * k,
              y: from.y + (to.y - from.y) * k,
            }));
          });
        }

        if (s.action === "click" || s.action === "press") {
          setCursor((p) => ({ ...p, down: true }));
          await tick(c, run, fast ? 0 : 130);
          if (s.action === "press") {
            el.dispatchEvent(
              new PointerEvent("pointerdown", {
                bubbles: true,
                cancelable: true,
                button: 0,
                pointerType: "mouse",
              }),
            );
          } else {
            (el as HTMLElement).click();
          }
          setCursor((p) => ({ ...p, down: false }));
        } else if (
          s.action === "type" &&
          (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
        ) {
          el.focus({ preventScroll: true });
          setNativeValue(el, "");
          for (let i = 1; i <= s.text.length; i++) {
            setNativeValue(el, s.text.slice(0, i));
            await tick(c, run, fast ? 0 : 75);
          }
        }
        await tick(c, run, fast ? 0 : (s.hold ?? 750));
      }
    },
    [applyPatch, initial, steps, setCursor],
  );

  /** Stops the script and puts the preview back to its first frame. */
  const reset = useCallback(() => {
    clock.current.run++;
    setConfigState(initial);
    setMount((m) => m + 1);
    setStep(-1);
    setCursor((p) => ({ ...p, visible: false, down: false }));
  }, [initial, setCursor]);

  // Focus moved by the script (e.g. a menu handing focus back to its trigger)
  // must not scroll the page: put the scroll position back. `scroll` events
  // fire after focus scrolling, so `lastY` still holds the position before it.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => void (lastY = window.scrollY);
    const onFocus = (e: FocusEvent) => {
      if (
        !clock.current.playing ||
        !stageRef.current?.contains(e.target as Node)
      )
        return;
      if (window.scrollY !== lastY)
        window.scrollTo({ top: lastY, behavior: "instant" });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocus);
    };
  }, []);

  // Stop the script when the card unmounts.
  useEffect(() => {
    const c = clock.current;
    return () => {
      c.run++;
    };
  }, []);

  const controls = useMemo(
    () => ({
      setPlaying: (on: boolean) => void (clock.current.playing = on),
      isPlaying: () => clock.current.playing,
      /** Whether the script loop is running (it stops on unmount, e.g. when the page is hidden). */
      hasStarted: () => clock.current.activeRun === clock.current.run,
      setSpeed: (v: number) => void (clock.current.speed = v),
      /** Stops the script where it is, leaving the preview interactive. */
      stop: () => void clock.current.run++,
    }),
    [],
  );

  return {
    steps,
    stageRef,
    config,
    applyPatch,
    mount,
    step,
    cursor,
    start,
    reset,
    ...controls,
  };
}

function ScriptedPreview({ slug }: { slug: string }) {
  const def = COMPONENTS[slug];
  const demo = useDemoScript(def, def.demo!);
  const {
    steps,
    stageRef,
    config,
    applyPatch,
    mount,
    step,
    cursor,
    start,
    isPlaying,
    hasStarted,
  } = demo;
  const setClockPlaying = demo.setPlaying;
  const setClockSpeed = demo.setSpeed;

  const id = useId();
  const cardRef = useRef<HTMLElement>(null);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeedState] = useState(1);

  const setPlayingBoth = useCallback(
    (on: boolean) => {
      setClockPlaying(on);
      setPlaying(on);
      if (on) {
        activeDemo = id;
        window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
      } else if (activeDemo === id) activeDemo = null;
    },
    [id, setClockPlaying],
  );

  // Pause when another preview starts.
  useEffect(() => {
    const onPlay = (e: Event) => {
      if ((e as CustomEvent).detail !== id && isPlaying()) {
        setClockPlaying(false);
        setPlaying(false);
      }
    };
    window.addEventListener(PLAY_EVENT, onPlay);
    return () => window.removeEventListener(PLAY_EVENT, onPlay);
  }, [id, isPlaying, setClockPlaying]);

  // Autoplay: while scrolling, the most visible preview plays and the others
  // wait. A preview the person paused stays paused until they press Play.
  const ratioRef = useRef(0);
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const onRank = () => {
      if (reduced || userPaused.current) return;
      const best = mostVisible();
      if (best === id && !isPlaying()) {
        setPlayingBoth(true);
        if (!hasStarted()) void start();
      } else if (best !== id && isPlaying()) {
        setPlayingBoth(false);
      }
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        ratioRef.current = entry.intersectionRatio;
        if (!userPaused.current) visibility.set(id, entry.intersectionRatio);
        window.dispatchEvent(new Event(RANK_EVENT));
      },
      { threshold: [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 1] },
    );
    io.observe(card);
    window.addEventListener(RANK_EVENT, onRank);
    return () => {
      io.disconnect();
      visibility.delete(id);
      window.removeEventListener(RANK_EVENT, onRank);
    };
  }, [id, setPlayingBoth, start, isPlaying, hasStarted]);

  const pauseByHand = () => {
    userPaused.current = true;
    visibility.delete(id);
    setPlayingBoth(false);
  };
  const playByHand = () => {
    userPaused.current = false;
    visibility.set(id, ratioRef.current);
    setPlayingBoth(true);
  };
  const toggle = () => {
    if (playing) pauseByHand();
    else {
      playByHand();
      if (!hasStarted()) void start();
    }
  };
  const restart = () => {
    playByHand();
    void start();
  };
  const jump = (i: number) => {
    playByHand();
    void start(i);
  };
  const setSpeed = (v: number) => {
    setClockSpeed(v);
    setSpeedState(v);
  };

  // Taking over with a real pointer pauses the script.
  const onStagePointerDown = (e: React.PointerEvent) => {
    if (e.isTrusted && isPlaying()) pauseByHand();
  };

  const current = steps[step];
  const tag = componentTag(slug);

  return (
    <section
      ref={cardRef}
      data-demo={slug}
      data-playing={playing || undefined}
      aria-label={`${def.name} preview`}
      className="flex flex-col gap-3"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em]">
            {def.name}
            {tag && <WipTag>{tag}</WipTag>}
          </h2>
          <Link
            href={`/components/${slug}`}
            className="inline-flex items-center gap-0.5 text-[12.5px] text-muted hover:text-ink"
          >
            Open playground <ArrowUpRight size={13} />
          </Link>
          <CodeDialog
            slug={slug}
            config={def.demo?.config}
            title={`${def.name} preview`}
            size="sm"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Speed"
            className="mr-1 flex rounded-md border border-line p-0.5"
          >
            {[0.5, 1, 2].map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={speed === v}
                onClick={() => setSpeed(v)}
                className={cn(
                  "h-6 rounded-[5px] px-1.5 text-[11.5px] tabular-nums",
                  speed === v
                    ? "bg-surface-2 font-medium text-ink"
                    : "text-muted hover:text-ink",
                )}
              >
                {v}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={restart}
            aria-label="Restart from the beginning"
            title="Restart from the beginning"
            className="grid h-8 w-8 place-items-center rounded-md border border-line text-muted hover:bg-surface-2 hover:text-ink"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink-2"
          >
            {playing ? (
              <Pause size={13} fill="currentColor" />
            ) : (
              <Play size={13} fill="currentColor" />
            )}
            {playing ? "Pause" : "Play"}
          </button>
        </div>
      </header>

      <div className="flex items-center gap-3">
        <span className="w-12 flex-none text-[12px] text-subtle tabular-nums">
          {Math.max(step + 1, 0)}/{steps.length}
        </span>
        <span
          className="min-w-0 flex-1 truncate text-[12.5px] text-ink"
          aria-live="polite"
          data-demo-step
        >
          {current ? current.label : playing ? "Starting…" : "Paused"}
        </span>
        <div
          className="hidden flex-none items-center gap-[3px] sm:flex"
          aria-label="Steps"
        >
          {steps.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => jump(i)}
              aria-label={`Jump to step ${i + 1}: ${s.label}`}
              title={s.label}
              className="group grid h-5 place-items-center px-[1px]"
            >
              <span
                className={cn(
                  "block h-[5px] w-3 rounded-full transition-colors",
                  i < step
                    ? "bg-ink/70"
                    : i === step
                      ? "bg-accent"
                      : "bg-surface-3 group-hover:bg-line-strong",
                )}
              />
            </button>
          ))}
        </div>
      </div>

      <PreviewCard
        key={mount}
        def={def}
        config={config}
        setConfig={applyPatch}
        stageRef={stageRef}
        onPointerDownCapture={onStagePointerDown}
        overlay={<DemoCursor cursor={cursor} />}
      />
    </section>
  );
}

function DemoCursor({ cursor }: { cursor: Cursor }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-[70] transition-opacity duration-200"
      style={{
        transform: `translate(${cursor.x - 3}px, ${cursor.y - 2}px)`,
        opacity: cursor.visible ? 1 : 0,
      }}
    >
      <span
        className="absolute -top-3 -left-3 h-[30px] w-[30px] rounded-full bg-accent/25 transition-transform duration-150"
        style={{ transform: cursor.down ? "scale(1)" : "scale(0)" }}
      />
      <svg
        width="18"
        height="22"
        viewBox="0 0 18 22"
        className="relative drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.3)]"
      >
        <path
          d="M1.5 1.5v16.2l4.3-4.1 2.9 6.6 2.9-1.3-2.9-6.5h6z"
          fill="#111318"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
