/**
 * Shared playground data for the Agent run kit: an agent moving three
 * containers off a delayed ship. Every company, ship and person is made up.
 */
import type { RunParty } from "@/library/run-controls/types";
import type { RunStepKind } from "@/library/run-steps/types";
import type { StepReason } from "@/library/step-reasoning/types";

export const AGENT: RunParty = { name: "Skipper" };
export const PERSON: RunParty = {
  name: "Mara Lindqvist",
  avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=96&h=96&fit=crop&crop=faces&q=70",
};

export const TASK = {
  title: "Move three containers off a delayed ship",
  meta: "Rotterdam to New York, $86,400 of goods",
  reference: "Run 2291, 22 Dec 2026",
  byHand: "About 50 min by hand",
};

export const LIMIT = 1;

export interface PlannedCall {
  tool: string;
  asked: string;
  got: string;
  seconds: number;
  failed?: boolean;
}
/** One step as the agent would run it from start to finish. */
export interface PlannedStep {
  id: string;
  kind: RunStepKind;
  title: string;
  /** Title once it has happened. */
  doneTitle?: string;
  reason: string;
  cost: number;
  calls: PlannedCall[];
}

/** Where the containers can go. */
export const SAILINGS = {
  northline: { label: "Northline, 27 December", short: "Northline", arrives: "6 January", detail: "Arrives 6 January, $1,240 more", verdict: "Everyone gets their goods on time." },
  blue: { label: "Blue Passage, 24 December", short: "Blue Passage", arrives: "2 January", detail: "Arrives 2 January, $3,980 more", verdict: "Four days sooner, but no customer needs it that early." },
  stay: { label: "Stay on MV Aurelia", short: "MV Aurelia", arrives: "12 January", detail: "Arrives 12 January, nothing to pay now", verdict: "Oakline would be three days late, which costs $4,300." },
} as const;
export type SailingId = keyof typeof SAILINGS;

export const CONTAINERS = [
  { id: "OAKU 418 203", customer: "Oakline Furniture" },
  { id: "BRTU 990 117", customer: "Brightwell Toys" },
  { id: "PJDU 305 662", customer: "Petit Jardin" },
];

export function planFor(pick: SailingId): PlannedStep[] {
  const to = SAILINGS[pick];
  return [
    {
      id: "notice",
      kind: "read",
      title: "Read the delay notice",
      reason: "It names the ship, not our containers.",
      cost: 0.01,
      calls: [{ tool: "Mailbox", asked: "Latest notice from Calder Sea", got: "MV Aurelia now leaves on 2 January, nine days late", seconds: 6 }],
    },
    {
      id: "containers",
      kind: "search",
      title: "Found our containers on that ship",
      reason: "Only these three need to move.",
      cost: 0.02,
      calls: [{ tool: "Order system", asked: "Open shipments on MV Aurelia", got: "3 containers, $86,400 of goods", seconds: 11 }],
    },
    {
      id: "promises",
      kind: "read",
      title: "Checked what we promised customers",
      reason: "The dates decide how fast the new ship must be.",
      cost: 0.06,
      calls: [
        { tool: "Contracts", asked: "Delivery terms for all three", got: "Oakline by 9 January, Brightwell by 12 January", seconds: 13 },
        { tool: "Contracts", asked: "Any fixed date for Petit Jardin", got: "None. They ask for a week's notice", seconds: 6 },
      ],
    },
    {
      id: "compare",
      kind: "compare",
      title: "Compared other sailings",
      reason: "Two carriers have space before the new year.",
      cost: 0.11,
      calls: [
        { tool: "Northline", asked: "Space for 3 before 31 December", got: "27 December, $1,240 more", seconds: 12 },
        { tool: "Blue Passage", asked: "Space for 3 before 31 December", got: "No answer after 20 seconds", seconds: 20, failed: true },
        { tool: "Blue Passage", asked: "The same, through their rates page", got: "24 December, $3,980 more", seconds: 16 },
      ],
    },
    {
      id: "choose",
      kind: "think",
      title: `Chose ${to.short}`,
      reason: { northline: "It's the cheapest one that keeps every promise.", blue: "It gets there first, at a higher price.", stay: "Nothing to pay now, but Oakline will be late." }[pick],
      cost: 0.19,
      calls: [
        { tool: "Cost sheet", asked: "Northline, with any late fees", got: "$1,240. Nobody is late", seconds: 3 },
        { tool: "Cost sheet", asked: "Blue Passage, with any late fees", got: "$3,980. Nobody is late", seconds: 3 },
        { tool: "Cost sheet", asked: "Staying on MV Aurelia, with any late fees", got: "$4,300. Oakline is late", seconds: 3 },
      ],
    },
    {
      id: "book",
      kind: "write",
      title: pick === "stay" ? "Confirm the space on MV Aurelia" : `Book ${to.short}`,
      doneTitle: pick === "stay" ? "Confirmed the space on MV Aurelia" : `Booked ${to.short}`,
      reason: "One container at a time, so a mistake stays small.",
      cost: 0.08,
      calls: CONTAINERS.map((c, i) => ({ tool: pick === "stay" ? "Calder Sea" : to.short, asked: `Book ${c.id} for ${c.customer}`, got: `Confirmed, arrives ${to.arrives}`, seconds: 11 + i })),
    },
    {
      id: "tell",
      kind: "message",
      title: "Tell the customers",
      doneTitle: "Told the customers",
      reason: "Only after the bookings are confirmed.",
      cost: 0.09,
      calls: CONTAINERS.map((c) => ({ tool: "Mailbox", asked: `New date for ${c.customer}`, got: "Sent", seconds: 5 })),
    },
    {
      id: "dates",
      kind: "write",
      title: "Update the delivery dates",
      doneTitle: "Updated the delivery dates",
      reason: "So the warehouse plans for the right week.",
      cost: 0.02,
      calls: [{ tool: "Order system", asked: `Set arrival to ${to.arrives}`, got: "3 orders updated", seconds: 7 }],
    },
  ];
}

