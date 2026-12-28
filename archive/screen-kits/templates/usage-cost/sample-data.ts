/**
 * Shared playground data for the Usage and cost kit: one company's AI spend
 * for December, up to the 22nd. Every figure comes from the SOURCES table
 * below, so the splits by model, team and feature always add up to the same
 * total. The company, the models and the prices are made up.
 */
import type { CostGroup, CostItem } from "@/library/cost-breakdown/types";
import type { AlertChannel, AlertPoint, SpendAlert } from "@/library/spend-alerts/types";
import { forecastSpend } from "@/library/spend-forecast/spend-forecast";
import type { SpendDay } from "@/library/spend-forecast/types";
import type { SpendGroup } from "@/library/spend-limit/types";

export const COMPANY = "Northwind Robotics";
export const PERIOD = "1 to 22 December";
export const PERIOD_END = "2026-12-31";
export const LIMIT = 20000;

const DATES = Array.from({ length: 22 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
/** How busy each day was; the low ones are weekends. */
const RHYTHM = [0.92, 0.98, 1.01, 0.95, 0.29, 0.24, 1.03, 1.06, 1.1, 1.02, 1.0, 0.31, 0.25, 1.08, 1.12, 1.05, 1.04, 0.99, 0.32, 0.26, 1.02, 0.97];

interface Source {
  model: string;
  feature: string;
  /** Spend on an ordinary weekday. */
  day: number;
  /** Requests for each dollar spent. */
  perDollar: number;
  /** Spend over the same days in November, against December. */
  november: number;
  /** Runs all the time, so weekends cost the same. */
  steady?: boolean;
  /** Extra spend on single days. */
  extra?: Record<string, number>;
}

const SPIKE = "2026-12-16";
const SOURCES: Source[] = [
  { model: "large", feature: "planner", day: 262, perDollar: 4.4, november: 0.62, extra: { [SPIKE]: 1180, "2026-12-17": 160 } },
  { model: "large", feature: "assistant", day: 148, perDollar: 5.6, november: 0.94 },
  { model: "small", feature: "assistant", day: 46, perDollar: 190, november: 1.02 },
  { model: "small", feature: "search", day: 58, perDollar: 240, november: 0.97 },
  { model: "voice", feature: "calls", day: 131, perDollar: 13, november: 1.12 },
  { model: "embed", feature: "search", day: 33, perDollar: 420, november: 0.9 },
  { model: "vision", feature: "grasp", day: 64, perDollar: 22, november: 1, steady: true },
];

const MODELS = [
  { id: "large", name: "atlas-4-large", hint: "Plans and long answers" },
  { id: "voice", name: "sonar-voice-2", hint: "Speech to text" },
  { id: "vision", name: "grasp-vision-7", hint: "On your own GPUs" },
  { id: "small", name: "atlas-4-small", hint: "Short answers and routing" },
  { id: "embed", name: "embed-3", hint: "Search index" },
];
const FEATURES = [
  { id: "planner", name: "Task planner", hint: "Robot autonomy" },
  { id: "assistant", name: "Fleet assistant", hint: "Field operations" },
  { id: "calls", name: "Call summaries", hint: "Customer support" },
  { id: "grasp", name: "Grasp detection", hint: "Robot autonomy" },
  { id: "search", name: "Manual search", hint: "Customer support" },
];
const TEAMS = [
  { id: "autonomy", name: "Robot autonomy", hint: "Task planner, grasp detection", features: ["planner", "grasp"], limit: 9000 },
  { id: "field", name: "Field operations", hint: "Fleet assistant", features: ["assistant"], limit: 5000 },
  { id: "support", name: "Customer support", hint: "Call summaries, manual search", features: ["calls", "search"], limit: 6000 },
];

const spendOn = (s: Source, i: number) => Math.round(s.day * (s.steady ? 1 : RHYTHM[i])) + (s.extra?.[DATES[i]] ?? 0);
const total = (list: Source[]) => list.reduce((a, s) => a + DATES.reduce((b, _, i) => b + spendOn(s, i), 0), 0);

const item = (id: string, name: string, hint: string, list: Source[], parts: { name: string; list: Source[] }[]): CostItem => ({
  id,
  name,
  hint,
  cost: total(list),
  requests: Math.round(list.reduce((a, s) => a + total([s]) * s.perDollar, 0)),
  previous: Math.round(list.reduce((a, s) => a + total([s]) * s.november, 0)),
  parts: parts.filter((p) => p.list.length).map((p) => ({ label: p.name, cost: total(p.list) })),
});
const byModel = (list: Source[]) => MODELS.map((m) => ({ name: m.name, list: list.filter((s) => s.model === m.id) }));
const byFeature = (list: Source[]) => FEATURES.map((f) => ({ name: f.name, list: list.filter((s) => s.feature === f.id) }));

/** Which sources belong to an item of a split. */
const sourcesOf = (groupId: string, id: string) =>
  SOURCES.filter((s) => (groupId === "model" ? s.model === id : groupId === "feature" ? s.feature === id : TEAMS.find((t) => t.id === id)?.features.includes(s.feature)));

export const COSTS: CostGroup[] = [
  { id: "model", label: "Model", items: MODELS.map((m) => item(m.id, m.name, m.hint, sourcesOf("model", m.id), byFeature(sourcesOf("model", m.id)))) },
  { id: "team", label: "Team", items: TEAMS.map((t) => item(t.id, t.name, t.hint, sourcesOf("team", t.id), byModel(sourcesOf("team", t.id)))) },
  { id: "feature", label: "Feature", items: FEATURES.map((f) => item(f.id, f.name, f.hint, sourcesOf("feature", f.id), byModel(sourcesOf("feature", f.id)))) },
];

const daysOf = (list: Source[]): SpendDay[] =>
  DATES.map((date, i) => ({
    date,
    amount: list.reduce((a, s) => a + spendOn(s, i), 0),
    ...(date === SPIKE && list.some((s) => s.extra) ? { note: "Task planner retried one failed step 1,900 times overnight." } : {}),
  }));

/** Spend per day, for everything or for one item of a split. */
export const DAYS = daysOf(SOURCES);
export const daysFor = (groupId: string, id: string) => daysOf(sourcesOf(groupId, id));

/** November, day by day. */
export const NOVEMBER = [288, 694, 742, 728, 750, 676, 262, 251, 707, 731, 748, 690, 702, 270, 249, 736, 725, 760, 742, 711, 281, 266, 749, 772, 758, 640, 655, 259, 247, 744];

export const SPENT = DAYS.reduce((a, d) => a + d.amount, 0);
export const FORECAST = forecastSpend(DAYS, PERIOD_END);

export const TEAM_LIMITS: SpendGroup[] = TEAMS.map((t) => ({ id: t.id, name: t.name, spent: total(sourcesOf("team", t.id)), limit: t.limit }));

export const CHANNELS: AlertChannel[] = [
  { id: "email", label: "Email" },
  { id: "slack", label: "#ai-spend" },
  { id: "page", label: "On call" },
];

export const POINTS: AlertPoint[] = [
  { id: "point-1", percent: 50, channels: ["email"] },
  { id: "point-2", percent: 80, channels: ["email", "slack"] },
  { id: "point-3", percent: 95, channels: ["email", "slack", "page"] },
];

/** The item of a split each alert is about. */
export const ALERT_ABOUT: Record<string, { groupId: string; id: string; name: string }> = {
  retry: { groupId: "feature", id: "planner", name: "Task planner" },
  team: { groupId: "team", id: "autonomy", name: "Robot autonomy" },
};

export const ALERTS: SpendAlert[] = [
  { id: "retry", date: SPIKE, level: "urgent", title: "Task planner cost 5 times its usual day", detail: "One failed step was retried 1,900 times overnight.", actionLabel: "See its spend" },
  { id: "team", date: "2026-12-22", level: "watch", title: "Robot autonomy passed 80% of its limit", detail: "Nine days are left in the month.", actionLabel: "See its spend" },
];
