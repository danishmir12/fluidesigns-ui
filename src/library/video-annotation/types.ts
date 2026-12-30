/** "editor": frame, filmstrip and a row per object. "strip": frame and filmstrip. "frame": the frame alone, with play over it. */
export type VideoAnnotationVariant = "editor" | "strip" | "frame";
export type VideoAnnotationSize = "sm" | "md" | "lg";
export type VideoAnnotationStatus = "ready" | "loading" | "error";

export interface VideoLabel {
  id: string;
  name: string;
  /** Drawn over the footage, so pick something light. Names on it are dark, or white if the colour is. */
  color: string;
}

/** Position on the frame, as 0–1 of its width and height. */
export interface VideoBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A box somebody placed at a moment. Between two keyframes the box moves in a straight line. */
export interface VideoKeyframe extends VideoBox {
  /** Seconds. */
  t: number;
}

/** One thing in the footage, followed for as long as it is on screen. */
export interface VideoObject {
  id: string;
  /** Label id. */
  label: string;
  /** Shown instead of "Worker 1", "Worker 2" and so on. */
  name?: string;
  /** Seconds between which the object is on screen. */
  from: number;
  to: number;
  /** In time order, at least one. */
  keyframes: VideoKeyframe[];
}

export interface VideoAnnotationTokens {
  radius: number;
  /** From the frame to what is in it. */
  padding: number;
  fontSize: number;
  stripHeight: number;
  laneHeight: number;
  nameWidth: number;
  /** Thickness of the boxes. */
  lineWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** Playhead. */
  accent: string;
}

export interface VideoAnnotationProps {
  /** Video URL, or several formats of the same video in order of preference. Without it, the poster stays up and the clock still runs. */
  src?: string | string[];
  poster?: string;
  /** Length in seconds. */
  duration: number;
  fps?: number;
  /** Width divided by height. */
  aspectRatio?: number;
  /** Frames of the video side by side in one image, evenly spaced over its length. */
  filmstrip?: { src: string; frames: number };
  labels: VideoLabel[];
  /** Called when a label is added, renamed, recoloured or deleted. Pass the result back as `labels`; leave this out and the component keeps them. */
  onLabelsChange?: (labels: VideoLabel[]) => void;
  /** Only the labels given: nobody can add or change one here. */
  fixedLabels?: boolean;
  /** Controlled objects. Leave undefined and pass `defaultObjects` to let the component keep them. */
  objects?: VideoObject[];
  defaultObjects?: VideoObject[];
  /** Called once per finished edit, and on undo. */
  onObjectsChange?: (objects: VideoObject[]) => void;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Controlled time in seconds. While the video plays it leads, and reports here. */
  currentTime?: number;
  defaultTime?: number;
  onTimeChange?: (seconds: number) => void;
  speeds?: number[];
  /** Look, play and select, but don't change anything. */
  readOnly?: boolean;
  /** Draws the way the selected object moves across the frame. */
  showPath?: boolean;
  onRetry?: () => void;
  variant?: VideoAnnotationVariant;
  size?: VideoAnnotationSize;
  status?: VideoAnnotationStatus;
  tokens?: Partial<VideoAnnotationTokens>;
  className?: string;
}
