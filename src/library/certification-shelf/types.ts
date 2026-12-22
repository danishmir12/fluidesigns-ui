/** "timeline": audit periods on one time axis. "seals": a card per certificate. "row": only the seals, for a footer. */
export type CertificationShelfVariant = "timeline" | "seals" | "row";
export type CertificationShelfSize = "sm" | "md" | "lg";
export type CertificationShelfStatus = "ready" | "loading";

export interface CertificationPeriod {
  /** ISO dates. */
  from: string;
  to: string;
}

export interface Certification {
  id: string;
  /** e.g. "SOC 2 Type II" */
  name: string;
  /** Up to about 5 characters for the seal, e.g. "SOC 2". */
  short: string;
  /** What it says, in one line. */
  about: string;
  /** The certificate in force, or the planned one when it starts after today. */
  current: CertificationPeriod;
  /** Earlier ones, oldest first. A gap between them shows on the timeline. */
  earlier?: CertificationPeriod[];
  auditor: string;
  /** What the audit looked at. */
  scope: string;
  /** Link to a public document. Without it, the reader asks for the report instead. */
  url?: string;
}

export interface CertificationShelfTokens {
  radius: number;
  padding: number;
  fontSize: number;
  sealSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  warnColor: string;
  dangerColor: string;
}

export interface CertificationShelfProps {
  certifications: Certification[];
  /** Today, as an ISO date. */
  asOf: string;
  title?: string;
  /** Days before the end when a certificate counts as ending soon. Default 60. */
  warnDays?: number;
  /** Ask for a report that isn't public. */
  onRequest?: (certification: Certification) => void | Promise<void>;
  /** Certificate opened at first. */
  defaultOpenId?: string;
  variant?: CertificationShelfVariant;
  size?: CertificationShelfSize;
  status?: CertificationShelfStatus;
  tokens?: Partial<CertificationShelfTokens>;
  className?: string;
}
