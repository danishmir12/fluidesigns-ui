/** "builder": choices beside a live preview of the cover page. "panel": choices only. "bar": one line, choices open on demand. */
export type EvidencePackVariant = "builder" | "panel" | "bar";
export type EvidencePackSize = "sm" | "md" | "lg";
/** Leave undefined and the component follows the promise returned by onBuild. */
export type EvidencePackStatus = "ready" | "building" | "done" | "error";

export type EvidenceFormat = "pdf" | "csv" | "json";

export interface EvidenceSection {
  id: string;
  title: string;
  description?: string;
  pages: number;
  /** Always included, can't be switched off. */
  required?: boolean;
}

export interface EvidenceRecipient {
  name: string;
  firm?: string;
}

export interface EvidenceOptions {
  sections: string[];
  format: EvidenceFormat;
  /** Names of contributors and staff are blacked out. */
  redactNames: boolean;
  /** Days the download link works. */
  linkDays: number;
}

export interface EvidenceResult {
  fileName: string;
  /** SHA-256 or similar, so the reader can check the file is untouched. */
  hash?: string;
  url?: string;
}

export interface EvidencePackTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  deskColor: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  errorColor: string;
}

export interface EvidencePackProps {
  /** What the pack proves, printed on the cover, e.g. "Kitchen actions v4". */
  subject: string;
  sections: EvidenceSection[];
  recipient: EvidenceRecipient;
  /** A name to print on the cover, so the effect of redaction is visible. */
  signedBy?: string;
  /** Today as an ISO date, printed on the cover. */
  asOf: string;
  defaultOptions?: Partial<EvidenceOptions>;
  formats?: EvidenceFormat[];
  linkDayChoices?: number[];
  /** Build the file. Return the result (or a promise of it) to show the receipt. */
  onBuild?: (options: EvidenceOptions) => EvidenceResult | void | Promise<EvidenceResult | void>;
  /** Shown when status is "done" and the component didn't build it itself. */
  result?: EvidenceResult;
  variant?: EvidencePackVariant;
  size?: EvidencePackSize;
  status?: EvidencePackStatus;
  tokens?: Partial<EvidencePackTokens>;
  className?: string;
}
