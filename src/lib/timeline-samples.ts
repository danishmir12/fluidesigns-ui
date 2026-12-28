/** Playground data for the two label timelines: the warehouse clip and a support call. */
import type { TimelineAudio, TimelineLabel, TimelineSegment } from "@/library/label-timeline/types";

const votes = (ao: string, kw = ao, lr = ao) => ({ ao, kw, lr });

/* ------------------------------ The warehouse ------------------------------- */

export const CLIP_LABELS: TimelineLabel[] = [
  { id: "in", name: "Walk in", color: "#bce3f8" },
  { id: "turn", name: "Turn", color: "#d8cbfb" },
  { id: "cross", name: "Cross the line", color: "#fae08a" },
  { id: "walk", name: "Walk through", color: "#c1e7bb" },
  { id: "leave", name: "Leave", color: "#fbc8b6" },
  { id: "empty", name: "Empty", color: "#e4e5e9" },
];

export const CLIP_SEGMENTS: TimelineSegment[] = [
  { id: "v1", start: 0, end: 3.9, label: "in", votes: votes("in") },
  { id: "v2", start: 3.9, end: 5.5, label: "turn", votes: votes("turn", "in", "turn") },
  { id: "v3", start: 5.5, end: 7.2, label: "cross", votes: votes("cross") },
  { id: "v4", start: 7.2, end: 9.3, label: "walk", votes: votes("walk") },
  { id: "v5", start: 9.3, end: 10.5, label: "leave", votes: votes("leave", "leave", "walk") },
  { id: "v6", start: 10.5, end: 11.5, label: "empty", votes: votes("empty") },
];

/* ------------------------------ A support call ------------------------------ */

export const CALL_DURATION = 48;

export const CALL_LABELS: TimelineLabel[] = [
  { id: "greeting", name: "Greeting", color: "#c1e7bb" },
  { id: "verify", name: "Verify identity", color: "#bce3f8" },
  { id: "issue", name: "Issue", color: "#fbc8b6" },
  { id: "hold", name: "Hold", color: "#e4e5e9" },
  { id: "overtalk", name: "Overtalk", color: "#fab9d3" },
  { id: "resolution", name: "Resolution", color: "#d8cbfb" },
  { id: "wrap", name: "Wrap-up", color: "#fae08a" },
];

/** Two are under a second long, too short for a name. */
export const CALL_SEGMENTS: TimelineSegment[] = [
  { id: "c1", start: 0, end: 4.6, label: "greeting", votes: votes("greeting") },
  { id: "c2", start: 4.6, end: 11.8, label: "verify", votes: votes("verify") },
  { id: "c3", start: 11.8, end: 12.5, label: "overtalk", votes: votes("overtalk", "issue", "overtalk") },
  { id: "c4", start: 12.5, end: 23.4, label: "issue", votes: votes("issue") },
  { id: "c5", start: 23.4, end: 31.2, label: "hold", votes: votes("hold", "hold", "issue") },
  { id: "c6", start: 31.2, end: 31.7, label: "overtalk", votes: votes("overtalk") },
  { id: "c7", start: 31.7, end: 44.2, label: "resolution", votes: votes("resolution") },
  { id: "c8", start: 44.2, end: 48, label: "wrap", votes: votes("wrap", "resolution", "wrap") },
];

const AGENT = "Agent";
const CALLER = "Caller";

export const CALL_LINES: NonNullable<TimelineAudio["lines"]> = [
  { start: 0.4, end: 4.1, speaker: AGENT, text: "Thanks for calling Northwind, this is Sam." },
  { start: 4.9, end: 7.7, speaker: AGENT, text: "Can I take the last four digits on the account?" },
  { start: 8.3, end: 10.6, speaker: CALLER, text: "Sure, it’s four, four, one, nine." },
  { start: 11, end: 12.4, speaker: AGENT, text: "Thank you. And what can I…" },
  { start: 11.8, end: 14.9, speaker: CALLER, text: "I was charged twice for March." },
  { start: 15.6, end: 19.2, speaker: CALLER, text: "I’ve emailed about it two times now." },
  { start: 19.9, end: 22.8, speaker: CALLER, text: "Nobody has got back to me." },
  { start: 23.6, end: 26.6, speaker: AGENT, text: "I’m sorry. Let me pull that up." },
  { start: 31.2, end: 36.9, speaker: AGENT, text: "Okay, I can see both charges. I’ve refunded the second one." },
  { start: 37.6, end: 39.9, speaker: CALLER, text: "Great. When will it show up?" },
  { start: 40.5, end: 43.7, speaker: AGENT, text: "In three to five days." },
  { start: 44.4, end: 46, speaker: AGENT, text: "Anything else I can help with?" },
  { start: 46.4, end: 47.7, speaker: CALLER, text: "No, that’s all. Thanks." },
];

/** Peaks that rise and fall with each word of a speaker's lines, the same on server and browser. */
function peaksFor(speaker: string, seed: number, count = 720) {
  let s = seed;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const mine = CALL_LINES.filter((l) => l.speaker === speaker);
  return Array.from({ length: count }, (_, i) => {
    const time = ((i + 0.5) / count) * CALL_DURATION;
    const line = mine.find((l) => time >= l.start && time < l.end);
    const noise = random();
    // The caller says something over the agent coming back from the hold.
    const cut = speaker === CALLER && time > 31.2 && time < 31.7;
    if (!line && !cut) return Math.round(noise * 3) / 100;
    if (!line) return Math.round((0.4 + noise * 0.3) * 100) / 100;
    const words = line.text.split(" ").length;
    const at = ((time - line.start) / (line.end - line.start)) * words;
    const syllable = Math.sin((at % 1) * Math.PI) ** 0.6;
    const fade = 1 - 0.35 * ((time - line.start) / (line.end - line.start));
    return Math.round(Math.max(0.05, syllable * fade * (0.28 + noise * 0.72)) * 100) / 100;
  });
}

export const CALL_AUDIO: TimelineAudio = {
  channels: [
    { name: AGENT, peaks: peaksFor(AGENT, 7) },
    { name: CALLER, peaks: peaksFor(CALLER, 23) },
  ],
  lines: CALL_LINES,
};
