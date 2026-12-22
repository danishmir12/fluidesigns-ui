/** "rail": alert points on the spend track, plus what has fired. "inbox": only what has fired. "banner": the most urgent one, for the top of a page. */
export type SpendAlertsVariant = "rail" | "inbox" | "banner";
export type SpendAlertsSize = "sm" | "md" | "lg";
export type SpendAlertsStatus = "ready" | "loading";

/** An alert that goes out when spend reaches a share of the limit. */
export interface AlertPoint {
  id: string;
  /** Share of the limit, 5 to 100. */
  percent: number;
  /** Ids of the channels it is sent to. */
  channels: string[];
}

export interface AlertChannel {
  id: string;
  label: string;
}

/** An alert that has gone out. */
export interface SpendAlert {
  id: string;
  /** ISO date. */
  date: string;
  title: string;
  /** What caused it, in a sentence. */
  detail?: string;
  /** "urgent" needs someone now; "watch" can wait for the morning. */
  level: "urgent" | "watch";
  /** Label for the button that leads to the cause, e.g. "See the runs". */
  actionLabel?: string;
}

export interface SpendAlertsTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  watchColor: string;
  urgentColor: string;
}

export interface SpendAlertsProps {
  spent: number;
  limit: number;
  points?: AlertPoint[];
  onPointsChange?: (points: AlertPoint[]) => void;
  channels?: AlertChannel[];
  /** Alerts that have fired and are not dealt with yet. */
  alerts?: SpendAlert[];
  /** Called when an alert is marked as done. */
  onResolve?: (alert: SpendAlert) => void;
  /** Called by the alert's own button. */
  onAction?: (alert: SpendAlert) => void;
  /** Expected running total per day, used to say when a point will be reached. */
  forecast?: { date: string; total: number }[];
  title?: string;
  /** ISO currency code. */
  currency?: string;
  variant?: SpendAlertsVariant;
  size?: SpendAlertsSize;
  status?: SpendAlertsStatus;
  tokens?: Partial<SpendAlertsTokens>;
  className?: string;
}
