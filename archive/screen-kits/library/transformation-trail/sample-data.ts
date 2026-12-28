/**
 * Playground data for the Transformation trail: what was done to one licensed
 * dataset. Every company and person is made up.
 */
import type { TrailStep } from "@/library/transformation-trail/types";

const face = (id: string) => `https://images.unsplash.com/${id}?w=96&h=96&fit=crop&crop=faces&q=70`;
const FRAME = "https://images.unsplash.com/photo-1556910103-1c02745aae4d";

const PRIYA = { name: "Priya Nair", avatarUrl: face("photo-1534528741775-53994a69daeb") };
const AMARA = { name: "Amara Okafor", avatarUrl: face("photo-1544005313-94ddf0286df2") };
const KENJI = { name: "Kenji Watanabe", avatarUrl: face("photo-1500648767791-00dcc994a43e") };

export const STEPS: TrailStep[] = [
  {
    id: "capture",
    kind: "capture",
    title: "Filmed",
    summary: "Shot in 64 home kitchens around Lisbon and Porto on head-worn and fixed cameras.",
    actor: { name: "Hearthside crew" },
    tool: "capture-app 5.1",
    at: "2026-06-29T16:40:00Z",
    in: 12480,
    out: 12480,
    facts: [
      { label: "Homes", value: "64" },
      { label: "Footage", value: "103 hours" },
    ],
    hash: "7c1e…a904",
  },
  {
    id: "ingest",
    kind: "ingest",
    title: "Ingested",
    summary: "Copied from the supplier's bucket, checked against its file list and converted to one format.",
    actor: { name: "ingest-job", system: true },
    tool: "ingest 3.8",
    at: "2026-08-25T02:14:00Z",
    in: 12480,
    out: 12214,
    removed: [
      { reason: "File damaged", count: 188 },
      { reason: "Duplicate clip", count: 78 },
    ],
    facts: [{ label: "Format", value: "1080p, 30 fps" }],
    hash: "e02b…51fd",
    previousHash: "7c1e…a904",
  },
  {
    id: "consent",
    kind: "consent",
    title: "Matched to consent",
    summary: "Every person in every clip was matched to a signed form. A clip stays only if everyone in it signed the current version.",
    actor: AMARA,
    tool: "consent-match 1.4",
    at: "2026-08-31T10:05:00Z",
    in: 12214,
    out: 11306,
    removed: [
      { reason: "Someone hadn't signed v3.2", count: 864 },
      { reason: "Consent withdrawn", count: 44 },
    ],
    facts: [{ label: "People matched", value: "1,131" }],
    consent: "v3.2",
    hash: "43d8…0c7e",
    previousHash: "e02b…51fd",
  },
  {
    id: "deidentify",
    kind: "deidentify",
    title: "De-identified",
    summary: "Faces were blurred in every frame, and screens, letters and house numbers masked. Drag to compare.",
    actor: { name: "deid-job", system: true },
    tool: "facemask 2.4",
    at: "2026-09-04T21:30:00Z",
    in: 11306,
    out: 11306,
    facts: [
      { label: "Faces blurred", value: "31,870" },
      { label: "Screens and letters masked", value: "412" },
    ],
    compare: {
      imageUrl: `${FRAME}?w=1200&h=675&fit=crop&q=75`,
      alt: "Three people cooking in a home kitchen",
      masks: [
        { x: 0.39, y: 0.09, w: 0.115, h: 0.27, label: "face" },
        { x: 0.67, y: 0.27, w: 0.1, h: 0.22, label: "face" },
      ],
    },
    hash: "b6f1…92aa",
    previousHash: "43d8…0c7e",
  },
  {
    id: "annotate",
    kind: "annotate",
    title: "Annotated",
    summary: "Three people labelled each clip with five actions, following guideline 4.1.",
    actor: KENJI,
    tool: "guideline 4.1",
    at: "2026-10-19T15:22:00Z",
    in: 11306,
    out: 11306,
    facts: [
      { label: "Labels", value: "79,142" },
      { label: "Agreement", value: "81%" },
    ],
    hash: "1da5…e870",
    previousHash: "b6f1…92aa",
  },
  {
    id: "check",
    kind: "check",
    title: "Quality checked",
    summary: "Reviewers settled the disagreements and looked again for faces the blur had missed.",
    actor: PRIYA,
    at: "2026-11-12T11:48:00Z",
    in: 11306,
    out: 10412,
    removed: [
      { reason: "Labels never settled", count: 702 },
      { reason: "Face still visible", count: 192 },
    ],
    hash: "90c4…3b1f",
    previousHash: "1da5…e870",
  },
  {
    id: "package",
    kind: "package",
    title: "Packaged",
    summary: "Frozen as version 4. Any later change makes a new version with its own trail.",
    actor: { name: "release-job", system: true },
    tool: "release 2.0",
    at: "2026-11-16T09:00:00Z",
    in: 10412,
    out: 10412,
    facts: [{ label: "Size", value: "1.9 TB" }],
    hash: "f57e…6d20",
    previousHash: "90c4…3b1f",
  },
];

/** The same trail with one step edited after the fact: the check that follows it no longer links up. */
export const TAMPERED_STEPS: TrailStep[] = STEPS.map((s) => (s.id === "annotate" ? { ...s, hash: "5f03…77c1" } : s));
