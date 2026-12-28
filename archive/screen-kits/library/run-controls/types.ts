/** "bar": one row. "panel": stacked, for a side column. "pill": a dark pill that floats over the work. */
export type RunControlsVariant = "bar" | "panel" | "pill";
export type RunControlsSize = "sm" | "md" | "lg";
/** "person": someone has taken over and the agent is waiting. */
export type RunControlsStatus = "running" | "paused" | "person" | "stopped" | "done";
/** "after-step": finish the step in hand first. "now": drop it where it is. */
export type RunStopMode = "after-step" | "now";

export interface RunParty {
  name: string;
  /** Without one, the agent gets a small face and a person gets initials. */
  avatarUrl?: string;
}

export interface RunControlsTokens {
  radius: number;
  padding: number;
  fontSize: number;
  controlHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  agentColor: string;
  personColor: string;
  stopColor: string;
}

export interface RunControlsProps {
  agent: RunParty;
  /** The person who can take over. */
  person: RunParty;
  /** What is happening now, in a few words. Shown under the status. */
  doing?: string;
  /** What stays done if the run stops here. Shown before stopping. */
  keeps?: string;
  /** What will be left undone. Shown before stopping. */
  leaves?: string;
  /** Controlled status. Leave out to let the component keep its own. */
  status?: RunControlsStatus;
  defaultStatus?: RunControlsStatus;
  onStatusChange?: (status: RunControlsStatus) => void;
  /** Called with how to stop. With "after-step" you set the status to "stopped" once the step ends. */
  onStop?: (mode: RunStopMode) => void;
  /** True while a stop after this step is pending. */
  stopping?: boolean;
  /** Called when control goes back to the agent, with the note for it (may be empty). */
  onHandBack?: (note: string) => void;
  /** Shows a Run again button once the run is stopped or done. */
  onRestart?: () => void;
  variant?: RunControlsVariant;
  size?: RunControlsSize;
  tokens?: Partial<RunControlsTokens>;
  className?: string;
}
