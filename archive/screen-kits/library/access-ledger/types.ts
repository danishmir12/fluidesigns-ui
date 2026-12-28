/** "table": columns for a full page. "feed": sentences grouped by day. "recent": the last few, for a side panel. */
export type AccessLedgerVariant = "table" | "feed" | "recent";
export type AccessLedgerSize = "sm" | "md" | "lg";
export type AccessLedgerStatus = "ready" | "loading";

export type AccessAction = "viewed" | "downloaded" | "exported" | "shared" | "changed" | "denied";

export interface AccessPerson {
  id: string;
  name: string;
  /** Company or team. */
  org?: string;
  avatarUrl?: string;
  /** An API key or job rather than a person. */
  system?: boolean;
}

export interface AccessEntry {
  id: string;
  /** ISO date and time (shown in UTC). */
  at: string;
  person: AccessPerson;
  action: AccessAction;
  /** What was touched, e.g. "Consent forms". */
  target: string;
  /** How much, e.g. "240 clips". */
  amount?: string;
  /** The purpose the person gave. */
  purpose?: string;
  /** Shown when the row is opened. */
  details?: { label: string; value: string }[];
}

export interface AccessLedgerTokens {
  radius: number;
  padding: number;
  fontSize: number;
  chartHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  deniedColor: string;
}

export interface AccessLedgerProps {
  /** Any order; shown newest first. */
  entries: AccessEntry[];
  title?: string;
  /** First and last day of the chart, as ISO dates. Defaults to the range of the entries. */
  from?: string;
  to?: string;
  /** Activity per day, with drag to pick a range. */
  showChart?: boolean;
  /** Search, action and person filters. */
  showFilters?: boolean;
  /** How many entries "recent" starts with. */
  recentCount?: number;
  /** Called when a row is opened or closed. */
  onOpenEntry?: (entry: AccessEntry | null) => void;
  variant?: AccessLedgerVariant;
  size?: AccessLedgerSize;
  status?: AccessLedgerStatus;
  tokens?: Partial<AccessLedgerTokens>;
  className?: string;
}
