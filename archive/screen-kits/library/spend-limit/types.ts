/** "meter": the full card with a limit you can drag. "dial": a half circle for a dashboard corner. "strip": one line, for the top of a page. */
export type SpendLimitVariant = "meter" | "dial" | "strip";
export type SpendLimitSize = "sm" | "md" | "lg";
export type SpendLimitStatus = "ready" | "loading";

/** What happens to requests once the limit is reached. */
export type LimitAction = "notify" | "slow" | "stop";

/** Money spent from the start of the period up to and including this day. */
export interface SpendTotal {
  /** ISO date. */
  date: string;
  total: number;
}

export interface SpendGroup {
  id: string;
  name: string;
  spent: number;
  limit: number;
}

export interface SpendLimitTokens {
  radius: number;
  padding: number;
  fontSize: number;
  trackHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  warnColor: string;
  overColor: string;
}

export interface SpendLimitProps {
  spent: number;
  /** null when no limit is set. */
  limit: number | null;
  onLimitChange?: (limit: number) => void;
  /** Expected running total for the days still to come. Gives the "at this pace" line. */
  forecast?: SpendTotal[];
  /** Teams or projects with a limit of their own. */
  groups?: SpendGroup[];
  onGroupLimitChange?: (id: string, limit: number) => void;
  /** Starting choice for what happens at the limit. Leave out to hide the choice. */
  whenReached?: LimitAction;
  onWhenReachedChange?: (action: LimitAction) => void;
  title?: string;
  /** ISO currency code. */
  currency?: string;
  /** How far one step moves a limit. */
  step?: number;
  variant?: SpendLimitVariant;
  size?: SpendLimitSize;
  status?: SpendLimitStatus;
  tokens?: Partial<SpendLimitTokens>;
  className?: string;
}
