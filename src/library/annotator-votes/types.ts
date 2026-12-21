/** "list": one row per person. "grouped": a bar per label, like poll results. "stack": avatars stacked on each label chip. */
export type AnnotatorVotesVariant = "list" | "grouped" | "stack";
export type AnnotatorVotesSize = "sm" | "md" | "lg";
export type AnnotatorVotesStatus = "ready" | "loading";

export interface VoteLabel {
  id: string;
  name: string;
  color: string;
}

export interface Vote {
  id: string;
  name: string;
  avatarUrl?: string;
  /** e.g. "Senior annotator". */
  role?: string;
  /** Label id, or null if they skipped. */
  label: string | null;
  /** Their confidence, 0–1. */
  confidence?: number;
  /** Seconds they spent on the span. */
  seconds?: number;
  /** "model" draws a sparkle instead of a photo. */
  kind?: "person" | "model";
}

export interface AnnotatorVotesTokens {
  radius: number;
  padding: number;
  fontSize: number;
  avatarSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  flagColor: string;
}

export interface AnnotatorVotesProps {
  votes: Vote[];
  labels: VoteLabel[];
  /** The consensus label; votes that differ are flagged. */
  consensus?: string | null;
  /** Heading, e.g. "Votes on 00:04.4 – 00:06.2". */
  title?: string;
  showConfidence?: boolean;
  showTime?: boolean;
  variant?: AnnotatorVotesVariant;
  size?: AnnotatorVotesSize;
  status?: AnnotatorVotesStatus;
  tokens?: Partial<AnnotatorVotesTokens>;
  className?: string;
}
