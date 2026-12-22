/** "flow": requests drawn as ribbons into each version. "list": the versions without the drawing. "bar": the split alone. */
export type TrafficSplitVariant = "flow" | "list" | "bar";
export type TrafficSplitSize = "sm" | "md" | "lg";
export type TrafficSplitStatus = "ready" | "locked" | "loading";

export interface ModelVersion {
  id: string;
  /** e.g. "v2.4". */
  label: string;
  /** What changed, in a few words. */
  note: string;
  /** e.g. "Today, 13:50" */
  deployed: string;
  /** Share of traffic, 0 to 100. The shares of all versions add up to 100. */
  share: number;
  /** Percent of requests that failed. Leave out when it has had no traffic lately. */
  errorRate?: number;
  /** Slowest 5% of answers, in milliseconds. */
  p95Ms?: number;
}

/** Percent per version id. */
export type TrafficShares = Record<string, number>;

export interface TrafficSplitTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  /** The newest version. */
  newColor: string;
  /** The version before it. */
  stableColor: string;
  alertColor: string;
}

export interface TrafficSplitProps {
  /** Newest first. */
  versions: ModelVersion[];
  title?: string;
  requestsPerMinute?: number;
  /** Error rates at or above this are marked. */
  errorLimit?: number;
  /** Saves a new split. While it resolves the controls wait; if it throws, the old split stays. */
  onApply?: (shares: TrafficShares, reason: "split" | "rollback" | "promote" | "undo") => void | Promise<void>;
  variant?: TrafficSplitVariant;
  size?: TrafficSplitSize;
  /** "locked": the split can be read but not changed. */
  status?: TrafficSplitStatus;
  tokens?: Partial<TrafficSplitTokens>;
  className?: string;
}
