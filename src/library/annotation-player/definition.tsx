"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { CLIP, LABELS, SPANS, majority, samplePeaks } from "@/lib/annotation-samples";
import {
  ANNOTATION_PLAYER_BASE_TOKENS,
  ANNOTATION_PLAYER_SIZES,
  ANNOTATION_PLAYER_VARIANTS,
  AnnotationPlayer,
  annotationPlayerTokensToStyle,
  resolveAnnotationPlayerTokens,
} from "./annotation-player";
import type { AnnotationPlayerModality, AnnotationPlayerStatus, AnnotationPlayerVariant, PlayerBox, PlayerMarker } from "./types";

const color = (id: string | null) => LABELS.find((l) => l.id === id)?.color ?? "#71768a";
const CONF = [0.94, 0.71, 0.97, 0.66];

export const PLAYER_BOXES: PlayerBox[] = SPANS.filter((s) => s.box).map((s, i) => {
  const label = majority(s.votes).label ?? Object.values(s.votes).find(Boolean) ?? "idle";
  return { id: s.id, label: LABELS.find((l) => l.id === label)?.name ?? label, color: color(label), ...s.box!, confidence: CONF[i % CONF.length], from: s.start, to: s.end };
});
export const PLAYER_MARKERS: PlayerMarker[] = SPANS.map((s) => ({ start: s.start, end: s.end, color: color(majority(s.votes).label) }));
const PEAKS = samplePeaks(120);

