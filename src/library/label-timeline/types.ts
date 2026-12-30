/** "full": the picture or the words above the timeline, with the moment's label beside it. "strip": the timeline alone, to sit under your own player. */
export type LabelTimelineVariant = "full" | "strip";
export type LabelTimelineSize = "sm" | "md" | "lg";
export type LabelTimelineStatus = "ready" | "loading";

export interface TimelineLabel {
  id: string;
  name: string;
  /** Fill of its segments. Light colours read best. Names on a dark one turn white. */
  color: string;
}

export interface TimelinePerson {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface TimelineSegment {
  id: string;
  /** Start and end in seconds. Segments don't overlap. */
  start: number;
  end: number;
  /** The label it carries now: what most people said, or what it was settled as. */
  label: string;
  /** What each person said, by person id. When answers differ, the segment stays white until it is settled. */
  votes?: Record<string, string>;
  /** Somebody made the call: `label` is final, whatever the votes say. The votes stay, so it can be undone. */
  settled?: boolean;
}

export interface TimelineVideo {
  src: string | string[];
  poster?: string;
  /** Evenly spaced frames, side by side in one image. */
  filmstrip?: { src: string; frames: number };
  /** Width ÷ height. Default 16 ÷ 9. */
  aspectRatio?: number;
}

export interface TimelineAudio {
  /** The recording. Leave it out and Play runs a silent clock. */
  src?: string | string[];
  /** One channel, or two for a call: the first is drawn above the line, the second below. Peaks are 0–1, spread evenly. */
  channels: { name: string; peaks: number[] }[];
  /** What was said, in order. */
  lines?: { start: number; end: number; speaker: string; text: string }[];
}

export interface LabelTimelineTokens {
  radius: number;
  /** From the frame to what is in it. */
  padding: number;
  fontSize: number;
  /** Width of the picture (video). */
  pictureWidth: number;
  /** Height of the filmstrip or waveform. */
  mediaHeight: number;
  /** Height of the row of labels. */
  rowHeight: number;
  segmentRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** The playhead. */
  accent: string;
}

export interface LabelTimelineProps {
  /** Length in seconds. */
  duration: number;
  labels: TimelineLabel[];
  /** Called when a label is added, renamed, recoloured or deleted. Pass the result back as `labels`; leave this out and the component keeps them. */
  onLabelsChange?: (labels: TimelineLabel[]) => void;
  /** Only the labels given: nobody can add or change one here. */
  fixedLabels?: boolean;
  people?: TimelinePerson[];
  /** The clip being labelled. Shows its picture, and its frames above the labels. */
  video?: TimelineVideo;
  /** The call or recording being labelled. Shows its words, and its waveform above the labels. */
  audio?: TimelineAudio;
  /** Controlled segments. Leave out and use `defaultSegments` to let the component keep them. */
  segments?: TimelineSegment[];
  defaultSegments?: TimelineSegment[];
  /** Called once per finished edit: a label settled or changed, or an edge moved. Undo calls it too. */
  onSegmentsChange?: (segments: TimelineSegment[]) => void;
  /** Playhead in seconds. The segment under it is the current one. */
  currentTime?: number;
  defaultTime?: number;
  onTimeChange?: (seconds: number) => void;
  /** Edges snap to this, in seconds. Default 1/30, one frame. */
  snap?: number;
  /** Play, scrub and zoom only. */
  readOnly?: boolean;
  /** Starts with the picture at full width. A button on the picture switches it. */
  defaultExpanded?: boolean;
  variant?: LabelTimelineVariant;
  size?: LabelTimelineSize;
  status?: LabelTimelineStatus;
  tokens?: Partial<LabelTimelineTokens>;
  className?: string;
}
