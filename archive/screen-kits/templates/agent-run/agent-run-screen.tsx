"use client";

/**
 * An agent run composed from the four kit components. They share one run: the
 * open step picks the reasoning and the highlighted share of time and cost,
 * and the controls move all of them. Nothing starts until you press Resume.
 */
import { useState } from "react";
import { RunControls } from "@/library/run-controls/run-controls";
import { RunMeter } from "@/library/run-meter/run-meter";
import { RunSteps } from "@/library/run-steps/run-steps";
import { StepReasoning } from "@/library/step-reasoning/step-reasoning";
import { AGENT, PERSON, TASK, reasonsFor } from "./sample-data";
import { useAgentRun } from "./use-agent-run";
import "./agent-run-screen.css";

export function AgentRunScreen() {
  const run = useAgentRun();
  const [picked, setPicked] = useState<string | null>("choose");
  const [lastReason, setLastReason] = useState("choose");
  /** While true the open step moves along with the run; opening another step stops that. */
  const [following, setFollowing] = useState(false);
  const openId = following ? run.currentId : picked;
  const reasonId = openId ?? lastReason;
  const show = (id: string | null) => {
    setLastReason(id ?? reasonId);
    setPicked(id);
    setFollowing(id === run.currentId && run.status === "running");
  };

  return (
    <div className="fdagr">
      <header className="fdagr-head">
        <h2>{TASK.title}</h2>
        <p>{TASK.meta}</p>
      </header>
      <RunControls
        agent={AGENT}
        person={PERSON}
        doing={run.doing}
        keeps={run.keeps}
        leaves={run.leaves}
        status={run.status}
        stopping={run.stopping}
        onStatusChange={(status) => {
          if (status === "running") setFollowing(true);
          run.setStatus(status);
        }}
        onHandBack={run.handBack}
        onStop={run.stop}
        onRestart={() => {
          setFollowing(true);
          run.restart();
        }}
      />
      <div className="fdagr-main">
        <RunSteps steps={run.steps} openId={openId} onOpenChange={show} status={run.status === "person" ? "person" : run.status === "running" ? "running" : "paused"} onMarkDone={run.markDone} />
        <div className="fdagr-side">
          <StepReasoning reasons={reasonsFor(run.pick, run.pickedBy, run.doneCount)} reasonId={reasonId} onReasonChange={show} onPick={run.canPick ? (_, option) => run.choose(option) : undefined} />
          <RunMeter items={run.items} limit={run.limit} onLimitChange={run.setLimit} compare={TASK.byHand} activeId={openId} onActiveChange={show} />
        </div>
      </div>
    </div>
  );
}
