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
  /** Extra detail, e.g. "Senior · 92% agree", shown in the name's tooltip so rows stay one line. */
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
  /** Marks a disagreement: a dot on the segment. */
  flagged?: boolean;
  /** Review outcome, shown as a small mark. */
  status?: "accepted" | "fixed" | "rejected";
  /** Extra detail, e.g. the transcript of a call segment, shown when you hover the span. */
  note?: string;
}

export interface LabelTimelineTokens {
  radius: number;
  trackHeight: number;
  segmentRadius: number;
  /** Width of the header column (tracks variant). */
  headerWidth: number;
  /** Height of the waveform lane, when `waveform` is set. */
  waveHeight: number;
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
  /** Called when the ruler or an empty part of a lane is clicked, and while the ruler is dragged. */
  onSeek?: (seconds: number) => void;
  /** Whether the recording is playing. While it plays, the lanes scroll to keep the playhead in view. */
  playing?: boolean;
  /** Shows a play / pause button by the clock. Your player does the playing and feeds `currentTime`. */
  onPlayingChange?: (playing: boolean) => void;
  selectedId?: string;
  onSelect?: (segment: TimelineSegment) => void;
  /**
   * Audio peaks, 0–1, spread evenly over the duration. Draws a waveform lane
   * under the ruler, tinted by the consensus label. Use it for calls and other
   * recordings; leave it out for silent video.
   */
  waveform?: number[];
  /** Name of the waveform lane. Default "Audio". */
  waveformLabel?: string;
  /** Zoom factor, 1 = the whole duration fits. Leave unset to let the timeline keep it. */
  zoom?: number;
  /** Starting zoom when `zoom` is not controlled. Default 1. */
  defaultZoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** Smallest ruler step you can zoom to, in seconds. Default 0.001 (1 ms). */
  minStep?: number;
  variant?: LabelTimelineVariant;
  size?: LabelTimelineSize;
  status?: LabelTimelineStatus;
  /** Toolbar with play (when `onPlayingChange` is set), the clock, the hovered or selected label and its time, and zoom. */
  showToolbar?: boolean;
  showRuler?: boolean;
  /** Label chips with their total time under the tracks. Click one to pick out that label. */
  showLegend?: boolean;
  showPlayhead?: boolean;
  tokens?: Partial<LabelTimelineTokens>;
  className?: string;
}
