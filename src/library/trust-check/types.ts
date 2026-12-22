/** "card": the two fingerprints side by side with encryption below. "rows": a plain list. "badge": a pill that opens the rest. */
export type TrustCheckVariant = "card" | "rows" | "badge";
export type TrustCheckSize = "sm" | "md" | "lg";
export type TrustCheckStatus = "ready" | "checking" | "loading";

export interface EncryptionLayer {
  id: string;
  /** Where the data is, e.g. "On disk". */
  label: string;
  on: boolean;
  /** Shown when the row is opened, e.g. "AES-256". */
  method: string;
  /** Who holds the key, e.g. "Your key, in your vault". */
  keyHolder: string;
  /** Why it matters or why it is off, in one sentence. */
  note?: string;
}

export interface Attestation {
  /** The build you approved, as a hex string. */
  approved: string;
  /** The build the machine says it is running, as a hex string. */
  running: string;
  /** ISO date and time of the last check. */
  checkedAt: string;
  /** How long a check counts for. */
  validMinutes: number;
  /** What signed the report, e.g. "Intel TDX and NVIDIA H100". */
  signedBy: string;
}

export interface TrustCheckTokens {
  radius: number;
  padding: number;
  fontSize: number;
  printSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  okColor: string;
  alertColor: string;
}

export interface TrustCheckProps {
  attestation: Attestation;
  layers: EncryptionLayer[];
  title?: string;
  /** The current time as an ISO string, for "4 minutes ago". */
  now: string;
  /** Runs a new check and resolves to its report. Shows the Check again button. */
  onCheck?: () => Promise<Attestation>;
  variant?: TrustCheckVariant;
  size?: TrustCheckSize;
  status?: TrustCheckStatus;
  tokens?: Partial<TrustCheckTokens>;
  className?: string;
}
