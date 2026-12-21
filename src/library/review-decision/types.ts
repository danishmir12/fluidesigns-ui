/** "buttons": three outlined buttons. "segmented": one joined control, like a rating bar. "compact": icon buttons for tight rows. */
export type ReviewDecisionVariant = "buttons" | "segmented" | "compact";
export type ReviewDecisionSize = "sm" | "md" | "lg";
/** "saving" while the decision is sent; "disabled" until something is selected. */
export type ReviewDecisionStatus = "ready" | "saving" | "disabled";

export type ReviewVerdict = "accepted" | "fixed" | "rejected";

export interface ReviewDecisionValue {
  type: ReviewVerdict;
  /** Accepted or fixed label. */
  label?: string;
  /** Why it was rejected. */
  reason?: string;
  /** Note for the annotators. */
  note?: string;
}

export interface DecisionLabel {
  id: string;
  name: string;
  color: string;
  /** Key that picks it while fixing, e.g. "1". */
  key?: string;
}

export interface ReviewDecisionTokens {
  radius: number;
  height: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  acceptColor: string;
  fixColor: string;
  rejectColor: string;
}

export interface ReviewDecisionProps {
  labels: DecisionLabel[];
  /** The label being reviewed (usually the consensus). Null when people split. */
  currentLabel: string | null;
  /** Controlled decision. Leave undefined to let the component keep its own. */
  value?: ReviewDecisionValue | null;
  onDecide?: (decision: ReviewDecisionValue) => void;
  onUndo?: () => void;
  rejectReasons?: string[];
  /** Show a note field for the annotators. */
  showNote?: boolean;
  /** Show key hints (A, F, R, 1–9, U). */
  showShortcuts?: boolean;
  /** Listen for A, F, R and U on the whole page (ignored while typing). */
  hotkeys?: boolean;
  variant?: ReviewDecisionVariant;
  size?: ReviewDecisionSize;
  status?: ReviewDecisionStatus;
  tokens?: Partial<ReviewDecisionTokens>;
  className?: string;
}
