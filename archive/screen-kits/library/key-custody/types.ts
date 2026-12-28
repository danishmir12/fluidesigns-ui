/** "list": one row per key. "cards": a grid. "compact": the key, its name and when it is due. */
export type KeyCustodyVariant = "list" | "cards" | "compact";
export type KeyCustodySize = "sm" | "md" | "lg";
export type KeyCustodyStatus = "ready" | "loading";

/** Who can use the key: the customer, the customer's hardware module, or the vendor. */
export type KeyHolder = "you" | "hardware" | "vendor";

export interface CustodyKey {
  id: string;
  name: string;
  /** What it locks, e.g. "Prompts and answers". */
  protects: string;
  holder: KeyHolder;
  /** Where it is kept, e.g. "Your AWS KMS, Frankfurt". */
  keptIn: string;
  /** Hex. The teeth of the drawn key are cut from it. */
  fingerprint: string;
  /** ISO date of the last rotation. */
  rotatedAt: string;
  /** Days between rotations. */
  rotateEvery: number;
  /** Access is cut: nothing can be read with this key. */
  suspended?: boolean;
}

export interface KeyCustodyTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Width of the drawn key. */
  keyWidth: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  warnColor: string;
  dangerColor: string;
}

export interface KeyCustodyProps {
  keys: CustodyKey[];
  /** Today, as an ISO date. */
  asOf: string;
  title?: string;
  /** Make a new version of the key. Resolve with its fingerprint. Without this, keys can't be rotated here. */
  onRotate?: (key: CustodyKey) => string | Promise<string>;
  /** Cut or restore access. Without this, the control is hidden. */
  onSuspend?: (key: CustodyKey, suspended: boolean) => void | Promise<void>;
  variant?: KeyCustodyVariant;
  size?: KeyCustodySize;
  status?: KeyCustodyStatus;
  tokens?: Partial<KeyCustodyTokens>;
  className?: string;
}
