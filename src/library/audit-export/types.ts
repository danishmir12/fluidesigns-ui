/** "panel": controls with the file preview under them. "split": side by side. "bar": one line for a page header. */
export type AuditExportVariant = "panel" | "split" | "bar";
export type AuditExportSize = "sm" | "md" | "lg";
export type AuditExportStatus = "ready" | "loading";

/** "cef" is the line format security monitoring tools read. */
export type AuditFormat = "csv" | "json" | "cef";

export interface AuditEvent {
  id: string;
  /** ISO date and time, UTC. */
  at: string;
  /** Who did it, e.g. an email or a service name. */
  actor: string;
  /** Machine name, e.g. "role.updated". */
  action: string;
  /** Matches a category id. */
  category: string;
  target: string;
  result: "allowed" | "refused";
  ip?: string;
}

export interface AuditCategory {
  id: string;
  label: string;
}

/** What was picked, with the finished file. */
export interface AuditExportFile {
  from: string;
  to: string;
  categories: string[];
  format: AuditFormat;
  hideIp: boolean;
  count: number;
  fileName: string;
  text: string;
}

export interface AuditExportTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  /** Behind the file preview. */
  paperColor: string;
  /** Refused events in the preview, and errors. */
  refusedColor: string;
}

export interface AuditExportProps {
  events: AuditEvent[];
  categories: AuditCategory[];
  /** Today, as an ISO date. */
  asOf: string;
  title?: string;
  /** How many days back events are kept. Limits the date fields. Default 365. */
  keptDays?: number;
  defaultDays?: number;
  defaultFormat?: AuditFormat;
  /** Start of the file name. Default "audit-log". */
  filePrefix?: string;
  /** Called with the finished file. Without it, the file is downloaded in the browser. */
  onExport?: (file: AuditExportFile) => void | Promise<void>;
  /** Called after a successful export, also when the browser downloaded it. */
  onExported?: (file: AuditExportFile) => void;
  variant?: AuditExportVariant;
  size?: AuditExportSize;
  status?: AuditExportStatus;
  tokens?: Partial<AuditExportTokens>;
  className?: string;
}
