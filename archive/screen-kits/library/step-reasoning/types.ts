/** "note": a card. "margin": no frame, for beside or under a step. "line": one sentence that opens. */
export type StepReasoningVariant = "note" | "margin" | "line";
export type StepReasoningSize = "sm" | "md" | "lg";
export type StepReasoningStatus = "ready" | "loading";

/** Something the agent read, and the words it relied on. */
export interface ReasonSource {
  id: string;
  /** Where it is from, e.g. "Oakline contract, page 4". */
  name: string;
  quote: string;
}

/** Plain words, or words that rest on a source. */
export type ReasonPart = string | { text: string; source: string };

export interface ReasonOption {
  id: string;
  label: string;
  /** The figures that matter, e.g. "Arrives 6 January, $1,240 more". */
  detail: string;
  /** Why it was or wasn't picked. */
  verdict: string;
}

export interface StepReason {
  id: string;
  /** The step this belongs to. */
  step: string;
  /** Two sentences at most. */
  because: ReasonPart[];
  sources?: ReasonSource[];
  options?: ReasonOption[];
  /** The option in use. */
  pickedId?: string;
  /** Set when a person changed the agent's pick. */
  pickedBy?: string;
  /** What the agent isn't sure of. */
  unsure?: string;
}

export interface StepReasoningTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  markColor: string;
  accentColor: string;
}

export interface StepReasoningProps {
  reasons: StepReason[];
  /** Controlled step. Leave out to let the component keep its own. */
  reasonId?: string;
  defaultReasonId?: string;
  onReasonChange?: (id: string) => void;
  /** Lets a person switch to another option. Leave out once it's too late to change. */
  onPick?: (reasonId: string, optionId: string) => void;
  variant?: StepReasoningVariant;
  size?: StepReasoningSize;
  status?: StepReasoningStatus;
  tokens?: Partial<StepReasoningTokens>;
  className?: string;
}
