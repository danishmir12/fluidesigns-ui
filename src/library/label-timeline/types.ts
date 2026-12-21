/** "tracks": a header column with each person's avatar and name. "compact": avatars only, thinner lanes. */
export type LabelTimelineVariant = "tracks" | "compact";
export type LabelTimelineSize = "sm" | "md" | "lg";
export type LabelTimelineStatus = "ready" | "loading" | "empty";

export interface TimelineLabel {
  id: string;
  name: string;
  color: string;
}

export interface TimelineTrack {
  id: string;
  name: string;
  /** Second line in the header, e.g. "Senior · 92% agree". */
  subtitle?: string;
  avatarUrl?: string;
  /** "consensus" gets the double-check mark, "model" a sparkle, "person" an avatar. */
  kind?: "consensus" | "person" | "model";
}

export interface TimelineSegment {
  id: string;
  trackId: string;
  /** Start and end in seconds. */
  start: number;
  end: number;
  /** Label id, or null when the span was skipped (or, on consensus, people split). */
  label: string | null;
  /** Marks a disagreement: hatched with a warning dot. */
  flagged?: boolean;
  /** Review outcome, shown as a small mark. */
  status?: "accepted" | "fixed" | "rejected";
}

export interface LabelTimelineTokens {
  radius: number;
  trackHeight: number;
  segmentRadius: number;
  /** Width of the header column (tracks variant). */
  headerWidth: number;
  fontSize: number;
  background: string;
  laneColor: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  flagColor: string;
}

export interface LabelTimelineProps {
  duration: number;
  labels: TimelineLabel[];
  tracks: TimelineTrack[];
  segments: TimelineSegment[];
  /** Playhead in seconds. */
  currentTime?: number;
  /** Called when the ruler or an empty part of a lane is clicked. */
  onSeek?: (seconds: number) => void;
  selectedId?: string;
  onSelect?: (segment: TimelineSegment) => void;
  variant?: LabelTimelineVariant;
  size?: LabelTimelineSize;
  status?: LabelTimelineStatus;
  showRuler?: boolean;
  /** Label chips with their total time under the tracks. */
  showLegend?: boolean;
  showPlayhead?: boolean;
  tokens?: Partial<LabelTimelineTokens>;
  className?: string;
}
