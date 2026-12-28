/**
 * Playground data for the Transformation trail: what was done to one licensed
 * dataset. Every company and person is made up.
 */
import type { TrailPicture, TrailStep } from "@/library/transformation-trail/types";

const face = (id: string) => `https://images.unsplash.com/${id}?w=96&h=96&fit=crop&crop=faces&q=70`;

/** One clip out of the 12,480, as it looked after each step. */
const CLIP: TrailPicture = { src: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1200&h=675&fit=crop&q=75", alt: "Three people cooking in a home kitchen" };
const FACES = [
  { x: 0.385, y: 0.08, w: 0.125, h: 0.28 },
  { x: 0.665, y: 0.25, w: 0.11, h: 0.25 },
];
const SIGNED = [
  { x: 0.115, y: 0.21, w: 0.185, h: 0.55, label: "Signed" },
  { x: 0.31, y: 0.03, w: 0.21, h: 0.74, label: "Signed" },
  { x: 0.585, y: 0.2, w: 0.32, h: 0.68, label: "Signed" },
];
const LABELS = [
  { x: 0.085, y: 0.73, w: 0.2, h: 0.16, label: "Pan" },
  { x: 0.375, y: 0.67, w: 0.19, h: 0.09, label: "Stir" },
  { x: 0.682, y: 0.75, w: 0.112, h: 0.21, label: "Jars" },
];

const PRIYA = { name: "Priya Nair", avatarUrl: face("photo-1534528741775-53994a69daeb") };
const AMARA = { name: "Amara Okafor", avatarUrl: face("photo-1544005313-94ddf0286df2") };
const KENJI = { name: "Kenji Watanabe", avatarUrl: face("photo-1500648767791-00dcc994a43e") };

export const STEPS: TrailStep[] = [
  {
    id: "capture",
    title: "Filmed",
    summary: "Shot in 64 home kitchens around Lisbon and Porto on head-worn and fixed cameras.",
    by: { name: "Hearthside crew" },
    tool: "capture-app 5.1",
    at: "2026-06-29T16:40:00Z",
    in: 12480,
    out: 12480,
    facts: [
      { label: "Homes", value: "64" },
      { label: "Footage", value: "103 hours" },
    ],
    picture: CLIP,
    hash: "7c1e…a904",
  },
  {
    id: "ingest",
    title: "Ingested",
    summary: "Copied from the supplier's bucket, checked against its file list and converted to one format.",
    by: { name: "Automatic" },
    tool: "ingest 3.8",
    at: "2026-08-25T02:14:00Z",
    in: 12480,
    out: 12214,
    removed: [
      { reason: "File damaged", count: 188 },
      { reason: "Duplicate clip", count: 78 },
    ],
    facts: [{ label: "Format", value: "1080p, 30 fps" }],
    picture: CLIP,
    hash: "e02b…51fd",
    previousHash: "7c1e…a904",
  },
  {
    id: "consent",
    title: "Matched to consent",
    summary: "Every person in every clip was matched to a signed form. A clip stays only if everyone in it signed the current version.",
    by: AMARA,
    tool: "consent-match 1.4",
    at: "2026-08-31T10:05:00Z",
    in: 12214,
    out: 11306,
    removed: [
      { reason: "Someone hadn't signed v3.2", count: 864 },
      { reason: "Consent withdrawn", count: 44 },
    ],
    facts: [{ label: "People matched", value: "1,131" }],
    picture: { ...CLIP, marks: SIGNED },
    hash: "43d8…0c7e",
    previousHash: "e02b…51fd",
  },
  {
    id: "deidentify",
    title: "De-identified",
    summary: "Faces were blurred in every frame, and screens, letters and house numbers masked.",
    by: { name: "Automatic" },
    tool: "facemask 2.4",
    at: "2026-09-04T21:30:00Z",
    in: 11306,
    out: 11306,
    facts: [
      { label: "Faces blurred", value: "31,870" },
      { label: "Screens and letters masked", value: "412" },
    ],
    picture: { ...CLIP, hidden: FACES, compare: true },
    hash: "b6f1…92aa",
    previousHash: "43d8…0c7e",
  },
  {
    id: "annotate",
    title: "Annotated",
    summary: "Three people labelled each clip with five actions, following guideline 4.1.",
    by: KENJI,
    tool: "guideline 4.1",
    at: "2026-10-19T15:22:00Z",
    in: 11306,
    out: 11306,
    facts: [
      { label: "Labels", value: "79,142" },
      { label: "Agreement", value: "81%" },
    ],
    picture: { ...CLIP, hidden: FACES, marks: LABELS },
    hash: "1da5…e870",
    previousHash: "b6f1…92aa",
  },
  {
    id: "check",
    title: "Quality checked",
    summary: "Reviewers settled the disagreements and looked again for faces the blur had missed.",
    by: PRIYA,
    at: "2026-11-12T11:48:00Z",
    in: 11306,
    out: 10412,
    removed: [
      { reason: "Labels never settled", count: 702 },
      { reason: "Face still visible", count: 192 },
    ],
    picture: { ...CLIP, hidden: FACES, marks: LABELS },
    hash: "90c4…3b1f",
    previousHash: "1da5…e870",
  },
  {
    id: "package",
    title: "Packaged",
    summary: "Frozen as version 4. Any later change makes a new version with its own trail.",
    by: { name: "Automatic" },
    tool: "release 2.0",
    at: "2026-11-16T09:00:00Z",
    in: 10412,
    out: 10412,
    facts: [{ label: "Size", value: "1.9 TB" }],
    picture: { ...CLIP, hidden: FACES, marks: LABELS },
    hash: "f57e…6d20",
    previousHash: "90c4…3b1f",
  },
];

/** The same trail with one step edited after the fact: the check that follows it no longer links up. */
export const TAMPERED_STEPS: TrailStep[] = STEPS.map((s) => (s.id === "annotate" ? { ...s, hash: "5f03…77c1" } : s));
