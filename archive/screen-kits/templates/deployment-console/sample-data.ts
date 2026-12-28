/**
 * Shared playground data for the Deployment console kit: a hospital group
 * running five models, most of them inside its own walls. One has a new version
 * taking a tenth of the traffic, and it is failing on long notes. Every
 * organisation and figure is made up.
 */
import type { LogEntry } from "@/library/live-logs/types";
import type { PlacedModel, PlacementSite } from "@/library/model-placement/types";
import type { ModelVersion, TrafficShares } from "@/library/traffic-split/types";
import type { Attestation, EncryptionLayer } from "@/library/trust-check/types";

/** "Now" for the sample, so server and browser agree. */
export const NOW = "2026-12-22T14:32:00Z";
const START = Date.parse(NOW);

export const ORGANISATION = { name: "Northfield Hospitals", meta: "Five models in three places" };

export const SITES: PlacementSite[] = [
  { id: "leeds", name: "Leeds data centre", place: "Hall 2, rack 14", kind: "on-premises" },
  { id: "aws", name: "Your AWS account", place: "London, eu-west-2", kind: "your-cloud" },
  { id: "frankfurt", name: "Provider region", place: "Frankfurt, shared hardware", kind: "region", link: "Private link" },
];

export const MODELS: PlacedModel[] = [
  {
    id: "ward-notes",
    name: "Ward notes",
    siteId: "leeds",
    health: "slow",
    version: "v2.4 and v2.3",
    hardware: "4 × H100",
    copies: { ready: 5, total: 6 },
    p95Ms: 1900,
    trend: [420, 410, 430, 415, 440, 900, 1300, 1720, 1810, 1900],
    note: "v2.4 runs out of memory on long notes. One copy is restarting.",
  },
  {
    id: "triage",
    name: "Triage coding",
    siteId: "leeds",
    health: "healthy",
    version: "v1.9",
    hardware: "2 × H100",
    copies: { ready: 4, total: 4 },
    p95Ms: 210,
    trend: [220, 214, 218, 209, 212, 205, 211, 208, 213, 210],
    note: "Codes emergency visits. No change since 2 December.",
  },
  {
    id: "radiology",
    name: "Scan reader",
    siteId: "aws",
    health: "healthy",
    version: "v3.1",
    hardware: "4 × A100",
    copies: { ready: 3, total: 3 },
    p95Ms: 860,
    trend: [890, 905, 870, 880, 842, 861, 855, 870, 866, 860],
    note: "Drafts a first read of chest X-rays for a radiologist to check.",
  },
  {
    id: "letters",
    name: "Discharge letters",
    siteId: "aws",
    health: "healthy",
    version: "v1.2",
    hardware: "2 × L40S",
    copies: { ready: 2, total: 2 },
    p95Ms: 540,
    trend: [560, 548, 552, 530, 545, 538, 551, 544, 536, 540],
    note: "Writes the letter a patient takes home, for a doctor to sign.",
  },
  {
    id: "search",
    name: "Policy search",
    siteId: "frankfurt",
    health: "healthy",
    version: "v5.0",
    hardware: "Shared L4",
    copies: { ready: 2, total: 2 },
    p95Ms: 95,
    trend: [98, 97, 99, 94, 96, 95, 93, 97, 96, 95],
    note: "Searches public guidance only. No patient data leaves your walls.",
  },
];

/** The same model once the failing version has no traffic. */
export const WARD_NOTES_RECOVERED: PlacedModel = {
  ...MODELS[0],
  health: "healthy",
  version: "v2.3",
  copies: { ready: 6, total: 6 },
  p95Ms: 430,
  trend: [440, 900, 1300, 1720, 1810, 1900, 1200, 520, 440, 430],
  note: "Back on v2.3. All six copies are answering.",
};

