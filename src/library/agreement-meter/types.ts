/** "full": the meter, with the picked item under it. "compact": the meter alone. "badge": one inline pill. */
export type AgreementMeterVariant = "full" | "compact" | "badge";
export type AgreementMeterSize = "sm" | "md" | "lg";
export type AgreementMeterStatus = "ready" | "loading";

export interface AgreementLabel {
  id: string;
  name: string;
  color: string;
}

export interface AgreementPerson {
  id: string;
  name: string;
  avatarUrl?: string;
}

/** One thing several people labelled: a clip, a photo, a message. */
export interface AgreementItem {
  id: string;
  name: string;
  /** What each person said, by person id: the id of a label. Items with fewer than two answers are left out. */
  votes: Record<string, string>;
  /** How long it is, for video or sound. When any item has it, the meter also adds up the seconds. */
  seconds?: number;
  /** A picture of it. */
  image?: string;
}

export interface AgreementMeterTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Height of the bar. */
  barHeight: number;
  cellRadius: number;
  /** Width of the picture of the picked item. */
  pictureWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** Items everyone agrees on. */
  agreeColor: string;
  /** Items people differ on. */
  differColor: string;
}

export interface AgreementMeterProps {
  /** Everything that was labelled. The score and the bar are all worked out from the votes. */
  items: AgreementItem[];
  people: AgreementPerson[];
  labels: AgreementLabel[];
  /** What one item is called, and many. Default ["item", "items"]. */
  noun?: [one: string, many: string];
  /** Share of items everyone should agree on, 0–1. A line on the bar, and written beside the score. */
  target?: number;
  /** Adds Fleiss' kappa: agreement beyond what chance alone would give. */
  showKappa?: boolean;
  /** The picked item. Leave out to let the meter keep it; it starts on the first one people differ on. */
  selectedId?: string;
  defaultSelectedId?: string;
  onSelect?: (id: string) => void;
  /** Adds a Settle button to an item people differ on. */
  onSettle?: (item: AgreementItem) => void;
  /** Adds a link to the picked item. */
  onOpen?: (item: AgreementItem) => void;
  variant?: AgreementMeterVariant;
  size?: AgreementMeterSize;
  status?: AgreementMeterStatus;
  tokens?: Partial<AgreementMeterTokens>;
  className?: string;
}
