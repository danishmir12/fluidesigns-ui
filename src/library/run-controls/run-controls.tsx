"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import type { RunControlsProps, RunControlsSize, RunControlsStatus, RunControlsTokens, RunControlsVariant, RunParty, RunStopMode } from "./types";
import "./run-controls.css";

export const RUN_CONTROLS_BASE_TOKENS: RunControlsTokens = {
  radius: 14,
  padding: 14,
  fontSize: 13,
  controlHeight: 34,
  background: "#ffffff",
  surface: "#f4f6fb",
  borderColor: "#e4e7f0",
  textColor: "#1b1f2a",
  mutedColor: "#646b7d",
  agentColor: "#3350c8",
  personColor: "#b4531f",
  stopColor: "#b3352e",
};

export const RUN_CONTROLS_SIZES: Record<RunControlsSize, Partial<RunControlsTokens>> = {
  sm: { fontSize: 12, padding: 10, radius: 12, controlHeight: 30 },
  md: { fontSize: 13, padding: 14, radius: 14, controlHeight: 34 },
  lg: { fontSize: 14, padding: 18, radius: 16, controlHeight: 40 },
};

export const RUN_CONTROLS_VARIANTS: Record<RunControlsVariant, { label: string; description: string }> = {
  bar: { label: "Bar", description: "One row, above the work" },
  panel: { label: "Panel", description: "Stacked, for a side column" },
  pill: { label: "Pill", description: "A dark pill that floats over the work" },
};

export function resolveRunControlsTokens(size: RunControlsSize = "md", overrides?: Partial<RunControlsTokens>): RunControlsTokens {
  return { ...RUN_CONTROLS_BASE_TOKENS, ...RUN_CONTROLS_SIZES[size], ...overrides };
}

