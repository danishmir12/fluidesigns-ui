/** "deed": the full record with its seal. "panel": the same content, plainer, for side panels. "strip": one line for tables and headers. */
export type LicenceRecordVariant = "deed" | "panel" | "strip";
export type LicenceRecordSize = "sm" | "md" | "lg";
/** "withdrawn" when the supplier has pulled the licence; "loading" while the record is fetched. */
export type LicenceRecordStatus = "ready" | "withdrawn" | "loading";

export type TermRule = "allowed" | "limited" | "prohibited";

export interface LicenceTerm {
  /** Keep the same id across consent versions, so changes can be marked. */
  id: string;
  label: string;
  rule: TermRule;
  /** Short condition, e.g. "Internal models only". */
  detail?: string;
  /** Clause number in the agreement, e.g. "4.1". */
  clause: string;
  /** The wording of the clause, shown when the term is opened. */
  text: string;
}

export interface ConsentVersion {
  id: string;
  /** e.g. "v3.2". */
  label: string;
  /** ISO date the wording took effect. */
  date: string;
  /** What this version changed, in a sentence. */
  note: string;
  /** People who signed this version. */
  signed: number;
  terms: LicenceTerm[];
}

export interface LicenceSupplier {
  name: string;
  place?: string;
  logoUrl?: string;
  verified?: boolean;
}

export interface LicenceDetails {
  id: string;
  title: string;
  /** ISO dates. */
  validFrom: string;
  validUntil: string;
}

export interface LicenceRecordTokens {
  radius: number;
  padding: number;
  fontSize: number;
  sealSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  sealColor: string;
  allowedColor: string;
  limitedColor: string;
  prohibitedColor: string;
}

export interface LicenceRecordProps {
  supplier: LicenceSupplier;
  licence: LicenceDetails;
  /** Oldest first. */
  versions: ConsentVersion[];
  /** People in the dataset, for the share who signed each version. */
  contributors?: number;
  /** Controlled consent version. Leave undefined to let the component keep its own (it starts on the newest). */
  versionId?: string;
  onVersionChange?: (id: string) => void;
  /** Today as an ISO date. Passed in so server and browser agree. */
  asOf: string;
  /** Days before the end date when the record starts to warn. */
  warnDays?: number;
  /** Shows a "Read agreement" button. */
  onOpenAgreement?: () => void;
  variant?: LicenceRecordVariant;
  size?: LicenceRecordSize;
  status?: LicenceRecordStatus;
  tokens?: Partial<LicenceRecordTokens>;
  className?: string;
}
