/** "thread": steps on one line, looping where the agent tried again. "table": dense rows with time and cost. "now": the step in hand with its neighbours. */
export type RunStepsVariant = "thread" | "table" | "now";
export type RunStepsSize = "sm" | "md" | "lg";
/** "person": someone has taken over the step in hand. */
export type RunStepsStatus = "running" | "paused" | "person" | "loading";

/** Picks the icon. */
export type RunStepKind = "read" | "search" | "compare" | "think" | "write" | "message";
export type RunStepState = "done" | "current" | "waiting" | "failed" | "skipped";

/** One use of a tool, in words a manager would use. */
export interface RunToolCall {
  id: string;
  /** Name of the tool or system. */
  tool: string;
  /** What the agent asked it for. */
  asked: string;
  /** What came back. */
  got?: string;
  state: RunStepState;
  seconds?: number;
}

export interface RunStep {
  id: string;
  kind: RunStepKind;
  title: string;
  /** Why, in one short sentence. */
  reason?: string;
  state: RunStepState;
  seconds?: number;
  cost?: number;
  calls?: RunToolCall[];
  /** Set when a person did this step instead of the agent. */
  doneBy?: string;
}

export interface RunStepsTokens {
  radius: number;
  padding: number;
  fontSize: number;
  nodeSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  agentColor: string;
  personColor: string;
  failedColor: string;
}

export interface RunStepsProps {
  steps: RunStep[];
  title?: string;
  /** Sign before costs. */
  currency?: string;
  /** Controlled open step. Leave out to let the component keep its own. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Shown on the current step while a person has control. */
  onMarkDone?: (id: string) => void;
  /** Adds a Try again button to a failed step. */
  onRetry?: (id: string) => void;
  variant?: RunStepsVariant;
  size?: RunStepsSize;
  status?: RunStepsStatus;
  tokens?: Partial<RunStepsTokens>;
  className?: string;
}
