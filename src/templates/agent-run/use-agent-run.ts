"use client";

/**
 * A stand-in for a live agent. It plays the sample plan forward while the run
 * is working, so every component shows the same moment. Swap it for your own
 * run events: the components only need the values it returns.
 */
import { useEffect, useState } from "react";
import type { RunControlsStatus, RunStopMode } from "@/library/run-controls/types";
import type { RunMeterItem } from "@/library/run-meter/types";
import type { RunStep, RunStepState } from "@/library/run-steps/types";
import { LIMIT, PERSON, SAILINGS, planFor, secondsOf, titleOf, type SailingId } from "./sample-data";

/** Run seconds that pass per real second. */
export const SPEED = 4;
const TICK = 250;

interface RunState {
  status: RunControlsStatus;
  /** Index of the step in hand, and seconds spent in it. */
  at: number;
  into: number;
  /** Steps a person finished, with the agent's seconds before they took over. */
  byPerson: Record<string, number>;
  stopping: boolean;
  limit: number;
  pick: SailingId;
  pickedBy?: string;
  /** What the person said when handing back; dropped once the step ends. */
  note?: string;
}

/** The sample opens just before the first booking, when nothing is committed yet. */
export const START_AT = 5;
const start = (at: number, status: RunControlsStatus): RunState => ({ status, at, into: 0, byPerson: {}, stopping: false, limit: LIMIT, pick: "northline" });

/** Seconds and cost used by step `i` so far. */
function used(s: RunState, i: number) {
  const plan = planFor(s.pick)[i];
  if (!plan || i > s.at) return { seconds: 0, cost: 0 };
  const whole = secondsOf(plan);
  const seconds = s.byPerson[plan.id] ?? (i < s.at ? whole : s.into);
  return { seconds, cost: (plan.cost * seconds) / whole };
}
const costOf = (s: RunState) => Math.round(planFor(s.pick).reduce((a, _, i) => a + used(s, i).cost, 0) * 100) / 100;

/** Moves past the step in hand. */
function advance(s: RunState): RunState {
  const at = s.at + 1;
  const next = { ...s, at, into: 0, note: undefined };
  if (at >= planFor(s.pick).length) return { ...next, status: "done", stopping: false };
  return s.stopping ? { ...next, status: "stopped", stopping: false } : next;
}

function tick(s: RunState): RunState {
  if (s.status !== "running") return s;
  const into = s.into + (SPEED * TICK) / 1000;
  const next = into >= secondsOf(planFor(s.pick)[s.at]) ? advance(s) : { ...s, into };
  return next.status === "running" && costOf(next) >= next.limit ? { ...next, status: "paused" } : next;
}

const isOver = (s: RunState) => s.status === "stopped" || s.status === "done";

/** The steps and their time and cost at one moment of the run. */
function snapshot(run: RunState): { steps: RunStep[]; items: RunMeterItem[] } {
  const plan = planFor(run.pick);
  const over = isOver(run);

  const steps = plan.map((p, i): RunStep => {
    const state: RunStepState = i < run.at ? "done" : over ? "skipped" : i === run.at ? "current" : "waiting";
    const person = p.id in run.byPerson;
    const { seconds, cost } = used(run, i);
    const calls = p.calls.map((c, n) => {
      const from = p.calls.slice(0, n).reduce((a, x) => a + x.seconds, 0);
      const spent = person ? run.byPerson[p.id] : i < run.at ? Infinity : i === run.at ? run.into : 0;
      const finished = spent >= from + c.seconds;
      const begun = i === run.at && !over && run.into > 0 && spent >= from;
      return {
        id: `${p.id}-${n}`,
        tool: c.tool,
        asked: c.asked,
        got: finished ? c.got : person ? `Done by ${PERSON.name}` : undefined,
        state: (finished || person ? (c.failed ? "failed" : "done") : begun ? "current" : over ? "skipped" : "waiting") as RunStepState,
        seconds: finished ? c.seconds : undefined,
      };
    });
    return { id: p.id, kind: p.kind, title: titleOf(p, i < run.at), reason: p.reason, state, seconds: seconds || undefined, cost: cost || undefined, calls, doneBy: person ? PERSON.name : undefined };
  });

  const items = plan
    .map((p, i): RunMeterItem => ({ id: p.id, label: titleOf(p, i < run.at), ...used(run, i), doneBy: p.id in run.byPerson ? PERSON.name : undefined }))
    .filter((i) => i.seconds > 0);
  return { steps, items };
}

/** A still moment: `into` seconds into step `at`. */
export const momentOf = (at: number, into: number, status: RunControlsStatus = "running") => snapshot({ ...start(at, status), into });

export function useAgentRun({ startAt = START_AT, status: first = "paused" as RunControlsStatus } = {}) {
  const [run, setRun] = useState(() => start(startAt, first));
  const running = run.status === "running";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setRun(tick), TICK);
    return () => clearInterval(id);
  }, [running]);

  const plan = planFor(run.pick);
  const over = isOver(run);
  const { steps, items } = snapshot(run);

  const current = plan[run.at];
  const booked = steps.find((s) => s.id === "book")!.calls!.filter((c) => c.state === "done").length;
  const call = steps[run.at]?.calls?.find((c) => c.state === "current");
  const left = plan.slice(run.at).map((p) => p.title);
  const atLimit = run.status === "paused" && costOf(run) >= run.limit;

  return {
    status: run.status,
    stopping: run.stopping,
    steps,
    items,
    limit: run.limit,
    pick: run.pick,
    pickedBy: run.pickedBy,
    currentId: current?.id ?? plan[plan.length - 1].id,
    doneCount: run.at,
    /** The sailing can change until the first container is being booked. */
    canPick: !over && (run.at < START_AT || (run.at === START_AT && run.into === 0)),
    doing: run.status === "done" ? `Three containers arrive ${SAILINGS[run.pick].arrives}` : run.status === "stopped" ? `${run.at} of ${plan.length} steps done` : atLimit ? "Reached the cost limit. Raise it to carry on" : run.status === "running" ? (run.note ? `Using your note: “${run.note}”` : (call?.asked ?? current.title)) : run.status === "person" ? current.title : `Next: ${current.title}`,
    keeps: booked ? `${booked} of 3 containers booked` : "The research. Nothing is booked yet",
    leaves: left.map((t, i) => (i ? t.charAt(0).toLowerCase() + t.slice(1) : t)).join(", "),
    setStatus: (status: RunControlsStatus) => setRun((s) => (status === "running" && costOf(s) >= s.limit ? { ...s, status: "paused" } : { ...s, status, stopping: false })),
    stop: (mode: RunStopMode) => setRun((s) => (mode === "after-step" ? { ...s, stopping: true } : { ...s, status: "stopped", stopping: false })),
    markDone: () => setRun((s) => advance({ ...s, byPerson: { ...s.byPerson, [planFor(s.pick)[s.at].id]: s.into } })),
    setLimit: (limit: number) => setRun((s) => ({ ...s, limit })),
    choose: (pick: string) => setRun((s) => ({ ...s, pick: pick as SailingId, pickedBy: pick === "northline" ? undefined : PERSON.name })),
    handBack: (note: string) => setRun((s) => ({ ...s, note: note || undefined })),
    /** Plays again from where the sample opens. */
    restart: () => setRun(start(START_AT, "running")),
  };
}
