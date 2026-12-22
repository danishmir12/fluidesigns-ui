/** "console": every line, with a chart and filters. "errors": the same errors and warnings gathered together. "tail": the last few lines, for a side panel. */
export type LiveLogsVariant = "console" | "errors" | "tail";
export type LiveLogsSize = "sm" | "md" | "lg";
export type LiveLogsStatus = "ready" | "loading" | "disconnected";

export type LogLevel = "info" | "warning" | "error";

export interface LogEntry {
  id: string;
  /** ISO date and time (shown in UTC). */
  at: string;
  level: LogLevel;
  /** What wrote it, e.g. a version: "v2.4". */
  source?: string;
  message: string;
  /** Shown when the line is opened. */
  fields?: { label: string; value: string }[];
}

export interface LiveLogsTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Height of the scrolling area. */
  height: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  warningColor: string;
  errorColor: string;
}

export interface LiveLogsProps {
  /** Any order; shown oldest first, like a terminal. */
  entries: LogEntry[];
  title?: string;
  /** Fetches lines newer than the last one. Shows the Follow button; called on a timer only while following. */
  onPoll?: () => LogEntry[] | Promise<LogEntry[]>;
  pollMs?: number;
  /** Lines over time, with errors in colour. Pick a bar to see only that moment. */
  showChart?: boolean;
  showFilters?: boolean;
  /** How many lines "tail" keeps. */
  tailCount?: number;
  /** Called by the Reconnect button of the "disconnected" status. */
  onReconnect?: () => void;
  variant?: LiveLogsVariant;
  size?: LiveLogsSize;
  status?: LiveLogsStatus;
  tokens?: Partial<LiveLogsTokens>;
  className?: string;
}
