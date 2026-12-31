/** Playground data for the Document review grid: six supplier contracts of a made-up homeware shop. Every company and every sentence is invented. */
import type { GridAnswer, GridDocument, GridQuestion } from "@/library/document-review-grid/types";

export const REVIEW_NOW = "2026-12-28T17:05:00Z";

export const REVIEW_QUESTIONS: GridQuestion[] = [
  { id: "ends", label: "Ends on", ask: "When does it end?" },
  { id: "notice", label: "Notice", ask: "How long before that do we have to cancel?" },
  { id: "pay", label: "Pay within", ask: "How many days do we have to pay?" },
  { id: "late", label: "If late", ask: "What do we get when a delivery is late?" },
  { id: "liable", label: "Liable for", ask: "What is the most they would ever owe us?" },
];

const a = (text: string | null, page?: number, quote?: string, more: Partial<GridAnswer> & { before_?: string; after_?: string } = {}): GridAnswer => {
  const { before_, after_, ...rest } = more;
  return { text, ...(page && quote ? { quote: { page, text: quote, ...(before_ ? { before: before_ } : {}), ...(after_ ? { after: after_ } : {}) } } : {}), ...rest };
};

export const REVIEW_DOCUMENTS: GridDocument[] = [
  {
    id: "brightwell",
    name: "Brightwell Kettles",
    pages: 18,
    answers: {
      ends: a("31 Mar 2027", 2, "It ends on 31 March 2027", { before_: "This agreement starts on 1 April 2025.", after_: "unless both parties extend it in writing." }),
      notice: a("90 days", 14, "gives notice at least ninety (90) days before the end date.", {
        before_: "The agreement renews for one year unless either party",
        after_: "A notice under Schedule B may be given sixty (60) days before that date.",
        check: "Page 14 says 90 days, but Schedule B says 60.",
      }),
      pay: a("30 days", 6, "Invoices are paid within thirty (30) days", { after_: "of the date on the invoice." }),
      late: a("2% a day", 9, "two per cent (2%) of the value of the order for each day", { before_: "If a delivery arrives late, the Supplier takes off", after_: "up to a fifth of the order." }),
      liable: a("$250,000", 12, "shall not exceed $250,000", { before_: "The total liability of the Supplier under this agreement", after_: "in any calendar year." }),
    },
  },
  {
    id: "oakline",
    name: "Oakline Furniture",
    pages: 32,
    answers: {
      ends: a("30 Jun 2028", 3, "remains in force until 30 June 2028", { before_: "The agreement" }),
      notice: a("6 months", 27, "six months’ written notice", { before_: "Either party may end the agreement with" }),
      pay: a("45 days", 8, "forty-five days after delivery", { before_: "Payment is due" }),
      late: a(null, undefined, undefined, { check: "Deliveries are on page 11, but nothing there says what happens when one is late." }),
      liable: a("The order’s value", 21, "the price paid for the goods in question", { before_: "Any claim is limited to" }),
    },
  },
  {
    id: "petit",
    name: "Petit Jardin",
    pages: 9,
    answers: {
      ends: a("No end date", 1, "for an indefinite period", { before_: "The parties enter into this agreement" }),
      notice: a("3 months", 7, "three months, in writing", { before_: "The notice period is" }),
      pay: a("60 days", 4, "sixty days, end of month", { before_: "Invoices are payable at", check: "“End of month” can make it up to 90 days." }),
      late: a("Free delivery", 5, "the next delivery is free of charge", { before_: "When goods arrive more than a week late," }),
      liable: a("No limit", 8, "The seller is liable for all direct damage", { after_: "caused by faulty goods.", checked: { by: "Kenji", at: "2026-12-27T10:20:00Z" }, before: null }),
    },
  },
  {
    id: "calder",
    name: "Calder Sea Freight",
    pages: 41,
    answers: {
      ends: a("31 Dec 2026", 2, "until 31 December 2026, and from then on for a year at a time", { before_: "The agreement runs", check: "It renews by itself in three days." }),
      notice: a("30 days", 38, "thirty days before the end of any term", { before_: "Notice is given no later than" }),
      pay: a("14 days", 10, "within fourteen days of receipt", { before_: "Freight charges are settled" }),
      late: a("Nothing", 19, "accepts no liability for delay", { before_: "The Carrier" }),
      liable: a("$2 a kilo", 20, "two dollars ($2) for each kilogram", { before_: "Loss or damage is made good up to", after_: "of the goods that were lost." }),
    },
  },
  {
    id: "loom",
    name: "Loom & Fold",
    pages: 12,
    answers: {
      ends: a("28 Feb 2027", 1, "ends on 28 February 2027", { before_: "The supply period" }),
      notice: a("60 days", 10, "sixty days", { before_: "Either side may leave after notice of", checked: { by: "Amara", at: "2026-12-28T09:12:00Z" } }),
      pay: a("30 days", 4, "thirty days from the invoice date", { before_: "The buyer pays" }),
      late: a("1% a week", 6, "one per cent for every full week", { before_: "The price goes down by" }),
      liable: a("$80,000", 9, "a maximum of $80,000", { before_: "Damages are paid up to" }),
    },
  },
  {
    id: "stoneware",
    name: "Porto Stoneware",
    pages: 15,
    answers: {
      ends: a("30 Sep 2027", 2, "30 September 2027", { before_: "This contract expires on" }),
      notice: a("90 days", 13, "ninety days’ notice", { before_: "It can be ended with" }),
      pay: a("30 days", 5, "net thirty days", { before_: "Terms of payment are" }),
      late: a("2% a week", 7, "2% for each week, starting with the second", { before_: "Late deliveries are credited at" }),
      liable: a("€120,000", 11, "€120,000, or the value of the last twelve months, whichever is lower", { before_: "Liability ends at", check: "It is the lower of two amounts, so it may be less than this." }),
    },
  },
];

/** What the sample contracts say to a question of your own. */
export const NOT_IN_IT: GridAnswer = { text: null };
/** One the sample knows the answers to. */
export const KNOWN_QUESTION = "Who pays for delivery?";
export const KNOWN_ANSWERS: Record<string, GridAnswer> = {
  brightwell: a("They do", 6, "Prices include delivery", { after_: "to the Buyer’s warehouse." }),
  oakline: a("We do", 11, "at the Buyer’s expense", { before_: "Furniture is delivered" }),
  petit: a("They do", 5, "carriage paid", { before_: "Orders are sent" }),
  calder: a(null),
  loom: a("They do, over $500", 6, "free of charge for orders over $500", { before_: "Delivery is" }),
  stoneware: a("Half each", 7, "shared equally between the parties", { before_: "The cost of transport is" }),
};
