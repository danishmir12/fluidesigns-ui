import type { AnnotationLabel, AnnotationModality, AnnotationSegment, Annotator } from "./types";

/** Playground data: one realistic review item per modality. */
export interface ReviewSample {
  title: string;
  meta: string;
  duration: number;
  labels: AnnotationLabel[];
  segments: AnnotationSegment[];
  waveform?: number[];
  position: { index: number; total: number };
}

export const SAMPLE_ANNOTATORS: Annotator[] = [
  { id: "ao", name: "Amara Okafor" },
  { id: "kw", name: "Kenji Watanabe" },
  { id: "lr", name: "Lucía Romero" },
];

/** Deterministic waveform peaks, so the server and browser draw the same thing. */
function peaks(n: number, seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, (_, i) => {
    const speech = Math.sin(i / 5.5) * 0.5 + 0.5;
    const quiet = i > 54 && i < 66 ? 0.12 : 1;
    return Math.round(Math.min(1, (0.18 + speech * 0.55 + rnd() * 0.35) * quiet) * 100) / 100;
  });
}

export const SAMPLES: Record<AnnotationModality, ReviewSample> = {
  video: {
    title: "kettle_pour_0142.mp4",
    meta: "Egocentric kitchen · 1080p, 30 fps · consent v3.2",
    duration: 18,
    position: { index: 12, total: 48 },
    labels: [
      { id: "reach", name: "Reach", color: "#3f63e0", guideline: "The hand moves toward an object it will touch. Starts on the first frame of intentional movement.", examples: { do: "Hand travels to the kettle handle.", dont: "Hand drifts while the person talks." } },
      { id: "grasp", name: "Grasp", color: "#8a4fd6", guideline: "Fingers close around the object. Ends when the object leaves the surface.", examples: { do: "Fingers wrap the handle and lift begins.", dont: "Fingertips brush the lid." } },
      { id: "pour", name: "Pour", color: "#0f8f8a", guideline: "Liquid leaves the container. Include the tilt up and the tilt back.", examples: { do: "Kettle tilts, water reaches the cup.", dont: "Kettle is lifted but not tilted." } },
      { id: "place", name: "Place", color: "#c26a12", guideline: "The object is set down and released. Ends when the hand lets go.", examples: { do: "Kettle returns to its base.", dont: "Kettle hovers above the counter." } },
      { id: "idle", name: "Idle", color: "#7a8194", guideline: "No hand is interacting with an object. Use for gaps longer than half a second." },
    ],
    segments: [
      { id: "v1", start: 0, end: 2.4, votes: { ao: "idle", kw: "idle", lr: "idle" } },
      { id: "v2", start: 2.4, end: 4.6, votes: { ao: "reach", kw: "reach", lr: "reach" }, box: { x: 0.52, y: 0.3, w: 0.22, h: 0.34 } },
      { id: "v3", start: 4.6, end: 6.3, votes: { ao: "grasp", kw: "reach", lr: "grasp" }, box: { x: 0.5, y: 0.28, w: 0.2, h: 0.3 } },
      { id: "v4", start: 6.3, end: 11.6, votes: { ao: "pour", kw: "pour", lr: "pour" }, box: { x: 0.36, y: 0.34, w: 0.3, h: 0.36 } },
      { id: "v5", start: 11.6, end: 13.4, votes: { ao: "place", kw: "place", lr: null }, box: { x: 0.48, y: 0.42, w: 0.24, h: 0.3 } },
      { id: "v6", start: 13.4, end: 15.8, votes: { ao: "idle", kw: "reach", lr: "place" } },
      { id: "v7", start: 15.8, end: 18, votes: { ao: "idle", kw: "idle", lr: "idle" } },
    ],
  },
  audio: {
    title: "support_call_0388.wav",
    meta: "Customer support · 16 kHz mono · speakers de-identified",
    duration: 24,
    position: { index: 7, total: 30 },
    waveform: peaks(120, 7),
    labels: [
      { id: "agent", name: "Agent", color: "#3f63e0", guideline: "Only the support agent is speaking. Breaths and short fillers stay inside the turn.", examples: { do: "“Let me check that order for you.”", dont: "Hold music between turns." } },
      { id: "customer", name: "Customer", color: "#0f8f8a", guideline: "Only the caller is speaking, including partial words.", examples: { do: "“It arrived broken.”", dont: "Background TV dialogue." } },
      { id: "overlap", name: "Overlap", color: "#c26a12", guideline: "Both people speak at once for longer than 300 ms." },
      { id: "silence", name: "Silence", color: "#7a8194", guideline: "No speech for longer than one second." },
      { id: "noise", name: "Noise", color: "#b23a6b", guideline: "Non-speech sound loud enough to mask speech: keyboard, traffic, hold music." },
    ],
    segments: [
      { id: "a1", start: 0, end: 4.2, votes: { ao: "agent", kw: "agent", lr: "agent" } },
      { id: "a2", start: 4.2, end: 8.8, votes: { ao: "customer", kw: "customer", lr: "customer" } },
      { id: "a3", start: 8.8, end: 10.1, votes: { ao: "overlap", kw: "customer", lr: "overlap" } },
      { id: "a4", start: 10.1, end: 13.2, votes: { ao: "agent", kw: "agent", lr: "agent" } },
      { id: "a5", start: 13.2, end: 16.4, votes: { ao: "silence", kw: "noise", lr: null } },
      { id: "a6", start: 16.4, end: 21, votes: { ao: "customer", kw: "customer", lr: "customer" } },
      { id: "a7", start: 21, end: 24, votes: { ao: "agent", kw: "agent", lr: "overlap" } },
    ],
  },
  scene: {
    title: "warehouse_aisle_07.scene",
    meta: "Robot head camera · 12 keyframes · faces blurred at source",
    duration: 12,
    position: { index: 3, total: 22 },
    labels: [
      { id: "person", name: "Person", color: "#3f63e0", guideline: "Any visible part of a person, including a hand at the frame edge.", examples: { do: "Picker behind the shelf, half visible.", dont: "A person on a poster." } },
      { id: "forklift", name: "Forklift", color: "#c26a12", guideline: "The whole vehicle, forks included, even when raised." },
      { id: "pallet", name: "Pallet", color: "#0f8f8a", guideline: "Loaded or empty pallets on the floor or on forks. Not racking.", examples: { do: "Shrink-wrapped pallet on the floor.", dont: "Wooden shelf boards." } },
      { id: "hazard", name: "Spill / hazard", color: "#b23a6b", guideline: "Anything on the floor a robot must avoid: liquid, debris, a fallen box." },
    ],
    segments: [
      { id: "s1", start: 0, end: 3, votes: { ao: "person", kw: "person", lr: "person" }, box: { x: 0.12, y: 0.24, w: 0.14, h: 0.5 } },
      { id: "s2", start: 3, end: 5.5, votes: { ao: "forklift", kw: "forklift", lr: "forklift" }, box: { x: 0.58, y: 0.3, w: 0.3, h: 0.44 } },
      { id: "s3", start: 5.5, end: 8, votes: { ao: "pallet", kw: "hazard", lr: "pallet" }, box: { x: 0.36, y: 0.62, w: 0.2, h: 0.2 } },
      { id: "s4", start: 8, end: 10.2, votes: { ao: "hazard", kw: "hazard", lr: null }, box: { x: 0.66, y: 0.8, w: 0.16, h: 0.1 } },
      { id: "s5", start: 10.2, end: 12, votes: { ao: "pallet", kw: "person", lr: "hazard" }, box: { x: 0.04, y: 0.66, w: 0.14, h: 0.18 } },
    ],
  },
};
