/** "ring": a dial with the score inside. "bar": a big number over a bar with a target tick. "badge": one inline pill. */
export type AgreementMeterVariant = "ring" | "bar" | "badge";
export type AgreementMeterSize = "sm" | "md" | "lg";
export type AgreementMeterStatus = "ready" | "loading";

/** One person's agreement with the consensus (or with the other annotators). */
export interface AgreementPerson {
  id: string;
  name: string;
  avatarUrl?: string;
  /** 0–1. */
  value: number;
  /** Shown when the row is opened, e.g. "Differs on Pour and Stir". */
  note?: string;
}

export interface AgreementMeterTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Ring diameter, in px. */
  ringSize: number;
  /** Ring and bar thickness, in px. */
  thickness: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  trackColor: string;
  /** Colour at or above `goodAt`. */
  goodColor: string;
  /** Colour at or above `fairAt`. */
  fairColor: string;
  /** Colour below `fairAt`. */
  lowColor: string;
}

export interface AgreementMeterProps {
  /** Agreement, 0–1. */
  value: number;
  /** Heading, e.g. "Reviewer agreement". */
  label?: string;
  /** Sentence under the number, e.g. "2.6 of 3 people agree on an average span". */
  caption?: string;
  /** A statistic to show beside the score, e.g. { name: "Fleiss' κ", value: "0.61" }. */
  metric?: { name: string; value: string };
  /** Bar for the dataset, 0–1. Drawn as a tick; the score reads "above" or "below target". */
  target?: number;
  /** Change since the last batch, in points (e.g. +4). */
  delta?: number;
  /** One row per person. Rows open on click to show the person's note and how far they are from the target. */
  people?: AgreementPerson[];
  /** The open person row. Leave unset to let the meter keep it. */
  selectedPersonId?: string | null;
  /** Called when a person row is opened (id) or closed (null). */
  onSelectPerson?: (id: string | null) => void;
  /** Thresholds for good and fair, 0–1. Defaults 0.8 and 0.6. */
  goodAt?: number;
  fairAt?: number;
  variant?: AgreementMeterVariant;
  size?: AgreementMeterSize;
  status?: AgreementMeterStatus;
  tokens?: Partial<AgreementMeterTokens>;
  className?: string;
}
