/**
 * Shared playground data for the Provenance and licence trail kit: one
 * licensed dataset, its consent versions, what was done to it, who opened it
 * and what goes in the evidence pack. Every company and person is made up.
 */
import type { AccessEntry, AccessPerson } from "@/library/access-ledger/types";
import type { EvidenceRecipient, EvidenceSection } from "@/library/evidence-pack/types";
import type { ConsentVersion, LicenceDetails, LicenceSupplier, LicenceTerm } from "@/library/licence-record/types";
import type { TrailStep } from "@/library/transformation-trail/types";

const face = (id: string) => `https://images.unsplash.com/${id}?w=96&h=96&fit=crop&crop=faces&q=70`;
const FRAME = "https://images.unsplash.com/photo-1556910103-1c02745aae4d";

/** "Today" for the sample, so server and browser agree. */
export const TODAY = "2026-12-22";

export const DATASET = {
  name: "Kitchen actions v4",
  meta: "10,412 clips, 86 hours, egocentric and fixed camera",
  thumbnail: `${FRAME}?w=240&h=180&fit=crop&q=70`,
};

export const SUPPLIER: LicenceSupplier = { name: "Hearthside Studios", place: "Lisbon, Portugal", verified: true };

export const LICENCE: LicenceDetails = {
  id: "HS-2026-0418-KA4",
  title: "Kitchen actions v4, training licence",
  validFrom: "2026-08-24",
  validUntil: "2028-08-23",
};

export const CONTRIBUTORS = 1248;

const terms = (t: Record<"train" | "public" | "likeness" | "resell" | "retain", Pick<LicenceTerm, "rule" | "detail" | "text">>): LicenceTerm[] => [
  { id: "train", label: "Train and tune models", clause: "4.1", ...t.train },
  { id: "retain", label: "Keep trained models after the term", clause: "9.3", ...t.retain },
  { id: "public", label: "Show clips in public", clause: "4.6", ...t.public },
  { id: "resell", label: "Pass on the raw footage", clause: "5.2", ...t.resell },
  { id: "likeness", label: "Recreate a person's face or voice", clause: "6.1", ...t.likeness },
];
const NO_RESALE: Pick<LicenceTerm, "rule" | "detail" | "text"> = { rule: "prohibited", text: "The Licensee shall not sell, sublicense or otherwise make the source footage available to any third party." };
const NO_LIKENESS: Pick<LicenceTerm, "rule" | "detail" | "text"> = { rule: "prohibited", text: "No output may be used to synthesise the face, voice or identifiable likeness of any Contributor." };

export const CONSENT_VERSIONS: ConsentVersion[] = [
  {
    id: "v2.0",
    label: "v2.0",
    date: "2025-03-11",
    note: "First wording for video. Covered research only, so commercial training was not possible.",
    signed: 1248,
    terms: terms({
      train: { rule: "limited", detail: "Research models only", text: "Footage may be used to train models for non-commercial research. Any commercial use needs a new consent." },
      retain: { rule: "prohibited", text: "Models trained on the footage shall be deleted when this licence ends." },
      public: { rule: "prohibited", text: "Footage shall not be shown outside the Licensee's organisation." },
      resell: NO_RESALE,
      likeness: NO_LIKENESS,
    }),
  },
  {
    id: "v3.0",
    label: "v3.0",
    date: "2025-11-04",
    note: "Opened commercial training. Everyone was asked again; 57 people chose not to sign.",
    signed: 1191,
    terms: terms({
      train: { rule: "allowed", text: "Footage may be used to train, tune and evaluate machine learning models for any lawful purpose." },
      retain: { rule: "limited", detail: "12 months after the end date", text: "Models trained during the term may be operated for twelve months after it ends." },
      public: { rule: "prohibited", text: "Footage shall not be shown outside the Licensee's organisation." },
      resell: NO_RESALE,
      likeness: NO_LIKENESS,
    }),
  },
  {
    id: "v3.2",
    label: "v3.2",
    date: "2026-08-17",
    note: "Trained models may now outlive the licence, and blurred clips may appear in papers and talks.",
    signed: 1131,
    terms: terms({
      train: { rule: "allowed", text: "Footage may be used to train, tune and evaluate machine learning models for any lawful purpose." },
      retain: { rule: "allowed", text: "Models trained during the term may be kept and operated after it ends. The footage itself shall be deleted within 30 days." },
      public: { rule: "limited", detail: "Papers and talks, faces blurred", text: "De-identified excerpts of up to ten seconds may be shown in publications, talks and product documentation." },
      resell: NO_RESALE,
      likeness: NO_LIKENESS,
    }),
  },
];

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

