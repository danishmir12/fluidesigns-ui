/** "ribbon": time above, cost below, joined step by step. "receipt": an itemised slip. "line": one row, for a header. */
export type RunMeterVariant = "ribbon" | "receipt" | "line";
export type RunMeterSize = "sm" | "md" | "lg";
export type RunMeterStatus = "ready" | "loading";

/** Time and cost of one step so far. */
export interface RunMeterItem {
  id: string;
  label: string;
  seconds: number;
  cost: number;
  /** Set when a person did it. */
  doneBy?: string;
}

export interface RunMeterTokens {
  radius: number;
  padding: number;
  fontSize: number;
  barHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  timeColor: string;
  costColor: string;
  limitColor: string;
}

export interface RunMeterProps {
  /** Steps that have used time or money, in order. */
  items: RunMeterItem[];
  title?: string;
  currency?: string;
  /** The run pauses when its cost reaches this. */
  limit?: number;
  /** Adds buttons to change the limit. */
  onLimitChange?: (limit: number) => void;
  limitStep?: number;
  /** Comparison line, e.g. "About 50 minutes by hand". */
  compare?: string;
  /** Controlled highlighted step. */
  activeId?: string | null;
  /** Called when a step is picked. */
  onActiveChange?: (id: string | null) => void;
  /** Small print on the receipt, e.g. the run's number. */
  reference?: string;
  variant?: RunMeterVariant;
  size?: RunMeterSize;
  status?: RunMeterStatus;
  tokens?: Partial<RunMeterTokens>;
  className?: string;
}
