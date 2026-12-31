/** "full": the steps, with the settings of the picked one beside them. "steps": the steps alone, only to read. */
export type AgentBuilderVariant = "full" | "steps";
export type AgentBuilderSize = "sm" | "md" | "lg";
export type AgentBuilderStatus = "ready" | "loading" | "error";

/** Something an agent can work with, such as a mailbox. */
export interface AgentTool {
  id: string;
  name: string;
  logoUrl?: string;
}

/** What can start an agent. */
export interface AgentTrigger {
  id: string;
  /** Reads on from "Starts when", e.g. "an email arrives in Refunds". */
  label: string;
}

export interface AgentStep {
  id: string;
  /** What to do, in plain words. */
  text: string;
  /** Tool id. Null until one is picked. */
  tool: string | null;
  /** Skips the step unless this is so, e.g. "the policy allows it". */
  onlyIf?: string;
  /** Waits for someone's approval before it does this. */
  asksFirst?: boolean;
}

export interface AgentPlan {
  /** Trigger id. */
  trigger: string;
  /** In the order they are done. */
  steps: AgentStep[];
}

/** What a step did when the agent was tried out. */
export interface AgentTrial {
  status: "running" | "done" | "skipped" | "error";
  text: string;
}

export interface AgentBuilderTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  /** Width of the settings, in percent. */
  settingsWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, switches, and the picked step. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  attentionColor: string;
  problemColor: string;
}

export interface AgentBuilderProps {
  name: string;
  /** The plan that is live. People change a copy of it until they publish. */
  plan: AgentPlan;
  /** Changes from an earlier visit that aren't live yet. */
  defaultDraft?: AgentPlan;
  tools: AgentTool[];
  triggers: AgentTrigger[];
  /** Gets the changed plan. Pass it back as `plan` once it is live. */
  onPublish: (plan: AgentPlan) => void;
  /** Adds a Try it button. Gets the plan as it is now, published or not. */
  onTry?: (plan: AgentPlan) => void;
  /** Turns Try it into Stop while it runs. */
  onStopTrying?: () => void;
  /** By step id. Shown under each step. */
  trial?: Record<string, AgentTrial>;
  /** Called when the plan is changed, so an old trial can go. */
  onDraftChange?: (plan: AgentPlan) => void;
  /** The picked step at the start: a step id, or "trigger". */
  defaultPicked?: string;
  /** Adds Try again when the agent didn't load. */
  onReload?: () => void;
  variant?: AgentBuilderVariant;
  size?: AgentBuilderSize;
  status?: AgentBuilderStatus;
  tokens?: Partial<AgentBuilderTokens>;
  className?: string;
}
