/** "full": a heading, search and the main button. "compact": the rows alone, for a page that has its own heading. */
export type AuditLogVariant = "full" | "compact";
export type AuditLogSize = "sm" | "md" | "lg";
export type AuditLogStatus = "ready" | "loading" | "error";

export interface AuditActor {
  id: string;
  name: string;
  avatarUrl?: string;
  /** A key or a script, not a person. */
  machine?: boolean;
}

/** One thing that is different now. */
export interface AuditChange {
  what: string;
  before?: string;
  after?: string;
}

export interface AuditEvent {
  id: string;
  /** ISO date and time. Shown in UTC. */
  at: string;
  by: AuditActor;
  /** What was done, e.g. "Changed the role of". */
  did: string;
  /** What it was done to. Written after `did`, a little heavier. */
  to: string;
  /** The part of the product, e.g. "People". The Area heading filters by it. */
  area: string;
  changes?: AuditChange[];
  /** Where it was done from. */
  device?: string;
  place?: string;
  address?: string;
  /** Why someone should look at it. Leave out for everyday changes. */
  check?: string;
  /** What came of the look. */
  checked?: { result: "fine" | "undone"; by: string; at: string };
  /** It can be put back as it was. */
  canUndo?: boolean;
}

export interface AuditLogTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is open or picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** "To check", beside a change. */
  attentionColor: string;
}

export interface AuditLogProps {
  /** Newest first. */
  events: AuditEvent[];
  /** What time it is now, as an ISO date. Writes Today and Yesterday, and counts back the last 7 days. */
  now?: string;
  /** The open row. Leave out to let the log keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Lets people say a change is fine, or undo it. Null takes that back. */
  onCheck?: (event: AuditEvent, result: "fine" | "undone" | null) => void;
  /** Adds Download log. It gets the changes that are shown. */
  onDownload?: (events: AuditEvent[]) => void;
  /** Adds Show earlier changes under the last row. */
  onMore?: () => void;
  /** Adds Try again when the log didn't load. */
  onReload?: () => void;
  variant?: AuditLogVariant;
  size?: AuditLogSize;
  status?: AuditLogStatus;
  tokens?: Partial<AuditLogTokens>;
  className?: string;
}
