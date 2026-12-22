"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Headset } from "lucide-react";
import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { nth } from "@/lib/demo";
import { CALL, CALL_LABELS, CALL_SPANS, CLIP, LABELS, MODEL, PEOPLE, SPANS, callPeaks, majority } from "@/lib/annotation-samples";
import {
  LABEL_TIMELINE_BASE_TOKENS,
  LABEL_TIMELINE_SIZES,
  LABEL_TIMELINE_VARIANTS,
  LabelTimeline,
  formatTimecode,
  labelTimelineTokensToStyle,
  resolveLabelTimelineTokens,
} from "./label-timeline";
import type { LabelTimelineStatus, LabelTimelineVariant, TimelineLabel, TimelineSegment, TimelineTrack } from "./types";

const labels: TimelineLabel[] = LABELS.map(({ id, name, color }) => ({ id, name, color }));
const callLabels: TimelineLabel[] = CALL_LABELS.map(({ id, name, color }) => ({ id, name, color }));
const CALL_PEAKS = callPeaks(480);

function tracksFor(showModel: boolean): TimelineTrack[] {
  return [
    { id: "consensus", name: "Consensus", subtitle: "Majority of 3", kind: "consensus" },
    ...PEOPLE.map((p) => ({ id: p.id, name: p.name, subtitle: p.role, avatarUrl: p.avatarUrl, kind: "person" as const })),
    ...(showModel ? [{ id: MODEL.id, name: MODEL.name, subtitle: MODEL.role, kind: "model" as const }] : []),
  ];
}

/** Model guesses: right on most spans, wrong where people also struggled. */
const MODEL_VOTES: Record<string, string> = { s1: "idle", s2: "reach", s3: "reach", s4: "pour", s5: "stir", s6: "stir", s7: "idle" };

/** The support call: consensus plus the three annotators, with what was said on each span. */
function callSegmentsFor(reviewed: boolean): TimelineSegment[] {
  const out: TimelineSegment[] = [];
  CALL_SPANS.forEach((s, i) => {
    const m = majority(s.votes);
    const status = reviewed ? (i === 4 ? "fixed" : i === 7 ? "rejected" : "accepted") : undefined;
    out.push({ id: s.id, trackId: "consensus", start: s.start, end: s.end, label: m.label, flagged: m.agree < m.total, status, note: s.note });
    for (const p of PEOPLE) out.push({ id: `${s.id}-${p.id}`, trackId: p.id, start: s.start, end: s.end, label: s.votes[p.id] ?? null, flagged: !!m.label && !!s.votes[p.id] && s.votes[p.id] !== m.label, note: s.note });
  });
  return out;
}

function segmentsFor(showModel: boolean, reviewed: boolean): TimelineSegment[] {
  const out: TimelineSegment[] = [];
  SPANS.forEach((s, i) => {
    const m = majority(s.votes);
    const split = m.agree < m.total;
    const status = reviewed ? (i === 5 ? "fixed" : i === 4 ? "rejected" : "accepted") : undefined;
    out.push({ id: s.id, trackId: "consensus", start: s.start, end: s.end, label: reviewed && i === 5 ? "reach" : m.label, flagged: split, status });
    for (const p of PEOPLE) out.push({ id: `${s.id}-${p.id}`, trackId: p.id, start: s.start, end: s.end, label: s.votes[p.id] ?? null, flagged: !!m.label && !!s.votes[p.id] && s.votes[p.id] !== m.label });
    if (showModel) out.push({ id: `${s.id}-model`, trackId: MODEL.id, start: s.start, end: s.end, label: MODEL_VOTES[s.id], flagged: !!m.label && MODEL_VOTES[s.id] !== m.label });
  });
  return out;
}

const RECORDINGS = [
  { value: "video", label: "Video clip", detail: `${CLIP.title}, ${CLIP.duration}s`, Icon: Film },
  { value: "call", label: "Support call", detail: `${CALL.title}, ${CALL.duration}s`, Icon: Headset },
] as const;