export const VIEWER: AccessPerson = { id: "priya", name: PRIYA.name, org: "Data operations", avatarUrl: PRIYA.avatarUrl };
const P: Record<string, AccessPerson> = {
  priya: VIEWER,
  tomas: { id: "tomas", name: "Tomás Reis", org: "Northwind Robotics", avatarUrl: face("photo-1507003211169-0a1dd7228f2d") },
  ines: { id: "ines", name: "Inês Duarte", org: "Marsh & Vale LLP", avatarUrl: face("photo-1573496359142-b8d87734a5a2") },
  train: { id: "train", name: "train-cluster-02", org: "Northwind Robotics", system: true },
  leo: { id: "leo", name: "Leo Brandt", org: "Northwind Robotics" },
};

const from = (ip: string, place: string) => [
  { label: "From", value: `${place}, ${ip}` },
];

export const ACCESS: AccessEntry[] = [
  { id: "a14", at: "2026-12-22T09:41:00Z", person: P.ines, action: "viewed", target: "Licence agreement", purpose: "Review before signing", details: [...from("203.0.113.24", "London"), { label: "Open for", value: "18 minutes" }] },
  { id: "a13", at: "2026-12-21T16:20:00Z", person: P.ines, action: "viewed", target: "Consent forms", amount: "40 sampled", purpose: "Review before signing", details: [...from("203.0.113.24", "London"), { label: "Names", value: "Blacked out" }] },
  { id: "a12", at: "2026-12-21T16:02:00Z", person: P.priya, action: "shared", target: "Evidence pack", amount: "38 pages", purpose: "Asked for by the buyer's lawyers", details: [...from("198.51.100.7", "Lisbon"), { label: "Shared with", value: "Marsh & Vale LLP" }] },
  { id: "a11", at: "2026-12-18T03:10:00Z", person: P.train, action: "downloaded", target: "Training split", amount: "8,330 clips", purpose: "Run grasp-large-07", details: [...from("192.0.2.88", "Frankfurt"), { label: "Allowed by", value: "Clause 4.1" }] },
  { id: "a10", at: "2026-12-17T14:55:00Z", person: P.leo, action: "denied", target: "Original footage", amount: "Before blurring", purpose: "Wanted to check a blur", details: [...from("192.0.2.15", "Munich"), { label: "Refused by", value: "Clause 6.1, originals stay with the supplier" }] },
  { id: "a9", at: "2026-12-17T14:51:00Z", person: P.leo, action: "viewed", target: "Clip samples", amount: "24 clips", purpose: "Quality spot check", details: from("192.0.2.15", "Munich") },
  { id: "a8", at: "2026-12-15T10:30:00Z", person: P.tomas, action: "viewed", target: "Transformation trail", purpose: "Audit preparation", details: from("192.0.2.12", "Munich") },
  { id: "a7", at: "2026-12-11T02:45:00Z", person: P.train, action: "downloaded", target: "Validation split", amount: "1,041 clips", purpose: "Run grasp-large-06", details: [...from("192.0.2.88", "Frankfurt"), { label: "Allowed by", value: "Clause 4.1" }] },
  { id: "a6", at: "2026-12-11T02:44:00Z", person: P.train, action: "downloaded", target: "Training split", amount: "8,330 clips", purpose: "Run grasp-large-06", details: [...from("192.0.2.88", "Frankfurt"), { label: "Allowed by", value: "Clause 4.1" }] },
  { id: "a5", at: "2026-12-10T13:12:00Z", person: P.tomas, action: "changed", target: "Access list", amount: "Added Leo Brandt", purpose: "New team member", details: from("192.0.2.12", "Munich") },
  { id: "a4", at: "2026-12-08T09:05:00Z", person: P.tomas, action: "exported", target: "Label file", amount: "72,884 labels", purpose: "Import to training store", details: from("192.0.2.12", "Munich") },
  { id: "a3", at: "2026-12-04T17:38:00Z", person: P.priya, action: "viewed", target: "Consent forms", amount: "12 opened", purpose: "Checking a withdrawal", details: from("198.51.100.7", "Lisbon") },
  { id: "a2", at: "2026-12-03T11:20:00Z", person: P.tomas, action: "viewed", target: "Clip samples", amount: "60 clips", purpose: "Trial before purchase", details: from("192.0.2.12", "Munich") },
  { id: "a1", at: "2026-12-02T08:15:00Z", person: P.priya, action: "changed", target: "Access list", amount: "Added Northwind Robotics", purpose: "Licence started", details: from("198.51.100.7", "Lisbon") },
];

export const LEDGER_FROM = "2026-12-01";

export const RECIPIENT: EvidenceRecipient = { name: "Inês Duarte", firm: "Marsh & Vale LLP" };
export const SIGNED_BY = "Priya Nair";

export const SECTIONS: EvidenceSection[] = [
  { id: "licence", title: "Licence and terms", description: "The signed agreement", pages: 12, required: true },
  { id: "consent", title: "Consent record", description: "Wording of each version, who signed", pages: 9 },
  { id: "trail", title: "Transformation trail", description: "7 steps with fingerprints", pages: 7 },
  { id: "access", title: "Access ledger", description: "Every view, download and refusal", pages: 6 },
  { id: "samples", title: "Sample frames", description: "Before and after blurring", pages: 3 },
];
