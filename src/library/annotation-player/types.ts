import type { ReactNode } from "react";

/** "default": frame with a transport bar under it. "overlay": controls float over the frame. "minimal": frame and timecode only. */
export type AnnotationPlayerVariant = "default" | "overlay" | "minimal";
export type AnnotationPlayerSize = "sm" | "md" | "lg";
export type AnnotationPlayerStatus = "ready" | "loading" | "error";
export type AnnotationPlayerModality = "video" | "audio";

/** A labelled region on the frame. Coordinates are 0–1 of the frame. */
export interface PlayerBox {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0–1, shown in the tag. */
  confidence?: number;
  /** Only shown between these times (seconds). */
  from?: number;
  to?: number;
}

/** A coloured span on the scrubber, e.g. the consensus segments. */
export interface PlayerMarker {
  start: number;
  end: number;
  color: string;
}

export interface AnnotationPlayerTokens {
  radius: number;
  fontSize: number;
  controlSize: number;
  mediaBackground: string;
  barBackground: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
}

export interface AnnotationPlayerProps {
  duration: number;
  /** Poster frame (image URL) for video. */
  poster?: string;
  /** Your own player or viewer; replaces the poster and waveform. */
  media?: ReactNode;
  modality?: AnnotationPlayerModality;
  /** Waveform peaks, 0–1, for audio. */
  peaks?: number[];
  /** File name shown over the frame. */
  title?: string;
  /** Frames per second, for frame stepping and the frame counter. */
  fps?: number;
  boxes?: PlayerBox[];
  selectedBoxId?: string;
  markers?: PlayerMarker[];
  /** Controlled time and play state. Leave undefined and the player keeps its own clock. */
  currentTime?: number;
  onTimeChange?: (seconds: number) => void;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  speeds?: number[];
  onRetry?: () => void;
  variant?: AnnotationPlayerVariant;
  size?: AnnotationPlayerSize;
  status?: AnnotationPlayerStatus;
  tokens?: Partial<AnnotationPlayerTokens>;
  className?: string;
}
