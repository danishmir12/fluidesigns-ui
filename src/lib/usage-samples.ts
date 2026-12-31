/**
 * Playground data for Usage and cost: December in the made-up team that labels
 * data. Every figure comes from the one list of jobs below, so models, teams and
 * jobs always add up to the same total. The models are those of the Model catalog.
 */
import type { UsageDays, UsageEntry, UsageGroup, UsageLimit } from "@/library/usage-cost/types";
import { MODELS } from "@/lib/model-samples";

export const USAGE_START = "2026-12-01";
export const USAGE_DAYS = 31;
export const USAGE_LIMIT: UsageLimit = { dollars: 1500, stops: false };
/** The 28th is today. */
const PAST = 28;

/** Requests on a working day, and dollars for 1,000 of them. `busy` is a day with a lot more. */
const JOBS: { id: string; name: string; team: string; model: string; requests: number; each: number; busy?: [day: number, times: number] }[] = [
  { id: "sort", name: "Sorting refund emails", team: "Support", model: "harbour-small", requests: 9200, each: 0.49 },
  { id: "notes", name: "Notes from calls", team: "Support", model: "harbour-large", requests: 1450, each: 9.6 },
  { id: "suggest", name: "Suggesting labels", team: "Labelling", model: "harbour-large", requests: 1900, each: 6.4, busy: [18, 3.1] },
  { id: "second", name: "Second look at labels", team: "Labelling", model: "fern-2", requests: 1300, each: 5.2, busy: [18, 2.4] },
  { id: "contracts", name: "Reading contracts", team: "Legal", model: "fern-2", requests: 160, each: 42 },
  { id: "replies", name: "Drafting replies", team: "Support", model: "plume", requests: 1100, each: 4.8 },
  { id: "search", name: "Search in the help pages", team: "Website", model: "fern-2-mini", requests: 14800, each: 0.12 },
];

/** Looks random, but is always the same for a day and a job. */
const wobble = (day: number, job: number) => 0.86 + (((day * 37 + job * 53 + day * job * 11) % 29) / 29) * 0.28;
/** The 1st of December 2026 is a Tuesday. */
const weekend = (day: number) => [0, 6].includes((day + 1) % 7);

const DONE = JOBS.map((job, n) => {
  const requests = Array.from({ length: PAST }, (_, i) => {
    const day = i + 1;
    return Math.round(job.requests * wobble(day, n) * (weekend(day) ? 0.34 : 1) * (job.busy?.[0] === day ? job.busy[1] : 1) * (day === PAST ? 0.6 : 1));
  });
  return { ...job, days: { requests, cost: requests.map((r) => Math.round(r * job.each) / 1000) } };
});

const sum = (list: UsageDays[]): UsageDays => ({
  cost: list[0].cost.map((_, i) => Math.round(list.reduce((n, d) => n + d.cost[i], 0) * 1000) / 1000),
  requests: list[0].requests.map((_, i) => list.reduce((n, d) => n + d.requests[i], 0)),
});
const by = (key: "team" | "model", nameOf: (id: string) => Pick<UsageEntry, "name" | "logoUrl">): UsageEntry[] =>
  [...new Set(DONE.map((j) => j[key]))].map((id) => {
    const jobs = DONE.filter((j) => j[key] === id);
    return { id, ...nameOf(id), ...sum(jobs.map((j) => j.days)), parts: jobs.map((j) => ({ id: j.id, name: j.name, ...j.days })) };
  });
const modelOf = (id: string) => {
  const { name, logoUrl } = MODELS.find((m) => m.id === id)!;
  return { name, logoUrl };
};

export const USAGE_GROUPS: UsageGroup[] = [
  { id: "model", label: "Model", partsLabel: "Used for", entries: by("model", modelOf) },
  { id: "team", label: "Team", partsLabel: "Used for", entries: by("team", (name) => ({ name })) },
  { id: "job", label: "Job", partsLabel: "Model", entries: DONE.map((j) => ({ id: j.id, name: j.name, ...j.days, parts: [{ id: j.model, name: modelOf(j.model).name, ...j.days }] })) },
];
