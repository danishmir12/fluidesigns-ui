/** "full": a heading, search and the main button. "compact": the rows alone, for a page that has its own heading. */
export type DeploymentConsoleVariant = "full" | "compact";
export type DeploymentConsoleSize = "sm" | "md" | "lg";
export type DeploymentConsoleStatus = "ready" | "loading" | "error";
export type DeploymentSortKey = "name" | "version" | "hours" | "errors" | "seconds" | "by";

export interface DeploymentVersion {
  id: string;
  /** e.g. "v2.4" */
  name: string;
  /** What is new in it. */
  note?: string;
  /** Percent of the traffic it gets. All versions together make 100. */
  share: number;
  /** Percent of its answers that fail. Leave out when it has no traffic. */
  errors?: number;
  /** Seconds until 95 of 100 answers are done. */
  seconds?: number;
}

export interface DeploymentLogLine {
  /** ISO date and time. Shown in UTC. */
  at: string;
  /** The version it came from. */
  version?: string;
  text: string;
  error?: boolean;
}

export interface Deployment {
  id: string;
  name: string;
  /** Where it runs, e.g. "Frankfurt, 6 copies". */
  where?: string;
  /** What it does, or what is going on with it. */
  note?: string;
  /** Newest first. */
  versions: DeploymentVersion[];
  /** Percent of answers that failed, hour by hour, oldest first. Null for an hour without traffic. */
  hours: (number | null)[];
  requestsPerMinute?: number;
  log?: DeploymentLogLine[];
  /** 0 to 1 while its first version is starting. */
  starting?: number;
  /** Why it couldn't start. */
  problem?: string;
  deployedBy?: { name: string; avatarUrl?: string };
  /** ISO date. Shown in UTC. */
  deployedAt: string;
}

export interface DeploymentConsoleTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  /** Height of the bar that splits the traffic. */
  barHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, the handle, and what is open. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** An hour that went well. */
  goodColor: string;
  /** An hour with too many errors. */
  badColor: string;
  problemColor: string;
}

export interface DeploymentConsoleProps {
  deployments: Deployment[];
  /** More percent of failed answers than this is too many. */
  errorLimit?: number;
  /** What time it is now, as an ISO date. Writes Today and Yesterday. */
  now?: string;
  /** The open row. Leave out to let the console keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Lets people split the traffic, or send all of it to one version. Percent by version id, adding up to 100. */
  onTraffic?: (deployment: Deployment, shares: Record<string, number>) => void;
  /** Adds a New deployment button. */
  onCreate?: () => void;
  /** Adds an Open model link to the open row. */
  onOpenModel?: (deployment: Deployment) => void;
  /** Adds an Open log link over the last lines. */
  onOpenLog?: (deployment: Deployment) => void;
  /** Adds Try again to one that couldn't start. */
  onRetry?: (deployment: Deployment) => void;
  /** Adds Try again when the list itself didn't load. */
  onReload?: () => void;
  variant?: DeploymentConsoleVariant;
  size?: DeploymentConsoleSize;
  status?: DeploymentConsoleStatus;
  tokens?: Partial<DeploymentConsoleTokens>;
  className?: string;
}