export const annotationPlayerDefinition = kitDefinition({
  slug: "annotation-player",
  name: "Annotation player",
  description:
    "The clip under review, with labelled boxes and model confidence on the frame, a scrubber tinted by the consensus segments, frame stepping and playback speed. Takes a waveform for audio, or your own player.",
  file: "annotation-player",
  component: "AnnotationPlayer",
  selector: ".fdap",
  resolve: resolveAnnotationPlayerTokens,
  toStyle: annotationPlayerTokensToStyle,
  baseTokens: ANNOTATION_PLAYER_BASE_TOKENS,
  sizes: ANNOTATION_PLAYER_SIZES,
  variants: ANNOTATION_PLAYER_VARIANTS,
  defaultVariant: "default",
  readyLabel: "Ready",
  states: [
    { value: "loading", label: "Loading", description: "Shimmer and spinner while media loads" },
    { value: "error", label: "Couldn't load", description: "Message with Try again" },
  ],
  options: { modality: "video", showBoxes: true, showMarkers: true, showTitle: true },
  contentControls: [
    {
      type: "segmented",
      key: "modality",
      label: "Media",
      options: [
        { value: "video", label: "Video" },
        { value: "audio", label: "Audio" },
      ],
    },
    { type: "toggle", key: "showBoxes", label: "Boxes with confidence", when: (c) => c.modality === "video" },
    { type: "toggle", key: "showMarkers", label: "Segments on the scrubber" },
    { type: "toggle", key: "showTitle", label: "File name" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "controlSize", label: "Controls", min: 24, max: 44, unit: "px", when: (c) => c.variant !== "minimal" },
        { type: "slider", key: "fontSize", label: "Font size", min: 10, max: 15, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Progress", swatches: SWATCH.accent },
        { type: "color", key: "mediaBackground", label: "Media background", swatches: ["#0d0f18", "#000000", "#1b1f33"] },
        { type: "color", key: "barBackground", label: "Transport bar", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, setConfig, info }) {
    const [time, setTime] = useState(5.0);
    const [playing, setPlaying] = useState(false);
    const audio = c.modality === "audio";
    return (
      <>
        <div style={{ maxWidth: c.variant === "minimal" ? 360 : 720 }}>
          <AnnotationPlayer
            duration={CLIP.duration}
            poster={CLIP.poster}
            modality={c.modality as AnnotationPlayerModality}
            peaks={audio ? PEAKS : undefined}
            title={c.showTitle ? (audio ? "kitchen_pour_0142.wav" : CLIP.title) : undefined}
            boxes={c.showBoxes && !audio ? PLAYER_BOXES : undefined}
            selectedBoxId="s3"
            markers={c.showMarkers ? PLAYER_MARKERS : undefined}
            currentTime={time}
            onTimeChange={setTime}
            playing={playing}
            onPlayingChange={setPlaying}
            onRetry={() => setConfig({ state: "" })}
            variant={c.variant as AnnotationPlayerVariant}
            size={c.size}
            status={status as AnnotationPlayerStatus}
            tokens={tokens}
          />
        </div>
        {info(<p>Space or K plays, ← and → step one frame (Shift for a second), drag the scrubber to seek. Boxes follow the clip.</p>)}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const audio = c.modality === "audio";
    const boxes = c.showBoxes && !audio;
    return {
      imports: `import { useState } from "react";`,
      types: [...(boxes ? ["PlayerBox"] : []), ...(c.showMarkers ? ["PlayerMarker"] : [])],
      data: [
        boxes ? `const boxes: PlayerBox[] = ${ts(PLAYER_BOXES)};` : "",
        c.showMarkers ? `const markers: PlayerMarker[] = ${ts(PLAYER_MARKERS)};` : "",
        audio ? `const peaks = [${PEAKS.join(", ")}];` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      hooks: `const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);`,
      props: {
        duration: CLIP.duration,
        poster: audio ? undefined : CLIP.poster,
        modality: audio ? "audio" : undefined,
        peaks: audio ? raw("peaks") : undefined,
        title: c.showTitle ? (audio ? "kitchen_pour_0142.wav" : CLIP.title) : undefined,
        boxes: boxes ? raw("boxes") : undefined,
        markers: c.showMarkers ? raw("markers") : undefined,
        currentTime: raw("time"),
        onTimeChange: raw("setTime"),
        playing: raw("playing"),
        onPlayingChange: raw("setPlaying"),
        onRetry: status === "error" ? raw(`() => console.log("retry")`) : undefined,
      },
    };
  },
  reactNote: "Interactive client component with its own clock. To drive a real <video>, pass it through `media` and sync `currentTime` / `playing` both ways.",
  installNotes: ["The sample poster is an Unsplash photo; pass your own frame or player."],
  props: [
    { name: "duration / fps", type: "number", default: "fps 30", description: "Clip length in seconds and frame rate for stepping and the frame counter." },
    { name: "poster / media", type: "string / ReactNode", description: "Frame image, or your own player or 3D viewer in place of it." },
    { name: "modality / peaks", type: '"video" | "audio" / number[]', default: '"video"', description: "Audio draws a waveform from peaks (0–1)." },
    { name: "boxes / selectedBoxId", type: "PlayerBox[] / string", description: "Labelled regions (0–1 coordinates) with confidence, shown between from and to." },
    { name: "markers", type: "PlayerMarker[]", description: "Coloured spans on the scrubber, e.g. consensus segments." },
    { name: "currentTime / onTimeChange", type: "number / (s) => void", description: "Controlled time; leave unset and the player keeps its own." },
    { name: "playing / onPlayingChange", type: "boolean / (p) => void", description: "Controlled play state." },
    { name: "speeds", type: "number[]", default: "[0.5, 1, 2]", description: "Playback speeds offered." },
    { name: "variant", type: '"default" | "overlay" | "minimal"', default: '"default"', description: "Bar under the frame, controls over it, or frame only." },
    { name: "status / onRetry", type: '"ready" | "loading" | "error"', default: '"ready"', description: "A still loading placeholder, or an error with Try again." },
    { name: "tokens", type: "Partial<AnnotationPlayerTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Share one clock with the Label timeline, so both playheads move together.", "Show model confidence on boxes when pre-labels were used.", "Use minimal for queue thumbnails and overlay when space is tight."],
    avoid: ["Autoplay with sound.", "More than four boxes at once; highlight the selected one instead."],
    accessibility: ["The scrubber is a slider with the time as its value text.", "Space plays, arrows step frames, Home and End jump.", "Box labels are text, not colour alone."],
  },
  features: [{ title: "Like a real review tool", items: ["Frame stepping and frame counter", "Boxes with model confidence", "Scrubber tinted by segments", "Waveform for audio"] }],
  demo: {
    steps: [
      { action: "click", target: ".fdap-play", label: "Play", hold: 2600 },
      { action: "click", target: ".fdap-play", label: "Pause", hold: 900 },
      { action: "click", target: ".fdap-steps .fdap-icon:last-child", label: "Next frame", hold: 600 },
      { action: "click", target: ".fdap-speeds button:first-child", label: "Half speed", hold: 900 },
      { action: "config", patch: { variant: "overlay" }, label: "Controls over the frame", hold: 1500 },
      { action: "config", patch: { modality: "audio", variant: "default" }, label: "Audio", hold: 1500 },
    ],
  },
});