/** The recording picker, above the preview card (it mirrors "Recording" in the side panel). */
function RecordingSwitch({ value, onChange }: { value: "video" | "call"; onChange: (v: "video" | "call") => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[12.5px] font-medium text-muted">Recording</span>
      <div role="radiogroup" aria-label="Recording" className="inline-flex gap-0.5 rounded-xl border border-line bg-surface-2 p-0.5">
        {RECORDINGS.map(({ value: v, label, detail, Icon }) => {
          const on = v === value;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              data-recording={v}
              title={detail}
              onClick={() => onChange(v)}
              className={`inline-flex h-8 items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium transition-colors ${on ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"}`}
            >
              <Icon className={`size-4 ${on ? "text-accent" : ""}`} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const labelTimelineDefinition = kitDefinition({
  slug: "label-timeline",
  name: "Label timeline",
  description:
    "Every annotator on their own track under a consensus track, on one clock, for video or a call recording. Zoom from the whole clip down to milliseconds; segments too short for their name stay colour-only and are named in the readout as you hover. Disagreements show before anyone presses play.",
  file: "label-timeline",
  component: "LabelTimeline",
  selector: ".fdlt",
  resolve: resolveLabelTimelineTokens,
  toStyle: labelTimelineTokensToStyle,
  baseTokens: LABEL_TIMELINE_BASE_TOKENS,
  sizes: LABEL_TIMELINE_SIZES,
  variants: LABEL_TIMELINE_VARIANTS,
  defaultVariant: "tracks",
  readyLabel: "Ready",
  states: [
    { value: "reviewed", label: "Reviewed", description: "Accepted, fixed and rejected marks on the consensus" },
    { value: "loading", label: "Loading", description: "Still placeholders while labels load" },
    { value: "empty", label: "No labels yet", description: "Nobody has submitted" },
  ],
  options: { media: "video", showToolbar: true, showRuler: true, showLegend: true, showPlayhead: true, showModel: false },
  contentControls: [
    {
      type: "segmented",
      key: "media",
      label: "Recording",
      options: [
        { value: "video", label: "Video clip" },
        { value: "call", label: "Support call" },
      ],
    },
    { type: "toggle", key: "showToolbar", label: "Readout and zoom" },
    { type: "toggle", key: "showRuler", label: "Ruler and clock" },
    { type: "toggle", key: "showPlayhead", label: "Playhead" },
    { type: "toggle", key: "showLegend", label: "Legend with time per label" },
    { type: "toggle", key: "showModel", label: "Pre-label model track", when: (c) => c.media !== "call" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 24, unit: "px" },
        { type: "slider", key: "trackHeight", label: "Track height", min: 18, max: 48, unit: "px" },
        { type: "slider", key: "waveHeight", label: "Waveform height", min: 24, max: 80, unit: "px", when: (c) => c.media === "call" },
        { type: "slider", key: "segmentRadius", label: "Segment radius", min: 0, max: 14, unit: "px" },
        { type: "slider", key: "headerWidth", label: "Name column", min: 110, max: 240, unit: "px", when: (c) => c.variant === "tracks" },
        { type: "slider", key: "fontSize", label: "Font size", min: 10, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Playhead and selection", swatches: SWATCH.accent },
        { type: "color", key: "flagColor", label: "Disagreement", swatches: ["#e0612f", "#c026d3", "#b7700b"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "laneColor", label: "Lanes", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: function Preview({ config: c, setConfig, tokens, status, info, top }) {
    const call = c.media === "call";
    // Each recording keeps its own playhead and selection.
    const [videoTime, setVideoTime] = useState(5.2);
    const [callTime, setCallTime] = useState(12.1);
    const [videoSel, setVideoSel] = useState<string | undefined>("s3");
    const [callSel, setCallSel] = useState<string | undefined>("c3");
    const time = call ? callTime : videoTime;
    const setTime = call ? setCallTime : setVideoTime;
    const selected = call ? callSel : videoSel;
    const setSelected = call ? setCallSel : setVideoSel;
    const [zoom, setZoom] = useState(1);
    const reviewed = status === "reviewed";
    const duration = call ? CALL.duration : CLIP.duration;
    // Plays only when asked: the playhead moves in real time until Pause or the end.
    const [playing, setPlaying] = useState(false);
    const live = useRef({ time, setTime, duration });
    useEffect(() => {
      live.current = { time, setTime, duration };
    });
    useEffect(() => {
      if (!playing) return;
      let raf = 0;
      let last = performance.now();
      const tick = (now: number) => {
        const { time: t0, setTime: set, duration: d } = live.current;
        const next = t0 + (now - last) / 1000;
        last = now;
        if (next >= d) {
          set(d);
          setPlaying(false);
          return;
        }
        set(next);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [playing]);
    const togglePlay = (on: boolean) => {
      if (on && time >= duration - 0.05) setTime(0);
      setPlaying(on);
    };
    return (
      <>
        {top(
          <RecordingSwitch
            value={call ? "call" : "video"}
            onChange={(media) => {
              setPlaying(false);
              setConfig({ media });
            }}
          />,
        )}
        <LabelTimeline
          key={c.media}
          duration={duration}
          labels={call ? callLabels : labels}
          tracks={tracksFor(!call && c.showModel)}
          segments={call ? callSegmentsFor(reviewed) : segmentsFor(c.showModel, reviewed)}
          waveform={call ? CALL_PEAKS : undefined}
          waveformLabel="Call audio"
          onZoomChange={setZoom}
          currentTime={time}
          onSeek={setTime}
          playing={playing}
          onPlayingChange={togglePlay}
          selectedId={selected}
          onSelect={(s) => {
            setSelected(s.id.split("-")[0]);
            setTime(s.start);
          }}
          variant={c.variant as LabelTimelineVariant}
          size={c.size}
          status={(reviewed ? "ready" : status) as LabelTimelineStatus}
          showToolbar={c.showToolbar}
          showRuler={c.showRuler}
          showLegend={c.showLegend}
          showPlayhead={c.showPlayhead}
          tokens={tokens}
        />
        {info(
          <p>
            Playhead {formatTimecode(time, 2)}, zoom {zoom.toFixed(1)}×. Press play to run the {call ? "call" : "clip"}, drag the ruler to scrub, Ctrl or ⌘ + scroll (or pinch) to zoom where you point, and click a legend chip to pick out one label.
            {call ? " The two short Overtalk spans are colour-only until you zoom in; hover a span to read what was said." : ""}
          </p>,
        )}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const reviewed = status === "reviewed";
    const call = c.media === "call";
    return {
      imports: `import { useEffect, useRef, useState } from "react";`,
      types: ["TimelineLabel", "TimelineSegment", "TimelineTrack"],
      data: `const labels: TimelineLabel[] = ${ts(call ? callLabels : labels)};

const tracks: TimelineTrack[] = ${ts(tracksFor(!call && c.showModel))};

const segments: TimelineSegment[] = ${ts(call ? callSegmentsFor(reviewed) : segmentsFor(c.showModel, reviewed))};${call ? `

/** Peaks from your audio, 0–1, spread evenly over the call. */
const waveform: number[] = ${JSON.stringify(CALL_PEAKS)};` : ""}`,
      hooks: `const [time, setTime] = useState(0);
// Your player owns playback: start or pause it here and feed its time into \`time\`.
const [playing, setPlaying] = useState(false);
const [selectedId, setSelectedId] = useState<string>();`,
      props: {
        duration: call ? CALL.duration : CLIP.duration,
        labels: raw("labels"),
        tracks: raw("tracks"),
        segments: raw("segments"),
        currentTime: raw("time"),
        onSeek: raw("setTime"),
        playing: raw("playing"),
        onPlayingChange: raw("setPlaying"),
        selectedId: raw("selectedId"),
        onSelect: raw("(segment) => setSelectedId(segment.id)"),
        waveform: call ? raw("waveform") : undefined,
        waveformLabel: call ? "Call audio" : undefined,
        showToolbar: c.showToolbar ? undefined : false,
        showRuler: c.showRuler ? undefined : false,
        showLegend: c.showLegend ? undefined : false,
        showPlayhead: c.showPlayhead ? undefined : false,
      },
    };
  },
  // "Reviewed" is data (segment.status), not a status value.
  stateToProp: (s) => (s === "reviewed" ? "ready" : s),
  reactNote: "Interactive client component. Feed your player's time into `currentTime` and seek it from `onSeek`. Works in React 18/19 projects whose bundler supports CSS imports.",
  props: [
    { name: "duration", type: "number", description: "Length in seconds. The ruler step follows the zoom, from 10 min down to 1 ms." },
    { name: "labels", type: "TimelineLabel[]", description: "Label id, name and colour." },
    { name: "tracks", type: "TimelineTrack[]", description: "Rows, top to bottom. `kind` is consensus, person (photo or initials) or model." },
    { name: "segments", type: "TimelineSegment[]", description: "Spans per track. `label: null` draws a skipped (or no-consensus) span; `flagged` adds the disagreement dot; `status` marks accepted, fixed or rejected; `note` (e.g. a transcript line) shows when you hover the span." },
    { name: "waveform / waveformLabel", type: "number[] / string", description: "Audio peaks (0–1) for a waveform lane tinted by the consensus label; audio before the playhead is full colour, the rest faded. Use it for calls and other recordings." },
    { name: "zoom / defaultZoom / onZoomChange", type: "number / number / (z) => void", default: "1", description: "1 fits the whole recording. Zoom with the toolbar, Ctrl or ⌘ + scroll, or a pinch; the lanes scroll sideways when zoomed." },
    { name: "minStep", type: "number", default: "0.001", description: "Smallest ruler step you can zoom to, in seconds." },
    { name: "currentTime / onSeek", type: "number / (s) => void", description: "Playhead position, and clicks on the ruler or a lane." },
    { name: "playing / onPlayingChange", type: "boolean / (playing) => void", description: "Shows a play / pause button by the clock. Your player plays the recording and feeds `currentTime`; while playing, zoomed lanes follow the playhead." },
    { name: "selectedId / onSelect", type: "string / (segment) => void", description: "Selected segment; a band is drawn across every track for its span." },
    { name: "variant", type: '"tracks" | "compact"', default: '"tracks"', description: "Compact keeps only the avatars, for side panels." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Track height and type size." },
    { name: "status", type: '"ready" | "loading" | "empty"', default: '"ready"', description: "Loading shows a still placeholder in each lane; empty explains why nothing shows." },
    { name: "showToolbar / showRuler / showPlayhead / showLegend", type: "boolean", default: "true", description: "Toolbar (clock, readout, zoom), ruler, playhead, and the legend with time per label." },
    { name: "tokens", type: "Partial<LabelTimelineTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: [
      "Put the consensus first: it's the row reviewers act on, and the people below explain it.",
      "Give every person a photo or initials, so reviewers learn who tends to disagree.",
      "Add the model track when pre-labels were shown to annotators; it explains anchoring.",
    ],
    avoid: [
      "More than six people; summarise extra annotators in the consensus.",
      "Overlapping segments on one track. Use a second track for a second layer.",
      "Squeezing names into short segments. Below about 58px a segment is colour only; the readout, the selection pin and zoom name it.",
    ],
    accessibility: [
      "Each segment is a button named with the track, label, time range and disagreement.",
      "Left and right arrows move between segments on a track.",
      "Disagreement is shown with a dot and hatching, never colour alone.",
      "The readout announces the hovered or focused segment, so colour-only segments are still named.",
      "Zoom has buttons and a slider, not only the scroll gesture.",
    ],
  },
  features: [
    { title: "Read at a glance", items: ["Hatched span where people split", "Orange dot on the votes that differ", "Waveform tinted by label for calls", "Time per label in the legend"] },
    { title: "Zoom without losing your place", items: ["Ruler steps from 10 min to 1 ms", "Ctrl or ⌘ + scroll zooms where you point", "Fit returns to the whole recording"] },
    { title: "Short segments stay honest", items: ["Colour only when the name won't fit", "Hover readout with the label and its time; the transcript line in the tooltip", "A name pin on the ruler for the selected span"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Three annotators and a consensus", hold: 1300 },
      { action: "click", target: nth(".fdlt-lane[data-kind='consensus'] .fdlt-seg", 5), label: "Open the three-way split", hold: 1500 },
      { action: "click", target: nth(".fdlt-lane[data-kind='consensus'] .fdlt-seg", 2), label: "Grasp: Kenji differs", hold: 1500 },
      { action: "config", patch: { showModel: true }, label: "Add the pre-label model", hold: 1500 },
      { action: "config", patch: { state: "reviewed" }, label: "After review", hold: 1600 },
      { action: "config", patch: { media: "call", state: "ready" }, label: "A support call, with its waveform", hold: 1800 },
      { action: "click", target: ".fdlt-zbtn[aria-label='Zoom in']", label: "Zoom in", hold: 900 },
      { action: "click", target: ".fdlt-zbtn[aria-label='Zoom in']", label: "Closer: the overtalk gets room for its name", hold: 1600 },
    ],
  },
  clips: [
    {
      id: "timeline-compact",
      title: "Compact, for a side panel",
      trigger: "hover",
      config: { variant: "compact", size: "sm", showLegend: false },
      steps: [
        { action: "click", target: nth(".fdlt-lane[data-kind='consensus'] .fdlt-seg", 3), label: "Pour", hold: 900 },
        { action: "click", target: nth(".fdlt-lane[data-kind='consensus'] .fdlt-seg", 5), label: "Split", hold: 900 },
      ],
    },
  ],
});

export const LABEL_TIMELINE_SAMPLE = { labels, tracksFor, segmentsFor, callLabels, callSegmentsFor };