export const secondsOf = (s: PlannedStep) => s.calls.reduce((a, c) => a + c.seconds, 0);

export const titleOf = (s: PlannedStep, done: boolean) => (done ? (s.doneTitle ?? s.title) : s.title);

/** The agent's reasoning for each step. `pickedBy` is set once a person has changed the sailing; `done` is how many steps have finished. */
export function reasonsFor(pick: SailingId, pickedBy?: string, done = 5): StepReason[] {
  const plan = planFor(pick);
  const step = (id: string) => {
    const i = plan.findIndex((s) => s.id === id);
    return titleOf(plan[i], i < done);
  };
  const to = SAILINGS[pick];
  return [
    {
      id: "notice",
      step: step("notice"),
      because: ["The notice says ", { text: "MV Aurelia leaves nine days late", source: "notice" }, ". It doesn't list containers, so I looked for ours next."],
      sources: [{ id: "notice", name: "Calder Sea, email of 22 December", quote: "MV Aurelia is delayed by engine repairs. New departure from Rotterdam: 2 January." }],
    },
    {
      id: "containers",
      step: step("containers"),
      because: ["We have ", { text: "three containers on the ship", source: "orders" }, ". The other December orders sail with someone else."],
      sources: [{ id: "orders", name: "Order system, open shipments", quote: "MV Aurelia, 24 Dec: OAKU 418 203, BRTU 990 117, PJDU 305 662" }],
    },
    {
      id: "promises",
      step: step("promises"),
      because: ["Oakline is the tight one. If its goods land after 9 January, we owe them ", { text: "10% of the order", source: "oakline" }, "."],
      sources: [{ id: "oakline", name: "Oakline contract, page 4", quote: "Goods delivered after 9 January 2027 are subject to a reduction of 10% of the order value." }],
      unsure: "Petit Jardin has no date in its contract. I assumed the end of January is fine.",
    },
    {
      id: "compare",
      step: step("compare"),
      because: ["Blue Passage didn't answer the first time, so I used ", { text: "their public rates page", source: "rates" }, ". The price there can change until we book."],
      sources: [{ id: "rates", name: "Blue Passage rates page", quote: "24 Dec, Rotterdam to New York, 3 x 40 ft. Rates are confirmed on booking." }],
    },
    {
      id: "choose",
      step: step("choose"),
      because: pickedBy
        ? [`${pickedBy.split(" ")[0]} chose ${to.short}. I'd picked Northline because Oakline needs its goods `, { text: "by 9 January", source: "oakline" }, "."]
        : ["Oakline needs its goods ", { text: "by 9 January", source: "oakline" }, ". Northline is the cheapest sailing that makes it, with three days to spare for customs."],
      sources: [{ id: "oakline", name: "Oakline contract, page 4", quote: "Goods delivered after 9 January 2027 are subject to a reduction of 10% of the order value." }],
      options: (Object.keys(SAILINGS) as SailingId[]).map((id) => ({ id, label: SAILINGS[id].label, detail: SAILINGS[id].detail, verdict: SAILINGS[id].verdict })),
      pickedId: pick,
      pickedBy: pickedBy?.split(" ")[0],
      unsure: "Customs in New York usually takes two or three days, but five isn't unheard of.",
    },
    { id: "book", step: step("book"), because: ["I'll book one container, check the confirmation, then do the next. If one fails, the others are safe."] },
    {
      id: "tell",
      step: step("tell"),
      because: ["Each customer gets their own date. Petit Jardin asked for ", { text: "a week's notice", source: "petit" }, ", and this gives them two."],
      sources: [{ id: "petit", name: "Petit Jardin contract, page 2", quote: "The supplier gives at least seven days' notice of any new delivery date." }],
    },
    { id: "dates", step: step("dates"), because: ["The warehouse plans from the order system, so the new date has to be there before Friday's rota."] },
  ];
}
