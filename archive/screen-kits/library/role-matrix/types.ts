/** "matrix": every role side by side. "single": one role at a time. "compare": two roles, only where they differ. */
export type RoleMatrixVariant = "matrix" | "single" | "compare";
export type RoleMatrixSize = "sm" | "md" | "lg";
export type RoleMatrixStatus = "ready" | "readonly" | "loading";

/** "ask": allowed after someone approves it. */
export type RoleGrant = "yes" | "ask" | "no";

export interface RoleMember {
  name: string;
  avatarUrl?: string;
}

export interface MatrixRole {
  id: string;
  name: string;
  /** How many people hold it. */
  count: number;
  /** A few of them, for the avatars. */
  members?: RoleMember[];
  /** Can't be edited, e.g. the owner. */
  locked?: boolean;
}

export interface MatrixPermission {
  id: string;
  label: string;
  /** Opens sensitive data; giving it to more people shows a warning before saving. */
  sensitive?: boolean;
  grants: Record<string, RoleGrant>;
}

export interface MatrixGroup {
  title: string;
  permissions: MatrixPermission[];
}

export interface RoleChange {
  roleId: string;
  permissionId: string;
  from: RoleGrant;
  to: RoleGrant;
}

export interface RoleMatrixTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  columnWidth: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  askColor: string;
}

export interface RoleMatrixProps {
  roles: MatrixRole[];
  groups: MatrixGroup[];
  title?: string;
  /** Called with every pending change. Reject or throw to keep them pending. */
  onSave?: (changes: RoleChange[]) => void | Promise<void>;
  /** Role "single" opens on, and the first one "compare" shows. */
  defaultRoleId?: string;
  variant?: RoleMatrixVariant;
  size?: RoleMatrixSize;
  status?: RoleMatrixStatus;
  tokens?: Partial<RoleMatrixTokens>;
  className?: string;
}
