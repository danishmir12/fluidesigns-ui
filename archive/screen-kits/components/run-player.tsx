"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import type { RunControlsStatus } from "@/library/run-controls/types";

/** Plays the Agent run kit's sample run. Sits above the preview card; nothing moves until it's pressed. */
export function RunPlayer({ status, onStatus, onRestart }: { status: RunControlsStatus; onStatus: (s: RunControlsStatus) => void; onRestart: () => void }) {
  const over = status === "done" || status === "stopped";
  const running = status === "running";
  const Icon = over ? RotateCcw : running ? Pause : Play;
  return (
    <button
      type="button"
      data-run-player
      onClick={() => (over ? onRestart() : onStatus(running ? "paused" : "running"))}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface pl-3.5 pr-4 text-[13.5px] font-medium transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <Icon size={15} fill={over ? "none" : "currentColor"} />
      {over ? "Play the run again" : running ? "Pause the run" : "Play the run"}
    </button>
  );
}
