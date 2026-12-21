import type { ReactNode } from "react";

/**
 * "split": media and timeline on the left, the review panel beside them.
 * "stacked": the review panel sits under the timeline (narrow columns, drawers).
 * "timeline": no media preview, only the annotator tracks and the panel. For fast passes over long clips.
 */
export type AnnotationReviewVariant = "split" | "stacked" | "timeline";

export type AnnotationReviewSize = "sm" | "md" | "lg";

/** What is being reviewed. Changes the built-in media surface. */
export type AnnotationModality = "video" | "audio" | "scene";

/**
 * "ready": normal review.
 * "loading": skeletons while the item loads.
 * "empty": the queue is clear.
 * "submitted": decisions are locked and shown read-only.
 * "error": a decision failed to save; shows `errorMessage` and a retry.
 */
export type AnnotationReviewStatus = "ready" | "loading" | "empty" | "submitted" | "error";

export type ReviewDecisionType = "accepted" | "fixed" | "rejected";

export interface AnnotationLabel {
  id: string;
  name: string;
  /** Segment colour on the timeline. */
  color: string;
  /** One or two sentences from the labelling guidelines, shown beside the work when this label is in play. */
  guideline?: string;
  /** Short "label it when…" / "don't label it when…" examples. */
  examples?: { do?: string; dont?: string };
}

export interface Annotator {
  id: string;
  name: string;
  /** Shown in the avatar when there is no photo. Defaults to the first letters of the name. */
  initials?: string;
  avatarUrl?: string;
}

/** A region of the frame, as fractions of its width and height (0–1). */
export interface AnnotationBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnnotationSegment {
  id: string;
  /** Start and end, in seconds. */
  start: number;
  end: number;
  /** The label each annotator gave this span, keyed by annotator id. `null` means they skipped it. */
  votes: Record<string, string | null>;
  /** Where the labelled thing is in the frame (video and scene). */
  box?: AnnotationBox;
  /** A decision made earlier, e.g. when reopening a review. */
  decision?: ReviewDecision;
}

export interface ReviewDecision {
  type: ReviewDecisionType;
  /** The final label: the consensus when accepted, the reviewer's choice when fixed. */
  label?: string;
  /** Why it was rejected. */
  reason?: string;
}

export interface AnnotationReviewTokens {
  /** Outer corner radius in px. */
  radius: number;
  /** Inner padding in px. */
  padding: number;
  /** Height of one annotator track in px. */
  trackHeight: number;
  /** Corner radius of timeline segments in px. */
  segmentRadius: number;
  /** Width of the review panel in px (split variant). */
  panelWidth: number;
  /** Base font size in px. */
  fontSize: number;
  background: string;
  /** Panel and track background. */
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** Selection, focus ring, playhead and primary button. */
  accent: string;
  /** Text on the accent colour. */
  onAccent: string;
  acceptColor: string;
  fixColor: string;
  rejectColor: string;
  /** Hatching where annotators disagree. */
  disagreeColor: string;
  /** Background of the media surface. */
  mediaBackground: string;
}

export interface AnnotationReviewProps {
  /** Name of the clip or item, e.g. "kitchen_pour_0142.mp4". */
  title: ReactNode;
  /** Small line under the title, e.g. dataset and capture details. */
  meta?: ReactNode;
  modality?: AnnotationModality;
  /** Length of the item in seconds. */
  duration: number;
  labels: AnnotationLabel[];
  annotators: Annotator[];
  segments: AnnotationSegment[];
  /** Your own player or viewer. Replaces the built-in media surface; drive `currentTime` to keep the playhead in sync. */
  media?: ReactNode;
  /** Peaks between 0 and 1 for the audio waveform. */
  waveform?: number[];
  /** Where this item sits in the queue, e.g. { index: 12, total: 48 }. */
  position?: { index: number; total: number };
  /** Playhead position in seconds. Leave unset to let the component keep its own clock. */
  currentTime?: number;
  onTimeChange?: (seconds: number) => void;
  /** Selected segment. Leave unset to let the component keep it. */
  selectedId?: string;
  defaultSelectedId?: string;
  onSelect?: (segmentId: string) => void;
  /** Called on every accept, fix or reject. */
  onDecision?: (segmentId: string, decision: ReviewDecision) => void;
  /** Called with every decision when the reviewer submits. */
  onSubmit?: (decisions: Record<string, ReviewDecision>) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Reasons offered when rejecting. */
  rejectReasons?: string[];
  variant?: AnnotationReviewVariant;
  size?: AnnotationReviewSize;
  status?: AnnotationReviewStatus;
  errorMessage?: ReactNode;
  onRetry?: () => void;
  /** Guideline card for the label in play. Default true. */
  showGuidelines?: boolean;
  /** Agreement score in the header and per segment. Default true. */
  showAgreement?: boolean;
  /** Keyboard shortcut hints on the buttons. Default true. */
  showShortcuts?: boolean;
  tokens?: Partial<AnnotationReviewTokens>;
  className?: string;
}