export const VERSIONS: Record<string, ModelVersion[]> = {
  "ward-notes": [
    { id: "wn-24", label: "v2.4", note: "Longer notes, new tokenizer", deployed: "Today, 13:50", share: 10, errorRate: 3.8, p95Ms: 1900 },
    { id: "wn-23", label: "v2.3", note: "Tuned on 2026 ward notes", deployed: "18 Nov", share: 90, errorRate: 0.2, p95Ms: 430 },
    { id: "wn-22", label: "v2.2", note: "First version in Leeds", deployed: "2 Oct", share: 0 },
  ],
  triage: [
    { id: "tr-19", label: "v1.9", note: "Winter codes added", deployed: "2 Dec", share: 100, errorRate: 0.1, p95Ms: 210 },
    { id: "tr-18", label: "v1.8", note: "Fixes duplicate codes", deployed: "9 Sep", share: 0 },
  ],
  radiology: [
    { id: "ra-31", label: "v3.1", note: "Better on portable scans", deployed: "27 Nov", share: 100, errorRate: 0.3, p95Ms: 860 },
    { id: "ra-30", label: "v3.0", note: "New image encoder", deployed: "14 Aug", share: 0 },
  ],
  letters: [
    { id: "le-12", label: "v1.2", note: "Plainer wording", deployed: "11 Dec", share: 100, errorRate: 0.1, p95Ms: 540 },
    { id: "le-11", label: "v1.1", note: "Adds medication table", deployed: "30 Oct", share: 0 },
  ],
  search: [
    { id: "se-50", label: "v5.0", note: "Rebuilt index", deployed: "6 Dec", share: 100, errorRate: 0, p95Ms: 95 },
    { id: "se-49", label: "v4.9", note: "Weekly refresh", deployed: "29 Nov", share: 0 },
  ],
};
export const REQUESTS: Record<string, number> = { "ward-notes": 1840, triage: 620, radiology: 74, letters: 118, search: 960 };

const BUILDS: Record<string, string> = {
  "ward-notes": "9f3ac71e05b8d24f6e1ca7930d5be842f16a",
  triage: "42d9e07bc6135fa88e20b4d71c9f63ae05d7",
  radiology: "c50e8a3f7219bd64e6f0381ca95d7b42ec18",
  letters: "1b7f64d2ae930c58f4e7a16b0d82c93fe5a4",
  search: "e83c05a97d1f462bb0c6d5f2397ae841f07c",
};
export const attestationFor = (modelId: string, checkedAt = "2026-12-22T14:28:00Z"): Attestation => ({
  approved: BUILDS[modelId],
  running: BUILDS[modelId],
  checkedAt,
  validMinutes: 60,
  signedBy: modelId === "search" || modelId === "letters" ? "Intel TDX" : "Intel TDX and the GPU",
});
/** A machine that reports a different build. */
export const CHANGED_BUILD: Attestation = { ...attestationFor("ward-notes"), running: "5d08b6f3e92a47c1d07f36ae81c4b9205e7d" };

export const LAYERS: EncryptionLayer[] = [
  { id: "disk", label: "On disk", on: true, method: "AES-256", keyHolder: "You, in the Leeds vault", note: "Model weights and stored prompts. Nobody at the provider can read them." },
  { id: "network", label: "On the network", on: true, method: "TLS 1.3, both sides checked", keyHolder: "You, renewed every 30 days" },
  { id: "memory", label: "In memory", on: true, method: "Confidential computing", keyHolder: "The processor, never exported", note: "Prompts stay encrypted while the model reads them." },
];
export const layersFor = (modelId: string): EncryptionLayer[] =>
  modelId === "search"
    ? LAYERS.map((l) => (l.id === "memory" ? { ...l, on: false, method: "Not available on shared L4", keyHolder: "Nobody", note: "Fine for public guidance. Do not send patient data here." } : l))
    : LAYERS;

/* ----------------------------------- Logs ---------------------------------- */