export function runControlsTokensToStyle(t: Partial<RunControlsTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdrc-radius": px(t.radius),
    "--fdrc-pad": px(t.padding),
    "--fdrc-font": px(t.fontSize),
    "--fdrc-control": px(t.controlHeight),
    "--fdrc-bg": t.background,
    "--fdrc-surface": t.surface,
    "--fdrc-border": t.borderColor,
    "--fdrc-text": t.textColor,
    "--fdrc-muted": t.mutedColor,
    "--fdrc-agent": t.agentColor,
    "--fdrc-person": t.personColor,
    "--fdrc-stop": t.stopColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** The agent's face: eyes open while it works, shut when paused, looking across when a person has control. */
function Face({ party, status }: { party: RunParty; status: RunControlsStatus }) {
  if (party.avatarUrl) {
    return (
      <span className="fdrc-face" aria-hidden>
        {/* Plain <img>: the library stays framework-free. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={party.avatarUrl} alt="" />
      </span>
    );
  }
  const shut = status === "paused" || status === "stopped";
  const dx = status === "person" ? 3 : 0;
  return (
    <span className="fdrc-face" aria-hidden>
      <svg viewBox="0 0 32 32">
        {shut ? (
          <path d="M8.5 15c1 1.6 4 1.6 5 0M18.5 15c1 1.6 4 1.6 5 0" />
        ) : status === "done" ? (
          <path d="M8.5 16c1-2.2 4-2.2 5 0M18.5 16c1-2.2 4-2.2 5 0M12.5 21c2 1.8 5 1.8 7 0" />
        ) : (
          <path d={`M${11 + dx} 13v4.4M${21 + dx} 13v4.4`} strokeWidth="3.2" />
        )}
      </svg>
    </span>
  );
}

function Photo({ party }: { party: RunParty }) {
  return (
    <span className="fdrc-photo" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {party.avatarUrl ? <img src={party.avatarUrl} alt="" /> : initials(party.name)}
    </span>
  );
}

export function RunControls({
  agent,
  person,
  doing,
  keeps,
  leaves,
  status,
  defaultStatus = "running",
  onStatusChange,
  onStop,
  stopping = false,
  onHandBack,
  onRestart,
  variant = "bar",
  size = "md",
  tokens,
  className,
}: RunControlsProps) {
  const t = resolveRunControlsTokens(size, tokens);
  const uid = useId();
  const [own, setOwn] = useState<RunControlsStatus>(defaultStatus);
  const now = status ?? own;
  const [drawer, setDrawer] = useState<"stop" | "back" | null>(null);
  const [note, setNote] = useState("");
  const drawerRef = useRef<HTMLDivElement>(null);
  const over = now === "stopped" || now === "done";
  // A drawer only makes sense for the status it was opened in.
  const open = over || (drawer === "back" && now !== "person") ? null : drawer;

  useEffect(() => {
    if (open) drawerRef.current?.querySelector<HTMLElement>("textarea, button")?.focus({ preventScroll: true });
  }, [open]);

  const go = (next: RunControlsStatus) => {
    setDrawer(null);
    if (status === undefined) setOwn(next);
    onStatusChange?.(next);
  };
  const stop = (mode: RunStopMode) => {
    setDrawer(null);
    onStop?.(mode);
    // Without a parent to say when the step ends, both ways stop here.
    if (mode === "now" || status === undefined) go("stopped");
  };
  const handBack = () => {
    onHandBack?.(note.trim());
    setNote("");
    go("running");
  };

  const headline = {
    running: stopping ? `${agent.name} will stop after this step` : `${agent.name} is working`,
    paused: `${agent.name} is paused`,
    person: "You have control",
    stopped: "Run stopped",
    done: `${agent.name} is done`,
  }[now];

  return (
    <section
      className={className ? `fdrc ${className}` : "fdrc"}
      data-variant={variant}
      data-size={size}
      data-status={now}
      aria-label="Run controls"
      style={runControlsTokensToStyle(t)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) setDrawer(null);
      }}
    >
      <div className="fdrc-main">
        <div className="fdrc-now">
          {now === "person" ? <Photo party={person} /> : <Face party={agent} status={now} />}
          <div className="fdrc-text">
            <strong role="status">{headline}</strong>
            {doing && <span title={doing}>{doing}</span>}
          </div>
        </div>
        <div className="fdrc-actions">
          {over ? (
            onRestart && (
              <button type="button" className="fdrc-btn" onClick={onRestart}>
                <RotateCcw aria-hidden />
                Run again
              </button>
            )
          ) : (
            <>
              <div className="fdrc-switch" role="group" aria-label="Who has control">
                <button type="button" data-side="agent" aria-pressed={now !== "person"} aria-expanded={now === "person" ? open === "back" : undefined} onClick={() => now === "person" && setDrawer(open === "back" ? null : "back")}>
                  {now === "person" ? "Hand back" : agent.name}
                </button>
                <button type="button" data-side="person" aria-pressed={now === "person"} onClick={() => now !== "person" && go("person")}>
                  {now === "person" ? "You" : "Take over"}
                </button>
              </div>
              {now !== "person" && (
                <button type="button" className="fdrc-btn" data-kind="pause" onClick={() => go(now === "paused" ? "running" : "paused")}>
                  {now === "paused" ? <Play aria-hidden /> : <Pause aria-hidden />}
                  {now === "paused" ? "Resume" : "Pause"}
                </button>
              )}
              <button type="button" className="fdrc-btn" data-kind="stop" aria-expanded={open === "stop"} aria-controls={open === "stop" ? `${uid}-stop` : undefined} disabled={stopping} onClick={() => setDrawer(open === "stop" ? null : "stop")}>
                <Square aria-hidden />
                Stop
              </button>
            </>
          )}
        </div>
      </div>

      {open === "stop" && (
        <div className="fdrc-drawer" id={`${uid}-stop`} ref={drawerRef} role="group" aria-label="Stop this run">
          {(keeps || leaves) && (
            <dl>
              {keeps && (
                <div>
                  <dt>Stays done</dt>
                  <dd>{keeps}</dd>
                </div>
              )}
              {leaves && (
                <div>
                  <dt>Won&apos;t happen</dt>
                  <dd>{leaves}</dd>
                </div>
              )}
            </dl>
          )}
          <div className="fdrc-row">
            {now === "running" && (
              <button type="button" className="fdrc-btn" onClick={() => stop("after-step")}>
                Stop after this step
              </button>
            )}
            <button type="button" className="fdrc-btn" data-kind="stop-now" onClick={() => stop("now")}>
              Stop now
            </button>
            <button type="button" className="fdrc-quiet" onClick={() => setDrawer(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {open === "back" && (
        <div className="fdrc-drawer" ref={drawerRef} role="group" aria-label={`Hand back to ${agent.name}`}>
          <label htmlFor={`${uid}-note`}>Anything {agent.name} should know?</label>
          <textarea id={`${uid}-note`} rows={2} value={note} placeholder="Optional. For example, what you changed." onChange={(e) => setNote(e.target.value)} />
          <div className="fdrc-row">
            <button type="button" className="fdrc-btn" data-kind="primary" onClick={handBack}>
              Hand back
            </button>
            <button type="button" className="fdrc-quiet" onClick={() => setDrawer(null)}>
              Keep control
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
