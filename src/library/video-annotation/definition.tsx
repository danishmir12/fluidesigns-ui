"use client";

import { useState } from "react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { FOOTAGE, VIDEO_LABELS, VIDEO_OBJECTS } from "@/lib/video-samples";
import {
  VIDEO_ANNOTATION_BASE_TOKENS,
  VIDEO_ANNOTATION_SIZES,
  VIDEO_ANNOTATION_VARIANTS,
  VideoAnnotation,
  resolveVideoAnnotationTokens,
  videoAnnotationTokensToStyle,
} from "./video-annotation";
import type { VideoAnnotationStatus, VideoAnnotationVariant } from "./types";

/** The frame the preview opens on: both people in full, side by side. */
const OPENS_AT = 5;
/** Exported examples point at the hosted sample, so they run anywhere. */
const HOST = "https://fluidesigns-ui.vercel.app";

export const videoAnnotationDefinition = kitDefinition({
  slug: "video-annotation",
  name: "Video annotation",
  description: "Draw boxes on real footage and follow things through it. Place a box on a few frames and it moves between them by itself.",
  file: "video-annotation",
  component: "VideoAnnotation",
  selector: ".fdva",
  resolve: resolveVideoAnnotationTokens,
  toStyle: videoAnnotationTokensToStyle,
  baseTokens: VIDEO_ANNOTATION_BASE_TOKENS,
  sizes: VIDEO_ANNOTATION_SIZES,
  variants: VIDEO_ANNOTATION_VARIANTS,
  defaultVariant: "editor",
  readyLabel: "Ready",
  states: [
    { value: "empty", label: "Nothing labelled", description: "New footage, before the first box" },
    { value: "loading", label: "Loading", description: "Footage on its way" },
    { value: "error", label: "Didn't load", description: "Message with Try again" },
  ],
  stateToProp: (s) => (s === "empty" ? "ready" : s),
  options: { fixedLabels: false, readOnly: false, showPath: true, showFilmstrip: true },
  contentControls: [
    { type: "toggle", key: "readOnly", label: "View only" },
    { type: "toggle", key: "fixedLabels", label: "Only these labels", when: (c) => !c.readOnly },
    { type: "toggle", key: "showPath", label: "Path of the selected object" },
    { type: "toggle", key: "showFilmstrip", label: "Frames in the strip", when: (c) => c.variant !== "frame" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px", when: (c) => c.variant !== "frame" },
        { type: "slider", key: "lineWidth", label: "Box line", min: 1, max: 4, step: 0.5, unit: "px" },
        { type: "slider", key: "stripHeight", label: "Filmstrip height", min: 20, max: 72, unit: "px", when: (c) => c.variant !== "frame" },
        { type: "slider", key: "laneHeight", label: "Row height", min: 24, max: 56, unit: "px", when: (c) => c.variant === "editor" },
        { type: "slider", key: "nameWidth", label: "Name column", min: 72, max: 200, unit: "px", when: (c) => c.variant === "editor" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "primaryColor", label: "Primary", swatches: SWATCH.accent },
        { type: "color", key: "primaryTextColor", label: "On primary", swatches: ["#ffffff", "#17181c"] },
        { type: "color", key: "accent", label: "Playhead", swatches: ["#ee4023", "#2a4bd7", "#17181c"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, tokens, status, setConfig, info }) {
    const empty = status === "empty";
    // Counts loads, so Try again starts the footage afresh.
    const [tries, setTries] = useState(0);
    return (
      <>
        <VideoAnnotation
          key={`${empty}-${tries}`}
          src={FOOTAGE.src}
          poster={FOOTAGE.poster}
          filmstrip={c.showFilmstrip ? FOOTAGE.filmstrip : undefined}
          duration={FOOTAGE.duration}
          fps={FOOTAGE.fps}
          labels={VIDEO_LABELS}
          defaultObjects={empty ? [] : VIDEO_OBJECTS}
          defaultSelectedId={empty ? null : "w1"}
          defaultTime={OPENS_AT}
          fixedLabels={c.fixedLabels}
          readOnly={c.readOnly}
          showPath={c.showPath}
          onRetry={() => {
            setConfig({ state: "" });
            setTries(tries + 1);
          }}
          variant={c.variant as VideoAnnotationVariant}
          size={c.size}
          status={(empty ? "ready" : status) as VideoAnnotationStatus}
          tokens={tokens}
        />
        {info(
          <p>
            {c.readOnly ? "View only: play, scrub and select." : "The second worker’s hard hat has no box yet. Drag on the frame to draw one, move along the strip, then drag the box back onto the hat."}{" "}
            Footage: Intel IoT DevKit sample videos,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/">
              CC BY 4.0
            </a>
            , trimmed.
          </p>,
        )}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const empty = status === "empty";
    return {
      imports: `import { useState } from "react";`,
      types: ["VideoLabel", "VideoObject"],
      data: `const firstLabels: VideoLabel[] = ${ts(VIDEO_LABELS)};

const firstObjects: VideoObject[] = ${ts(empty ? [] : VIDEO_OBJECTS)};`,
      hooks: `// Called once per finished edit, so this is the place to save.
const [objects, setObjects] = useState(firstObjects);
// Changes when somebody adds a label or gives one another name or colour.
const [labels, setLabels] = useState(firstLabels);`,
      props: {
        src: raw(ts(FOOTAGE.src.map((s) => HOST + s))),
        poster: HOST + FOOTAGE.poster,
        filmstrip: c.showFilmstrip ? raw(ts({ ...FOOTAGE.filmstrip, src: HOST + FOOTAGE.filmstrip.src })) : undefined,
        duration: FOOTAGE.duration,
        fps: FOOTAGE.fps,
        labels: raw("labels"),
        onLabelsChange: raw("setLabels"),
        fixedLabels: c.fixedLabels || undefined,
        objects: raw("objects"),
        onObjectsChange: raw("setObjects"),
        defaultTime: OPENS_AT,
        readOnly: c.readOnly || undefined,
        showPath: c.showPath ? undefined : false,
        onRetry: status === "error" ? raw("() => window.location.reload()") : undefined,
      },
    };
  },
  reactNote: "Interactive client component around a real <video>. Works in React 18/19 projects whose bundler supports CSS imports.",
  installNotes: [
    "The sample footage is hosted with this library: Intel IoT DevKit sample videos, CC BY 4.0, trimmed. Swap in your own.",
    "For exact frames while scrubbing, encode video with a keyframe every half second or so (ffmpeg -g 15 at 30 fps).",
    "Make a filmstrip with ffmpeg: -vf \"fps=24/DURATION,scale=160:-1,tile=24x1\" -frames:v 1.",
  ],
  props: [
    { name: "src / poster", type: "string | string[] / string", description: "The video, in one format or several, and the picture shown until it loads." },
    { name: "duration / fps / aspectRatio", type: "number", default: "– / 30 / 16÷9", description: "Length in seconds, frame rate and shape. Boxes snap to frames." },
    { name: "filmstrip", type: "{ src: string; frames: number }", description: "Evenly spaced frames side by side in one image. It fills the scrubber." },
    { name: "labels", type: "VideoLabel[]", description: "What a box can be: id, name and a light colour that shows over footage." },
    { name: "onLabelsChange", type: "(labels: VideoLabel[]) => void", description: "Called when somebody adds a label or changes one. Leave it out and the component keeps them." },
    { name: "fixedLabels", type: "boolean", default: "false", description: "Only the labels given: no New label, no editing." },
    { name: "objects / defaultObjects", type: "VideoObject[]", description: "Each thing on screen: its label, when it comes and goes, and its keyframes. Positions are 0–1 of the frame." },
    { name: "onObjectsChange", type: "(objects: VideoObject[]) => void", description: "Called once per finished edit, never during a drag. Undo calls it too." },
    { name: "selectedId / defaultSelectedId / onSelectedChange", type: "string | null", description: "The selected object." },
    { name: "currentTime / defaultTime / onTimeChange", type: "number", default: "defaultTime 0", description: "Time in seconds. Share it with a timeline to keep both on one clock. While the video plays, the video leads." },
    { name: "speeds", type: "number[]", default: "[0.25, 0.5, 1, 2]", description: "Steps of the speed button." },
    { name: "readOnly", type: "boolean", default: "false", description: "Play, scrub and select only." },
    { name: "showPath", type: "boolean", default: "true", description: "Draws where the selected object goes: solid behind it, dotted ahead." },
    { name: "onRetry", type: "() => void", description: "Adds Try again when the footage doesn't load." },
    { name: "variant", type: '"editor" | "strip" | "frame"', default: '"editor"', description: "Everything, frame and filmstrip, or the frame alone." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, filmstrip and row height." },
    { name: "status", type: '"ready" | "loading" | "error"', default: '"ready"', description: "A video that fails to load shows the error by itself." },
    { name: "tokens", type: "Partial<VideoAnnotationTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Labelling footage to train or check a vision model.",
      "Correcting boxes a model drew: drag the wrong ones, leave the rest.",
      "Showing a client what was labelled, with View only on.",
    ],
    avoid: [
      "Naming what happens over time, like Reach or Pour. Use the Video label timeline.",
      "More than about a dozen objects in one clip. Split the clip, or the rows get long.",
      "Outlines that need to follow a shape exactly. This draws boxes only.",
    ],
    accessibility: [
      "Boxes are buttons with a name and time range. Arrow keys move the focused box, Shift moves it further.",
      "The Add box button adds a box without a mouse.",
      "The filmstrip is a slider: arrow keys step one frame, Shift one second.",
      "Comma and full stop step a frame from anywhere. Ctrl or ⌘ + Z undoes, Delete removes the selected box.",
      "Every object is named in its row, so colour is never the only cue.",
    ],
  },
  demo: {
    steps: [
      { action: "click", target: nth(".fdva-name", 1), label: "Pick the other worker from the rows", hold: 1300 },
      { action: "click", target: ".fdva-play", label: "Play: the boxes follow", hold: 2600 },
      { action: "click", target: ".fdva-play", label: "Stop on a frame", hold: 900 },
      { action: "click", target: ".fdva-new", label: "Add a box", hold: 1100 },
      { action: "click", target: byText(".fdva-menu [role=menuitemradio]", "Hard hat"), label: "Say what it is", hold: 1300 },
      { action: "click", target: ".fdva-btn[aria-label='Undo']", label: "Undo the label", hold: 900 },
      { action: "click", target: ".fdva-btn[aria-label='Undo']", label: "Undo the box", hold: 1200 },
    ],
  },
});