const at = (secondsFromNow: number) => new Date(START + secondsFromNow * 1000).toISOString();
const WORK: Record<string, string[]> = {
  "ward-notes": ["Summarised note in 412 ms, 1,204 tokens", "Summarised note in 388 ms, 960 tokens", "Summarised note in 430 ms, 1,418 tokens", "Summarised handover in 520 ms, 2,066 tokens"],
  triage: ["Coded visit in 186 ms", "Coded visit in 201 ms", "Coded visit in 174 ms", "Coded 12 visits from the queue"],
  radiology: ["Read chest X-ray in 812 ms", "Read chest X-ray in 790 ms", "Read portable scan in 1,020 ms", "Sent draft read to the worklist"],
  letters: ["Drafted letter in 506 ms", "Drafted letter in 498 ms", "Drafted letter in 530 ms", "Letter signed and closed"],
  search: ["Answered search in 71 ms", "Answered search in 64 ms", "Answered search in 88 ms", "Index is 4 hours old"],
};
const OUT_OF_MEMORY = "Ran out of GPU memory on a long note";
const failure = (id: string, seconds: number, tokens: string, copy: string): LogEntry => ({
  id,
  at: at(seconds),
  level: "error",
  source: "v2.4",
  message: OUT_OF_MEMORY,
  fields: [
    { label: "Note length", value: `${tokens} tokens` },
    { label: "Memory needed", value: "83.1 GB of 80 GB" },
    { label: "Copy", value: copy },
    { label: "What happened next", value: "Sent again to v2.3, answered" },
  ],
});

/** Half an hour of lines, ending at NOW. */
export function logsFor(modelId: string): LogEntry[] {
  const [current, previous] = VERSIONS[modelId];
  const steady = current.share === 100 ? current : previous;
  const lines: LogEntry[] = Array.from({ length: 44 }, (_, i) => ({
    id: `${modelId}-${i}`,
    at: at(-1790 + i * 41 + ((i * 7) % 11)),
    level: "info",
    source: modelId === "ward-notes" && i % 9 === 4 ? "v2.4" : steady.label,
    message: WORK[modelId][(i * 5 + (i % 3)) % 4],
  }));
  if (modelId !== "ward-notes") return lines;
  return [
    ...lines,
    failure("oom-1", -1302, "28,410", "4"),
    failure("oom-2", -884, "30,122", "4"),
    failure("oom-3", -880, "30,122", "6"),
    failure("oom-4", -876, "30,122", "4"),
    failure("oom-5", -431, "31,077", "6"),
    failure("oom-6", -96, "29,650", "6"),
    failure("oom-7", -93, "29,650", "6"),
    { id: "slow-1", at: at(-870), level: "warning", source: "v2.4", message: "Answers are slower than 1.5 s", fields: [{ label: "Slowest 5%", value: "1.7 s" }, { label: "Limit", value: "1.5 s" }] },
    { id: "slow-2", at: at(-420), level: "warning", source: "v2.4", message: "Answers are slower than 1.5 s", fields: [{ label: "Slowest 5%", value: "1.9 s" }, { label: "Limit", value: "1.5 s" }] },
    { id: "restart-1", at: at(-88), level: "warning", source: "v2.4", message: "Copy 6 stopped answering and is restarting", fields: [{ label: "Machine", value: "leeds-gpu-07" }, { label: "Back in about", value: "4 min" }] },
  ].sort((a, b) => a.at.localeCompare(b.at)) as LogEntry[];
}

/** Stand-in for a log stream: the lines for step `n`, two seconds after the last. */
export function nextLines(modelId: string, n: number, shares?: TrafficShares): LogEntry[] {
  const versions = VERSIONS[modelId];
  const share = (v: ModelVersion) => shares?.[v.id] ?? v.share;
  const main = versions.reduce((a, b) => (share(b) > share(a) ? b : a));
  const seconds = n * 2;
  if (modelId === "ward-notes" && share(versions[0]) > 0 && n % 5 === 3) return [failure(`live-${n}`, seconds, "30,480", "5")];
  return [{ id: `live-${n}`, at: at(seconds), level: "info", source: main.label, message: WORK[modelId][(n * 3) % 4] }];
}
/** The line a change of traffic writes to the log. */
export const trafficLine = (n: number, message: string): LogEntry => ({
  id: `traffic-${n}`,
  at: at(n * 2 + 1),
  level: "info",
  source: "you",
  message,
});
