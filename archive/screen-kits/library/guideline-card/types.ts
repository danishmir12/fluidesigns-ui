/** "card": bordered card with examples. "inline": flat, for a side panel. "callout": tinted note with the label colour. */
export type GuidelineCardVariant = "card" | "inline" | "callout";
export type GuidelineCardSize = "sm" | "md" | "lg";
/** "changed": the rule was edited after the item was labelled. */
export type GuidelineCardStatus = "ready" | "loading" | "changed";

export interface GuidelineExample {
  kind: "do" | "dont";
  text: string;
}

export interface GuidelineCardTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  doColor: string;
  dontColor: string;
  warnColor: string;
}

export interface GuidelineCardProps {
  /** The label the rule is for. */
  label: { name: string; color: string };
  /** Section number, e.g. "§2.2". */
  rule?: string;
  /** Guideline version and date, e.g. "v4.1 · 3 Dec". */
  version?: string;
  /** The rule itself. */
  body: string;
  examples?: GuidelineExample[];
  /** Link to the full guidelines. */
  href?: string;
  /** Text shown when status is "changed". */
  changeNote?: string;
  /** Collapse the examples behind a toggle. */
  collapsible?: boolean;
  variant?: GuidelineCardVariant;
  size?: GuidelineCardSize;
  status?: GuidelineCardStatus;
  tokens?: Partial<GuidelineCardTokens>;
  className?: string;
}
