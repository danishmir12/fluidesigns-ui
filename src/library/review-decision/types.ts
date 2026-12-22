/** "buttons": Accept on its own row, Fix and Reject under it. "segmented": one joined control, like a rating bar. "compact": icon buttons for tight rows. */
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
  /** Who decides, shown on the outcome ("Priya Nair · just now"). Without it the outcome says "You". */
  reviewer?: { name: string; avatarUrl?: string };
  variant?: ReviewDecisionVariant;
  size?: ReviewDecisionSize;
  status?: ReviewDecisionStatus;
  tokens?: Partial<ReviewDecisionTokens>;
  className?: string;
}
