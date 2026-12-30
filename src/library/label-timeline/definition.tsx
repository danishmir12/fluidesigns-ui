"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { PEOPLE } from "@/lib/annotation-samples";
import { CALL_AUDIO, CALL_DURATION, CALL_LABELS, CALL_SEGMENTS, CLIP_LABELS, CLIP_SEGMENTS } from "@/lib/timeline-samples";
import { FOOTAGE } from "@/lib/video-samples";
import {
  LABEL_TIMELINE_BASE_TOKENS,
  LABEL_TIMELINE_SIZES,
  LABEL_TIMELINE_VARIANTS,
  LabelTimeline,
  labelTimelineTokensToStyle,
  resolveLabelTimelineTokens,
} from "./label-timeline";
import type { LabelTimelineStatus, LabelTimelineVariant, TimelinePerson, TimelineSegment, TimelineVideo } from "./types";

/** Exported examples point at the hosted sample, so they run anywhere. */
const HOST = "https://fluidesigns-ui.vercel.app";
const people: TimelinePerson[] = PEOPLE.map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));
const video: TimelineVideo = { src: FOOTAGE.src, poster: FOOTAGE.poster, filmstrip: FOOTAGE.filmstrip };

/**
 * One component, two pages: a video clip and a support call. Each has its own
 * recording, words and demo.
 */
