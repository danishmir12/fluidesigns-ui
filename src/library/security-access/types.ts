/** "full": a heading, the rules for signing in, and who can get in. "compact": who can get in only. */
export type SecurityAccessVariant = "full" | "compact";
export type SecurityAccessSize = "sm" | "md" | "lg";
export type SecurityAccessStatus = "ready" | "loading" | "error";
export type AccessSortKey = "name" | "role" | "sign" | "seen";

/** One rule for signing in: a switch, or a menu when it has options. */
export interface SecurityRule {
  id: string;
  name: string;
  about?: string;
  on?: boolean;
  options?: string[];
  value?: string;
  /** It can't be changed, for example because the plan sets it. */
  locked?: boolean;
}

/** Something a person or a key can open. */
export interface AccessGrant {
  id: string;
  name: string;
  /** One of the `levels`. */
  level: string;
}

export interface AccessDevice {
  id: string;
  name: string;
  place?: string;
  /** ISO date and time. */
  lastSeen: string;
  /** The one this page is open on. */
  current?: boolean;
}

export interface AccessMember {
  id: string;
  name: string;
  /** A key signs in by itself, for a script or another product. */
  kind: "person" | "key";
  avatarUrl?: string;
  /** Under the open row: an email address, or what the key is for. */
  about?: string;
  /** One of the `roles`. */
  role: string;
  /** How they get in, e.g. "Company sign-on" or "Password only". */
  signsInWith: string;
  /** What is wrong with that, if something is. */
  problem?: string;
  /** Written on the button that fixes it, e.g. "Send reminder". */
  fix?: string;
  /** ISO date and time. Leave out for someone who hasn't been here yet. */
  lastSeen?: string;
  grants?: AccessGrant[];
  devices?: AccessDevice[];
  /** Can't be removed or given another role, such as the last admin. */
  locked?: boolean;
}

export interface SecurityAccessTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, switches that are on, and what is open. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  problemColor: string;
}

export interface SecurityAccessProps {
  members: AccessMember[];
  rules?: SecurityRule[];
  roles: string[];
  /** What a grant can be, e.g. "Can edit". The first one is for nothing at all. */
  levels?: string[];
  /** What time it is now, as an ISO date. Writes Today and Yesterday. */
  now?: string;
  /** The open row. Leave out to let the component keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Lets people change the rules. A switch gives true or false, a menu gives its option. */
  onRuleChange?: (rule: SecurityRule, value: boolean | string) => void;
  onRoleChange?: (member: AccessMember, role: string) => void;
  onGrantChange?: (member: AccessMember, grant: AccessGrant, level: string) => void;
  /** Adds the button that fixes a problem. */
  onFix?: (member: AccessMember) => void;
  /** Adds Sign out beside each device. */
  onSignOut?: (member: AccessMember, device: AccessDevice) => void;
  /** Adds Remove access. */
  onRemove?: (member: AccessMember) => void;
  /** Adds Invite someone, with a field for the address and one for the role. */
  onInvite?: (email: string, role: string) => void;
  /** Adds Try again when the list didn't load. */
  onReload?: () => void;
  variant?: SecurityAccessVariant;
  size?: SecurityAccessSize;
  status?: SecurityAccessStatus;
  tokens?: Partial<SecurityAccessTokens>;
  className?: string;
}
