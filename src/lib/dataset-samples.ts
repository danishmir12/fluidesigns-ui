/**
 * Playground data for the Dataset table: nine datasets of a made-up team.
 * The people, calls, emails and orders are invented; the photos are from
 * Unsplash and the warehouse frames are from public/samples (CC BY 4.0).
 */
import type { Dataset, DatasetAction } from "@/library/dataset-table/types";
import { PEOPLE } from "@/lib/annotation-samples";

const [AMARA, KENJI, LUCIA] = PEOPLE.map(({ name, avatarUrl }) => ({ name, avatarUrl }));
const photo = (id: string, alt: string, label?: string) => ({ src: `https://images.unsplash.com/photo-${id}?w=400&h=250&fit=crop&q=70`, alt, label });
const frame = (name: string, label: string) => ({ src: `/samples/clips/${name}.jpg`, alt: "Two people in hard hats in a warehouse", label });

/** Speech-like peaks: words with short gaps. The same on the server and in the browser. */
function peaks(seed: number, count = 72) {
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
const call = (name: string, seconds: number, seed: number, label?: string) => ({ name, seconds, peaks: peaks(seed), label });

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
    sample: {
      type: "pictures",
      items: [
        photo("1556910103-1c02745aae4d", "Three people cooking in a kitchen", "Cook"),
        photo("1528712306091-ed0763094c98", "A hand stirring rice in a pan", "Stir"),
        photo("1507048331197-7d4ac70811cf", "Hands preparing lettuce among bowls of vegetables", "Prepare"),
        photo("1556909114-f6e7ad7d3136", "Two people adding food to a red pot", "Add to pot"),
        photo("1466637574441-749b8f19452f", "Vegetables, eggs and a knife on a board"),
      ],
    },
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
    sample: { type: "sound", items: [call("Call 1", 48, 5, "Charged twice"), call("Call 2", 213, 11, "Late delivery"), call("Call 3", 96, 29, "Change address"), call("Call 4", 154, 41)] },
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
    sample: {
      type: "pictures",
      items: [
        photo("1517732306149-e8f829eb588a", "A crowd walking over a zebra crossing"),
        photo("1449824913935-59a10b8d2000", "A wide city street with traffic lights"),
        photo("1519501025264-65ba15a82390", "Traffic on a city street at dusk"),
        photo("1473042904451-00171c69419d", "Light trails on a motorway into a city"),
      ],
    },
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
    sample: {
      type: "rows",
      columns: ["Email", "Label"],
      rows: [
        ["The kettle arrived with a crack down one side.", "Damaged"],
        ["I sent it back two weeks ago and heard nothing.", "Waiting"],
        ["You charged me for two, but I only ordered one.", "Wrong amount"],
        ["It works, I just don’t need it any more.", ""],
      ],
    },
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
    sample: { type: "pictures", items: [frame("4-6", "Turn"), frame("2-5", "Walk in"), frame("6-3", "Cross the line"), frame("8", "Walk through"), frame("11-2", "Empty")] },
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
    sample: {
      type: "rows",
      columns: ["Review", "Label"],
      rows: [
        ["Muy cómoda, la uso todos los días.", ""],
        ["Llegó tarde y con la caja abierta.", ""],
        ["Buena calidad por este precio.", ""],
      ],
    },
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
    sample: {
      type: "pictures",
      items: [
        photo("1542838132-92c53300491e", "Shelves of fresh vegetables", "Vegetables"),
        photo("1583258292688-d0213dc5a3a8", "Shelves of oranges and apples", "Fruit"),
        photo("1578916171728-46686eac8d58", "A long, bright supermarket aisle", "Packets"),
        photo("1601599561213-832382fd07ba", "Glass-door fridges in a supermarket", "Fridges"),
        photo("1604719312566-8912e9227c6a", "A supermarket aisle with a fridge at the end", "Packets"),
      ],
    },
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
    sample: {
      type: "rows",
      columns: ["Order", "Product", "Price", "Reason"],
      rows: [
        ["84120", "Kettle, 1.7 L", "$42.00", "Damaged"],
        ["84133", "Desk lamp", "$35.50", "Changed mind"],
        ["84151", "Wool blanket", "$78.00", "Wrong colour"],
        ["84160", "Bread knife", "$24.00", "Changed mind"],
        ["84177", "Oven glove", "$12.00", "Wrong size"],
      ],
    },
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
    sample: { type: "sound", items: [call("Call 1", 72, 53), call("Call 2", 131, 67), call("Call 3", 58, 83)] },
  },
];

export const DATASET_ACTIONS: DatasetAction[] = [
  { id: "duplicate", label: "Duplicate" },
  { id: "delete", label: "Delete", danger: true },
];
