/**
 * Shared playground data for the annotation review kit: one realistic item
 * (an egocentric kitchen clip), its labels, the people who labelled it and
 * their segments. Every kit component's playground and the assembled example
 * read from here so they tell the same story.
 */

const photo = (id: string, w = 96) => `https://images.unsplash.com/${id}?w=${w}&h=${w}&fit=crop&crop=faces&q=70`;

export const CLIP = {
  title: "kitchen_pour_0142.mp4",
  meta: "Egocentric kitchen · 1080p, 30 fps · consent v3.2",
  dataset: "Kitchen actions v4",
  duration: 18,
  poster: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1280&q=75",
  scenePoster: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1280&q=75",
  index: 12,
  total: 48,
};

export interface SampleLabel {
  id: string;
  name: string;
  color: string;
  key: string;
}

export const LABELS: SampleLabel[] = [
  { id: "reach", name: "Reach", color: "#3b5bdb", key: "1" },
  { id: "grasp", name: "Grasp", color: "#7c4ddb", key: "2" },
  { id: "pour", name: "Pour", color: "#0c8a83", key: "3" },
  { id: "stir", name: "Stir", color: "#c2410c", key: "4" },
  { id: "idle", name: "Idle", color: "#71768a", key: "5" },
];

export interface SamplePerson {
  id: string;
  name: string;
  avatarUrl?: string;
  role: string;
}

export const PEOPLE: SamplePerson[] = [
  { id: "ao", name: "Amara Okafor", role: "Senior annotator", avatarUrl: photo("photo-1544005313-94ddf0286df2") },
  { id: "kw", name: "Kenji Watanabe", role: "Annotator", avatarUrl: photo("photo-1500648767791-00dcc994a43e") },
  { id: "lr", name: "Lucía Romero", role: "Annotator", avatarUrl: photo("photo-1438761681033-6461ffad8d80") },
];

export const MODEL = { id: "model", name: "Pre-label model", role: "vlm-actions v2.1" };

export const REVIEWER: SamplePerson = { id: "me", name: "Priya Nair", role: "Reviewer", avatarUrl: photo("photo-1534528741775-53994a69daeb") };

/** Spans on the shared clock, with each person's label. */
export const SPANS: { id: string; start: number; end: number; votes: Record<string, string | null>; box?: { x: number; y: number; w: number; h: number } }[] = [
  { id: "s1", start: 0, end: 2.2, votes: { ao: "idle", kw: "idle", lr: "idle" } },
  { id: "s2", start: 2.2, end: 4.4, votes: { ao: "reach", kw: "reach", lr: "reach" }, box: { x: 0.41, y: 0.63, w: 0.15, h: 0.19 } },
  { id: "s3", start: 4.4, end: 6.2, votes: { ao: "grasp", kw: "reach", lr: "grasp" }, box: { x: 0.42, y: 0.66, w: 0.16, h: 0.16 } },
  { id: "s4", start: 6.2, end: 11.4, votes: { ao: "pour", kw: "pour", lr: "pour" }, box: { x: 0.42, y: 0.67, w: 0.23, h: 0.29 } },
  { id: "s5", start: 11.4, end: 13.6, votes: { ao: "stir", kw: "stir", lr: null }, box: { x: 0.6, y: 0.73, w: 0.1, h: 0.19 } },
  { id: "s6", start: 13.6, end: 15.8, votes: { ao: "idle", kw: "reach", lr: "stir" } },
  { id: "s7", start: 15.8, end: 18, votes: { ao: "idle", kw: "idle", lr: "idle" } },
];

/** The label most people gave a span; null on a tie. */
export function majority(votes: Record<string, string | null>) {
  const counts = new Map<string, number>();
  for (const v of Object.values(votes)) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  let tie = false;
  for (const [l, c] of counts) {
    if (c > n) [best, n, tie] = [l, c, false];
    else if (c === n) tie = true;
  }
  return { label: tie ? null : best, agree: tie ? 0 : n, total: Object.keys(votes).length };
}

/** Deterministic waveform peaks, so server and browser draw the same bars. */
export function samplePeaks(n = 140, seed = 11) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, (_, i) => {
    const env = Math.sin(i / 6.2) * 0.35 + Math.sin(i / 17) * 0.25 + 0.5;
    const gap = (i > 58 && i < 68) || (i > 118 && i < 124) ? 0.1 : 1;
    return Math.round(Math.min(1, Math.max(0.06, (env * 0.75 + rnd() * 0.3) * gap)) * 100) / 100;
  });
}

export const GUIDELINES: Record<string, { rule: string; body: string; do: string; dont: string }> = {
  reach: { rule: "§2.1", body: "The hand moves toward an object it is about to touch. Start on the first frame of intentional movement, not when the arm first twitches.", do: "Hand travels to the spice jar.", dont: "Hand drifts while the person is talking." },
  grasp: { rule: "§2.2", body: "Fingers close around the object. End the span when the object leaves the surface, then switch to the action that follows.", do: "Fingers wrap the spoon and the lift begins.", dont: "Fingertips only brush the lid." },
  pour: { rule: "§2.4", body: "Contents leave the container. Include the tilt forward and the tilt back; stop when the container is level again.", do: "Spoon tips and the spice falls into the pot.", dont: "Spoon is lifted but never tipped." },
  stir: { rule: "§2.5", body: "A utensil moves in a loop inside a container for at least one full turn.", do: "Spoon circles twice in the pot.", dont: "Spoon taps the rim once." },
  idle: { rule: "§1.3", body: "No hand is interacting with an object. Only use it for gaps longer than half a second.", do: "Hands rest on the counter.", dont: "A 0.2 s pause between two actions." },
};
