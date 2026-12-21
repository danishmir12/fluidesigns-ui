/** "bar": full-width header for the review screen. "floating": dark pill that floats over the work. "minimal": progress and submit only. */
export type ReviewQueueBarVariant = "bar" | "floating" | "minimal";
export type ReviewQueueBarSize = "sm" | "md" | "lg";
export type ReviewQueueBarStatus = "ready" | "submitting" | "submitted" | "error";

export interface ReviewQueueCounts {
  accepted: number;
  fixed: number;
  rejected: number;
  /** Segments on the item. */
  total: number;
}

export interface ReviewQueueBarTokens {
  radius: number;
  height: number;
  fontSize: number;
  background: string;
  floatingBackground: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  acceptColor: string;
  fixColor: string;
  rejectColor: string;
}

export interface ReviewQueueBarProps {
  /** Item name, e.g. the file name. */
  title: string;
  /** Second line, e.g. dataset and capture details. */
  meta?: string;
  /** 1-based position in the queue. */
  index: number;
  total: number;
  counts: ReviewQueueCounts;
  reviewer?: { name: string; avatarUrl?: string };
  /** Seconds spent on this item. */
  elapsed?: number;
  autoAdvance?: boolean;
  onAutoAdvanceChange?: (on: boolean) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Send the item to the back of the queue. Shortcut E. */
  onRequeue?: () => void;
  /** Enabled once every segment is decided. Shortcut ⌘/Ctrl + Enter. */
  onSubmit?: () => void;
  /** Listen for E and ⌘/Ctrl + Enter on the whole page. */
  hotkeys?: boolean;
  errorMessage?: string;
  variant?: ReviewQueueBarVariant;
  size?: ReviewQueueBarSize;
  status?: ReviewQueueBarStatus;
  tokens?: Partial<ReviewQueueBarTokens>;
  className?: string;
}
