/** "full": a heading, search, and who can get in. "compact": who can get in only. */
export type AccessTableVariant = "full" | "compact";
export type AccessTableSize = "sm" | "md" | "lg";
export type AccessTableStatus = "ready" | "loading" | "error";
export type AccessSortKey = "name" | "role" | "sign" | "seen";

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

export interface AccessTableTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is open. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  problemColor: string;
}

export interface AccessTableProps {
  members: AccessMember[];
  roles: string[];
  /** What a grant can be, e.g. "Can edit". The first one is for nothing at all. */
  levels?: string[];
  /** What time it is now, as an ISO date. Writes Today and Yesterday. */
  now?: string;
  /** The open row. Leave out to let the component keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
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
  variant?: AccessTableVariant;
  size?: AccessTableSize;
  status?: AccessTableStatus;
  tokens?: Partial<AccessTableTokens>;
  className?: string;
}
