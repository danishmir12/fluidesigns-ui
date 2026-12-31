/** "full": with a heading and the buttons. "steps": the steps alone, for a page that has its own. */
export type AgentRunVariant = "full" | "steps";
export type AgentRunSize = "sm" | "md" | "lg";
export type AgentRunStatus = "ready" | "loading" | "error";

/** One thing the agent asked of a tool. */
export interface RunCall {
  tool: string;
  asked: string;
  got: string;
  seconds: number;
  failed?: boolean;
}

/** One line of what someone is asked to approve. */
export interface RunFact {
  id: string;
  label: string;
  value: string;
  /** Can be changed before it is approved. */
  editable?: boolean;
}

export interface RunStep {
  id: string;
  /** Once it is done, e.g. "Refunded the order". */
  title: string;
  /** Until then, e.g. "Refund the order". */
  todo: string;
  /** "waiting" needs an answer. "yours" is done by a person instead. */
  status: "todo" | "running" | "waiting" | "yours" | "done" | "skipped" | "failed";
  /** Seconds after the run began, without the time spent waiting for someone. */
  start?: number;
  /** How long it took, or has taken so far. */
  seconds?: number;
  /** In dollars. */
  cost?: number;
  /** Why it did this, in a sentence. When it failed, what went wrong. */
  why?: string;
  calls?: RunCall[];
  /** What it wants a yes for. Stays with the step after the answer. A changed fact is changed in the question too. */
  ask?: { question: string; approve: string; facts: RunFact[] };
  /** What someone answered, e.g. "You approved $38.00. It asked for $42.00." */
  answer?: string;
}

export interface AgentRunData {
  /** Name of the agent. */
  agent: string;
  /** What this run is about. */
  task: string;
  status: "working" | "waiting" | "yours" | "paused" | "stopped" | "failed" | "done";
  steps: RunStep[];
}

export interface AgentRunTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  /** Height of the block that shows when a step ran. */
  blockHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, the open row, and the step it is on. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** Blocks that worked. */
  doneColor: string;
  /** Blocks that didn't. */
  failedColor: string;
  problemColor: string;
}

export interface AgentRunProps {
  run: AgentRunData;
  /** The open row. Leave out to let the component keep it: it opens the step that needs someone. */
  openId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Gets the facts by id, with what someone changed. */
  onApprove?: (step: RunStep, facts: Record<string, string>) => void;
  onDecline?: (step: RunStep) => void;
  onPause?: () => void;
  onResume?: () => void;
  onStop?: () => void;
  /** Tries the failed step again. */
  onRetry?: (step: RunStep) => void;
  /** Adds "Do it myself" to a step that waits or failed. */
  onTakeOver?: (step: RunStep) => void;
  /** Someone did the step themselves, or gives it back. */
  onHandBack?: (step: RunStep, done: boolean) => void;
  /** Adds Run again once it is over. */
  onAgain?: () => void;
  /** Adds Try again when the run didn't load. */
  onReload?: () => void;
  variant?: AgentRunVariant;
  size?: AgentRunSize;
  status?: AgentRunStatus;
  tokens?: Partial<AgentRunTokens>;
  className?: string;
}
