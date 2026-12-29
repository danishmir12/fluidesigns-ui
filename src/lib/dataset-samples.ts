/**
 * Playground data for the Dataset table: nine datasets of a made-up team.
 * The people, calls, emails and orders are invented; the photos are from
 * Unsplash and the warehouse frames are from public/samples (CC BY 4.0).
 */
import type { Dataset, DatasetAction, DatasetPerson, DatasetTask } from "@/library/dataset-table/types";
import { PEOPLE } from "@/lib/annotation-samples";

export const DATASET_PEOPLE: DatasetPerson[] = PEOPLE.map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));
const [AMARA, KENJI, LUCIA] = DATASET_PEOPLE;
const photo = (id: string) => ({ type: "picture" as const, src: `https://images.unsplash.com/photo-${id}?w=200&h=125&fit=crop&q=70` });

const unlabelled = (count: number, assigneeId?: string): DatasetTask => ({ id: "label", count, about: "without a label", action: "Start labelling", assigneeId });
const disagreed = (count: number, assigneeId?: string): DatasetTask => ({ id: "settle", count, about: "people disagree on", action: "Review", assigneeId });
/** The label colours of the timelines, so the same label looks the same everywhere. */
const COLORS: Record<string, string> = { "Walk in": "#bce3f8", Turn: "#d8cbfb", "Cross the line": "#fae08a", "Walk through": "#c1e7bb", Empty: "#e4e5e9" };
const used = (counts: Record<string, number>) => Object.entries(counts).map(([name, count]) => ({ name, count, ...(COLORS[name] && { color: COLORS[name] }) }));

/** Speech-like peaks: words with short gaps. The same on the server and in the browser. */
function peaks(seed: number, count = 18) {
  let s = seed * 7919;
  const random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  let left = 0;
  let loud = 0;
  return Array.from({ length: count }, () => {
    if (left-- <= 0) {
      left = 2 + Math.floor(random() * 6);
      loud = random() < 0.24 ? 0.08 : 0.45 + random() * 0.55;
    }
    return Math.round(loud * (0.45 + random() * 0.55) * 100) / 100;
  });
}

export const DATASETS: Dataset[] = [
  {
    id: "ds_home_kitchens",
    name: "Home kitchens",
    kind: "Video",
    count: 10412,
    unit: ["clip", "clips"],
    labelled: 8537,
    updatedAt: "2026-12-28T16:20:00Z",
    updatedBy: AMARA,
    description: "People cooking at home, filmed on fixed cameras.",
    preview: photo("1556910103-1c02745aae4d"),
    tasks: [unlabelled(1875, KENJI.id), disagreed(212)],
    labels: used({ Stir: 2764, Prepare: 2391, Cook: 1978, "Add to pot": 1217, "Wash up": 187 }),
  },
  {
    id: "ds_support_calls",
    name: "Support calls, autumn",
    kind: "Calls",
    count: 3960,
    unit: ["call", "calls"],
    labelled: 2534,
    updatedAt: "2026-12-28T11:05:00Z",
    updatedBy: KENJI,
    description: "Billing and delivery questions, both sides of the call.",
    preview: { type: "sound", peaks: peaks(5) },
    tasks: [unlabelled(1426, LUCIA.id), disagreed(88, AMARA.id)],
    labels: used({ "Late delivery": 962, "Charged twice": 741, "Change address": 498, "Cancel order": 333 }),
  },
  {
    id: "ds_street_crossings",
    name: "Street crossings",
    kind: "Photos",
    count: 18300,
    unit: ["photo", "photos"],
    labelled: 0,
    importing: 0.46,
    updatedAt: "2026-12-27T09:40:00Z",
    updatedBy: LUCIA,
    description: "Busy junctions, for spotting people and vehicles.",
    preview: photo("1517732306149-e8f829eb588a"),
  },
  {
    id: "ds_refund_emails",
    name: "Refund emails",
    kind: "Text",
    count: 6204,
    unit: ["email", "emails"],
    labelled: 2295,
    updatedAt: "2026-12-22T14:12:00Z",
    updatedBy: AMARA,
    description: "What customers wrote when they asked for their money back.",
    preview: { type: "text", text: "The kettle arrived with a crack down one side. I sent it back two weeks ago and heard nothing." },
    tasks: [unlabelled(3909), disagreed(140, AMARA.id)],
    labels: used({ Damaged: 1012, Waiting: 684, "Wrong amount": 417, "Changed mind": 182 }),
  },
  {
    id: "ds_warehouse_floor",
    name: "Warehouse floor",
    kind: "Video",
    count: 1284,
    unit: ["clip", "clips"],
    labelled: 1284,
    updatedAt: "2026-12-19T08:30:00Z",
    updatedBy: KENJI,
    description: "One camera over a marked walkway, for safety checks.",
    preview: { type: "picture", src: "/samples/clips/4-6.jpg" },
    labels: used({ "Walk through": 611, Empty: 342, Turn: 187, "Walk in": 97, "Cross the line": 47 }),
  },
  {
    id: "ds_reviews_es",
    name: "Reviews in Spanish",
    kind: "Text",
    count: 14870,
    unit: ["review", "reviews"],
    labelled: 0,
    problem: "Row 4,112 has no review text. Fix the file, then try again.",
    updatedAt: "2026-12-18T17:55:00Z",
    updatedBy: LUCIA,
    preview: { type: "text", text: "Muy cómoda, la uso todos los días. Llegó tarde y con la caja abierta. Buena calidad por este precio." },
  },
  {
    id: "ds_shop_shelves",
    name: "Shop shelves",
    kind: "Photos",
    count: 28450,
    unit: ["photo", "photos"],
    labelled: 27881,
    updatedAt: "2026-12-11T13:25:00Z",
    updatedBy: AMARA,
    description: "Supermarket aisles, for finding gaps on the shelf.",
    preview: photo("1542838132-92c53300491e"),
    tasks: [unlabelled(569, AMARA.id)],
    labels: used({ Packets: 11940, Vegetables: 7206, Fruit: 5315, Fridges: 3420 }),
  },
  {
    id: "ds_returns",
    name: "Returned orders",
    kind: "Tables",
    count: 52118,
    unit: ["row", "rows"],
    labelled: 52118,
    updatedAt: "2026-12-03T10:00:00Z",
    updatedBy: KENJI,
    description: "Every return since January, with the reason given.",
    preview: {
      type: "rows",
      rows: [
        ["84120", "Kettle, 1.7 L", "$42.00"],
        ["84133", "Desk lamp", "$35.50"],
        ["84151", "Wool blanket", "$78.00"],
        ["84160", "Bread knife", "$24.00"],
        ["84177", "Oven glove", "$12.00"],
      ],
    },
    labels: used({ "Changed mind": 19204, "Wrong size": 14877, Damaged: 10630, "Wrong colour": 7407 }),
  },
  {
    id: "ds_clinic_bookings",
    name: "Clinic bookings",
    kind: "Calls",
    count: 812,
    unit: ["call", "calls"],
    labelled: 0,
    updatedAt: "2026-11-26T15:45:00Z",
    updatedBy: LUCIA,
    description: "People booking and moving appointments by phone.",
    preview: { type: "sound", peaks: peaks(53) },
  },
];

export const DATASET_ACTIONS: DatasetAction[] = [
  { id: "duplicate", label: "Duplicate" },
  { id: "delete", label: "Delete", danger: true },
];