const timelineDefinition = (call: boolean) => {
  const labels = call ? CALL_LABELS : CLIP_LABELS;
  const duration = call ? CALL_DURATION : FOOTAGE.duration;
  // Both open on a moment people differ on.
  const opensAt = call ? 25 : 4.6;
  const segmentsFor = (state: string): TimelineSegment[] => {
    if (state === "empty") return [];
    const all = call ? CALL_SEGMENTS : CLIP_SEGMENTS;
    return state === "settled" ? all.map((s) => ({ ...s, settled: true })) : all;
  };

  return kitDefinition({
    slug: call ? "call-timeline" : "label-timeline",
    name: call ? "Call label timeline" : "Video label timeline",
    description: call
      ? "What happened in a support call, under the words and the sound of it. Where people labelled it differently the block stays white until you settle it with a click."
      : "What happens in a clip, under its own frames. Where people labelled it differently the block stays white until you settle it with a click.",
    file: "label-timeline",
    component: "LabelTimeline",
    selector: ".fdlt",
    resolve: resolveLabelTimelineTokens,
    toStyle: labelTimelineTokensToStyle,
    baseTokens: LABEL_TIMELINE_BASE_TOKENS,
    sizes: LABEL_TIMELINE_SIZES,
    variants: LABEL_TIMELINE_VARIANTS,
    defaultVariant: "full",
    readyLabel: "Ready",
    states: [
      { value: "settled", label: "All settled", description: "Nothing left to decide" },
      { value: "loading", label: "Loading", description: "Still placeholders" },
      { value: "empty", label: "No labels yet", description: "The recording on its own" },
    ],
    stateToProp: (s) => (s === "loading" ? s : "ready"),
    options: { fixedLabels: false, readOnly: false, expanded: false },
    contentControls: [
      { type: "toggle", key: "readOnly", label: "View only" },
      { type: "toggle", key: "fixedLabels", label: "Only these labels", when: (c) => !c.readOnly },
      { type: "toggle", key: "expanded", label: "Start with the big picture", when: (c) => !call && c.variant === "full" },
    ],
    tokenControls: [
      {
        title: "Shape",
        controls: [
          { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
          { type: "slider", key: "padding", label: "Padding", min: 8, max: 28, unit: "px" },
          { type: "slider", key: "pictureWidth", label: "Picture width", min: 160, max: 520, unit: "px", when: (c) => !call && c.variant === "full" },
          { type: "slider", key: "mediaHeight", label: call ? "Waveform height" : "Filmstrip height", min: 24, max: 96, unit: "px" },
          { type: "slider", key: "rowHeight", label: "Label height", min: 24, max: 56, unit: "px" },
          { type: "slider", key: "segmentRadius", label: "Label radius", min: 0, max: 14, unit: "px" },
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
    Preview: function Preview({ config: c, tokens, status, info }) {
      return (
        <>
          <LabelTimeline
            key={`${status}-${c.expanded}`}
            duration={duration}
            labels={labels}
            people={people}
            video={call ? undefined : video}
            audio={call ? CALL_AUDIO : undefined}
            defaultSegments={segmentsFor(status)}
            defaultTime={opensAt}
            fixedLabels={c.fixedLabels}
            readOnly={c.readOnly}
            defaultExpanded={c.expanded}
            variant={c.variant as LabelTimelineVariant}
            size={c.size}
            status={(status === "loading" ? "loading" : "ready") as LabelTimelineStatus}
            tokens={tokens}
          />
          {info(
            call ? (
              <p>A white block is waiting for an answer: pick one to settle it. What reviewers marked stays as a record under the final label, with an Undo. Click a line to jump to it, or drag the ends of a block to move them. This sample call has no sound.</p>
            ) : (
              <p>
                A white block is waiting for an answer: pick one to settle it. What reviewers marked stays as a record under the final label, with an Undo. You can also drag the ends of a block to move the cut. Footage: Intel IoT DevKit sample videos,{" "}
                <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/">
                  CC BY 4.0
                </a>
                , trimmed.
              </p>
            ),
          )}
        </>
      );
    },
    usage: (c, _tok, status) => ({
      imports: `import { useState } from "react";`,
      types: ["TimelineLabel", "TimelinePerson", "TimelineSegment", call ? "TimelineAudio" : "TimelineVideo"],
      data: `const firstLabels: TimelineLabel[] = ${ts(labels)};

const people: TimelinePerson[] = ${ts(people)};

const firstSegments: TimelineSegment[] = ${ts(segmentsFor(status))};

${
  call
    ? `/** Add \`src\` to play the recording itself. Peaks are 0–1, spread evenly over the call. */
const audio: TimelineAudio = {
  channels: ${JSON.stringify(CALL_AUDIO.channels)},
  lines: ${ts(CALL_AUDIO.lines)},
};`
    : `const video: TimelineVideo = ${ts({ src: FOOTAGE.src.map((s) => HOST + s), poster: HOST + FOOTAGE.poster, filmstrip: { ...FOOTAGE.filmstrip, src: HOST + FOOTAGE.filmstrip.src } })};`
}`,
      hooks: `// Called once per finished edit, so this is the place to save.
const [segments, setSegments] = useState(firstSegments);
// Changes when somebody adds a label or gives one another name or colour.
const [labels, setLabels] = useState(firstLabels);`,
      props: {
        duration,
        labels: raw("labels"),
        onLabelsChange: raw("setLabels"),
        fixedLabels: c.fixedLabels || undefined,
        people: raw("people"),
        video: call ? undefined : raw("video"),
        audio: call ? raw("audio") : undefined,
        segments: raw("segments"),
        onSegmentsChange: raw("setSegments"),
        defaultTime: opensAt,
        readOnly: c.readOnly || undefined,
        defaultExpanded: (!call && c.expanded) || undefined,
      },
    }),
    reactNote: "Interactive client component. Works in React 18/19 projects whose bundler supports CSS imports.",
    installNotes: call
      ? ["The sample has no recording, so Play runs a silent clock. Give `audio.src` a file and it plays that."]
      : [
          "The sample footage is hosted with this library: Intel IoT DevKit sample videos, CC BY 4.0, trimmed. Swap in your own.",
          "Make a filmstrip with ffmpeg: -vf \"fps=24/DURATION,scale=160:-1,tile=24x1\" -frames:v 1.",
        ],
    props: [
      { name: "duration", type: "number", description: "Length in seconds." },
      { name: "labels", type: "TimelineLabel[]", description: "Id, name and a light colour. Names are written on it in dark ink, or white if it is dark." },
      { name: "onLabelsChange", type: "(labels: TimelineLabel[]) => void", description: "Called when somebody adds a label or changes one. Leave it out and the component keeps them." },
      { name: "fixedLabels", type: "boolean", default: "false", description: "Only the labels given: no New label, no editing." },
      { name: "people", type: "TimelinePerson[]", description: "Who labelled it: id, name and photo. Without a photo the initial shows." },
      call
        ? { name: "audio", type: "TimelineAudio", description: "The recording, its peaks for one or two channels, and what was said line by line. `src` is optional." }
        : { name: "video", type: "TimelineVideo", description: "The clip, its poster and its filmstrip. The picture follows the playhead." },
      { name: "segments / defaultSegments", type: "TimelineSegment[]", description: "Blocks on the timeline. `votes` holds what each person said; the block stays white until they match or `settled` is true. Settling never changes `votes`." },
      { name: "onSegmentsChange", type: "(segments: TimelineSegment[]) => void", description: "Called once per finished edit, never during a drag. Undo calls it too." },
      { name: "currentTime / defaultTime / onTimeChange", type: "number", default: "defaultTime 0", description: "The playhead, in seconds. The block under it is the current one. Share it with a player to keep both on one clock." },
      { name: "snap", type: "number", default: "1/30", description: "Edges move in steps of this many seconds." },
      { name: "readOnly", type: "boolean", default: "false", description: "Play, scrub and zoom only." },
      ...(call ? [] : [{ name: "defaultExpanded", type: "boolean", default: "false", description: "Starts with the picture at full width. The button on the picture switches it." }]),
      { name: "variant", type: '"full" | "strip"', default: '"full"', description: "Strip leaves out the picture or the words, for use under your own player." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Text, padding, picture and row height." },
      { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Loading shows still placeholders." },
      { name: "tokens", type: "Partial<LabelTimelineTokens>", description: "Override any visual value." },
    ],
    guidelines: {
      use: [
        call ? "Checking how several people labelled the same call." : "Checking how several people labelled the same clip.",
        "Naming what happens and when, one thing at a time.",
        "Trimming: drag an end and the cut follows, with no gap left behind.",
      ],
      avoid: [
        "Two things that happen at once. This has one row; use a second timeline.",
        call ? "Correcting the transcript. The words here are for finding your place." : "Marking where something is in the picture. Use Video annotation.",
        "More than about ten labels. The colours stop being easy to tell apart.",
      ],
      accessibility: [
        "Each block is a button named with its label, its times and whether it is still to settle. Left and right arrows move between them.",
        "The ends of the current block are sliders: arrow keys move them one step, Shift ten.",
        "Names are on the blocks, and appear on hover for short ones, so colour is never the only cue.",
        "A block to settle shows a question mark as well as staying white, and names the answers on hover.",
        "Zoom has buttons as well as Ctrl or ⌘ + scroll.",
      ],
    },
    features: [
      { title: "One row to read", items: ["The label everyone agrees on", "White where they don't, until it is settled", "Short blocks name themselves on hover"] },
      { title: "Settle it in place", items: [call ? "The words beside the choice" : "The picture beside the choice", "Who said what, by face", "Their answers stay after you settle, with an Undo", "Add a label and pick its colour on the spot"] },
      { title: "Exact when you need it", items: ["Drag an end to move the cut", "Zoom from the whole recording to milliseconds", "The time under the pointer stays put"] },
    ],
    demo: {
      steps: [
        { action: "wait", label: "Two people say one thing, one says another", hold: 1300 },
        { action: "click", target: nth(".fdlt-answers button", 0), label: "Settle it", hold: 1500 },
        { action: "click", target: ".fdlt-next", label: "On to the next one", hold: 1600 },
        { action: "click", target: nth(".fdlt-answers button", 1), label: "This time the other answer is right", hold: 1500 },
        { action: "click", target: ".fdlt-undo", label: "Undo it: the answers are still there", hold: 1300 },
        { action: "click", target: ".fdlt-play", label: "Play it", hold: 2400 },
        { action: "click", target: ".fdlt-play", label: "Stop", hold: 900 },
      ],
    },
  });
};

export const labelTimelineDefinition = timelineDefinition(false);
export const callTimelineDefinition = timelineDefinition(true);
