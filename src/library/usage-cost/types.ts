/** "full": the days and the list under them. "days": the days alone, for a page that has its own list. */
export type UsageCostVariant = "full" | "days";
export type UsageCostSize = "sm" | "md" | "lg";
export type UsageCostStatus = "ready" | "loading" | "error";
export type UsageSortKey = "requests" | "each" | "cost";

/** Dollars and requests, a number a day from the first day on. Leave out the days that are still to come. */
export interface UsageDays {
  cost: number[];
  requests: number[];
}

export interface UsagePart extends UsageDays {
  id: string;
  name: string;
}

export interface UsageEntry extends UsageDays {
  id: string;
  name: string;
  logoUrl?: string;
  /** What it was used for. Shown when the row is open, and adds up to the row. */
  parts?: UsagePart[];
}

/** One way to divide the same costs, such as by model or by team. */
export interface UsageGroup {
  id: string;
  /** Over the names, e.g. "Model". */
  label: string;
  /** Over what an open row holds, e.g. "Used for". */
  partsLabel?: string;
  entries: UsageEntry[];
}

export interface UsageLimit {
  dollars: number;
  /** Stops requests once it is reached. Otherwise they go on. */
  stops: boolean;
}

export interface UsageRange {
  /** ISO dates, both included. */
  from: string;
  to: string;
}

export interface UsageCostTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  /** Height of the days. */
  chartHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and the part of the open row in every day. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** What a day cost. */
  barColor: string;
  /** What the days to come may cost. */
  restColor: string;
  attentionColor: string;
  problemColor: string;
}

export interface UsageCostProps {
  /** The same costs, divided in one or more ways. The first is shown first. */
  groups: UsageGroup[];
  /** First day, as an ISO date. */
  start: string;
  /** How many days there are, e.g. 31 for December. */
  days: number;
  /** What a period is called, e.g. "December". */
  period: string;
  /** The most it may cost. Null for no limit. */
  limit?: UsageLimit | null;
  /** Adds a button to change the limit. */
  onLimitChange?: (limit: UsageLimit) => void;
  groupId?: string;
  defaultGroupId?: string;
  onGroupChange?: (id: string) => void;
  /** The open row. Leave out to let the component keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Called when some days are picked, and with null for all of them. */
  onRangeChange?: (range: UsageRange | null) => void;
  /** Adds a Download costs link. Gets the days that are shown. */
  onDownload?: (range: UsageRange) => void;
  /** Adds Try again when the costs didn't load. */
  onReload?: () => void;
  variant?: UsageCostVariant;
  size?: UsageCostSize;
  status?: UsageCostStatus;
  tokens?: Partial<UsageCostTokens>;
  className?: string;
}
