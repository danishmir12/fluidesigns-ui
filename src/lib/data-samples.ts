/**
 * Playground data for the Data table: what a made-up homeware shop keeps.
 * Every customer, order and ticket is invented. Rows are made from their
 * number, so they are the same on the server and in the browser.
 */
import type { DataColumn, DataRow, DataSet } from "@/library/data-table/types";
import { PEOPLE } from "@/lib/annotation-samples";

const [AMARA, KENJI, LUCIA] = PEOPLE.map(({ name, avatarUrl }) => ({ name, avatarUrl }));

/** Numbers that look random, but are always the same for a row. */
function dice(i: number, seed: number) {
  let s = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(seed, 0x85ebca6b);
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    pick: <T>(list: T[]) => list[Math.floor(next() * list.length)],
    int: (a: number, b: number) => a + Math.floor(next() * (b - a + 1)),
    chance: (p: number) => next() < p,
  };
}
/** Goes back a day every few rows, from the 28th of December 2026. */
const day = (back: number) => new Date(Date.UTC(2026, 11, 28) - back * 86400000).toISOString().slice(0, 10);

const NAMES = ["Hannah Weiss", "Tomás Rivera", "Aisha Bello", "Oliver Grant", "Mei Tanaka", "Jonas Lindqvist", "Sofia Marino", "Daniel Osei", "Clara Dubois", "Ravi Menon", "Elena Petrova", "Sam Whitlock"];
const FIRST = NAMES.map((n) => n.split(" ")[0]);
const LAST = NAMES.map((n) => n.split(" ")[1]);
const CITIES = ["Lisbon", "Bristol", "Lagos", "Osaka", "Malmö", "Turin", "Accra", "Lyon", "Kochi", "Porto"];
const PRODUCTS: [string, number][] = [["Kettle, 1.7 litres", 42], ["Desk lamp", 35.5], ["Wool blanket", 78], ["Bread knife", 24], ["Oven glove", 12], ["Storage jar, set of 3", 29], ["Linen tablecloth", 54], ["Cast iron pan", 96], ["Step stool", 61.5], ["Tea towel", 7]];
const mail = (name: string) => `${name.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(" ", ".")}@example.com`;

interface Source extends Omit<DataSet, "rows"> {
  make: (i: number) => DataRow;
}
const col = (key: string, name: string, type: DataColumn["type"], summary: string, more?: Partial<DataColumn>): DataColumn => ({ key, name, type, summary, ...more });

const SOURCES: Source[] = [
  {
    id: "set_orders",
    name: "Orders",
    format: "Postgres table",
    count: 52118,
    bytes: 18_400_000,
    addedAt: "2026-12-28T09:10:00Z",
    addedBy: KENJI,
    columns: [
      col("order", "Order", "text", "All different", { width: 100 }),
      col("customer", "Customer", "text", "18,204 people", { width: 150 }),
      col("product", "Product", "text", "10 products"),
      col("quantity", "Quantity", "number", "1 to 4", { width: 104 }),
      col("total", "Total", "number", "$7 to $384", { prefix: "$", decimals: 2 }),
      col("ordered", "Ordered", "date", "Since Jan 2025", { width: 132 }),
      col("gift", "Gift", "boolean", "14% yes"),
      col("note", "Note", "text", "78% empty", { width: 220 }),
    ],
    make: (i) => {
      const d = dice(i, 1);
      const [product, price] = d.pick(PRODUCTS);
      const quantity = d.pick([1, 1, 1, 2, 2, 3, 4]);
      return {
        order: `A-${84210 - i}`,
        customer: d.pick(NAMES),
        product,
        quantity,
        total: price * quantity,
        ordered: day(Math.floor(i / 5)),
        gift: d.chance(0.14),
        note: d.chance(0.22) ? d.pick(["Leave it with the neighbour at number 12, please", "Ring the bell twice", "Please don’t include the receipt", "Deliver after five in the evening"]) : null,
      };
    },
  },
  {
    id: "set_assistant_tests",
    name: "Assistant test questions",
    format: "JSON",
    count: 480,
    bytes: 311_000,
    addedAt: "2026-12-22T14:35:00Z",
    addedBy: AMARA,
    columns: [
      col("question", "Question", "text", "212 different", { width: 270 }),
      col("expected", "Expected answer", "text", "14% empty", { width: 270 }),
      col("customer", "Customer", "object", "Plan, city, orders", { width: 260 }),
      col("score", "Last score", "number", "0.41 to 1.00", { decimals: 2 }),
      col("checked", "Checked", "boolean", "72% yes"),
    ],
    make: (i) => {
      const d = dice(i, 2);
      const [question, expected] = [
        ["Where is my order?", "It left our warehouse this morning and arrives tomorrow."],
        ["Can I return a blanket I’ve already washed?", "No. Washed items can’t be returned, unless they were faulty."],
        ["Do you deliver to Madeira?", "Yes. It takes five to seven days and costs $9."],
        ["The kettle doesn’t switch off.", "Stop using it. We’ll send a new one and collect the old one."],
        ["How do I change my address?", "Open the order and choose Change address, until it has left."],
        ["Is the pan safe for induction?", null],
        ["Can I pay in two parts?", "Yes, for orders over $50."],
      ][i % 7] as [string, string | null];
      return { question, expected, customer: { Plan: d.pick(["Free", "Plus"]), City: d.pick(CITIES), Orders: d.int(1, 34) }, score: d.int(41, 100) / 100, checked: d.chance(0.72) };
    },
  },
  {
    id: "set_customers",
    name: "Customers",
    format: "CSV",
    count: 18204,
    bytes: 2_900_000,
    addedAt: "2026-12-17T11:00:00Z",
    addedBy: LUCIA,
    columns: [
      col("name", "Name", "text", "9,310 different", { width: 150 }),
      col("email", "Email", "text", "All different", { width: 220 }),
      col("city", "City", "text", "10 cities", { width: 110 }),
      col("joined", "Joined", "date", "Since Mar 2021", { width: 132 }),
      col("orders", "Orders", "number", "1 to 34", { width: 96 }),
      col("spent", "Spent", "number", "$7 to $2,924", { prefix: "$", decimals: 2 }),
      col("news", "Gets emails", "boolean", "58% yes", { width: 116 }),
    ],
    make: (i) => {
      const d = dice(i, 3);
      const name = `${d.pick(FIRST)} ${d.pick(LAST)}`;
      const orders = d.int(1, 34);
      return { name, email: mail(name).replace("@", `${i + 1}@`), city: d.pick(CITIES), joined: day(d.int(4, 2100)), orders, spent: orders * d.int(700, 8600) / 100, news: d.chance(0.58) };
    },
  },
  {
    id: "set_suppliers",
    name: "Supplier prices",
    format: "CSV",
    count: 0,
    bytes: 96_000,
    addedAt: "2026-12-15T16:20:00Z",
    addedBy: LUCIA,
    problem: "Line 212 has nine values, but there are eight columns.",
    columns: [],
    make: () => ({}),
  },
  {
    id: "set_tickets",
    name: "Support tickets",
    format: "JSON",
    count: 6204,
    bytes: 4_100_000,
    addedAt: "2026-12-09T08:45:00Z",
    addedBy: AMARA,
    columns: [
      col("subject", "Subject", "text", "640 different", { width: 270 }),
      col("customer", "Customer", "text", "3,977 people", { width: 150 }),
      col("status", "Status", "text", "Open, waiting, closed", { width: 156 }),
      col("opened", "Opened", "date", "Since Jan 2026", { width: 132 }),
      col("hours", "Hours to reply", "number", "0.1 to 71.5", { decimals: 1, width: 130 }),
      col("order", "Order", "text", "12% empty", { width: 110 }),
    ],
    make: (i) => {
      const d = dice(i, 5);
      const status = d.pick(["Closed", "Closed", "Closed", "Waiting", "Open"]);
      return {
        subject: d.pick(["Kettle arrived cracked", "Charged twice for one order", "Wrong colour blanket", "Parcel says delivered, but it isn’t here", "How do I get an invoice?", "Would like to swap for a larger pan"]),
        customer: d.pick(NAMES),
        status,
        opened: day(Math.floor(i / 3)),
        hours: status === "Open" ? null : d.int(1, 715) / 10,
        order: d.chance(0.12) ? null : `A-${d.int(61000, 84210)}`,
      };
    },
  },
  {
    id: "set_products",
    name: "Products",
    format: "CSV",
    count: 10,
    bytes: 811,
    addedAt: "2026-11-19T10:15:00Z",
    addedBy: KENJI,
    columns: [
      col("name", "Name", "text", "All different", { width: 190 }),
      col("price", "Price", "number", "$7 to $96", { prefix: "$", decimals: 2 }),
      col("stock", "In stock", "number", "0 to 260"),
      col("weight", "Weight in kg", "number", "0.1 to 4.8", { decimals: 1, width: 124 }),
      col("sold", "On sale", "boolean", "9 of 10 yes"),
    ],
    make: (i) => ({ name: PRODUCTS[i][0], price: PRODUCTS[i][1], stock: [84, 31, 0, 140, 212, 66, 18, 45, 9, 260][i], weight: [1.1, 1.6, 1.4, 0.2, 0.1, 0.9, 0.5, 4.8, 3.2, 0.1][i], sold: i !== 2 }),
  },
  {
    id: "set_visits",
    name: "Website visits",
    format: "Parquet",
    count: 1_840_552,
    bytes: 212_000_000,
    addedAt: "2026-11-02T07:30:00Z",
    addedBy: KENJI,
    columns: [
      col("page", "Page", "text", "214 pages", { width: 190 }),
      col("day", "Day", "date", "Since Aug 2026", { width: 132 }),
      col("from", "Came from", "text", "6 places", { width: 130 }),
      col("seconds", "Seconds", "number", "1 to 1,790"),
      col("device", "Device", "object", "Type, width", { width: 200 }),
      col("bought", "Bought", "boolean", "3% yes"),
    ],
    make: (i) => {
      const d = dice(i, 7);
      const phone = d.chance(0.6);
      return {
        page: d.pick(["/", "/kitchen", "/kitchen/kettle", "/bedroom", "/bedroom/wool-blanket", "/sale", "/basket"]),
        day: day(57 + Math.floor(i / 12)),
        from: d.pick(["Search", "Search", "Email", "Instagram", "Typed in", null]),
        seconds: d.int(1, 480),
        device: { Type: phone ? "Phone" : "Computer", Width: phone ? 390 : 1440 },
        bought: d.chance(0.03),
      };
    },
  },
];

const make = ({ make: row, ...set }: Source, n: number): DataSet => ({ ...set, rows: Array.from({ length: Math.min(n, set.count) }, (_, i) => row(i)) });

/** Every dataset with its first `n` rows. */
export const dataSets = (n = 40): DataSet[] => SOURCES.map((s) => make(s, n));
/** The same dataset with `n` more rows. */
export const withMore = (set: DataSet, n = 40): DataSet => {
  const source = SOURCES.find((s) => s.id === set.id);
  return source ? make(source, set.rows.length + n) : set;
};

/** What "Supplier prices" looks like once its file is right. */
export const FIXED_SUPPLIERS: Partial<DataSet> = {
  problem: undefined,
  count: 4,
  columns: [col("supplier", "Supplier", "text", "4 suppliers", { width: 190 }), col("product", "Product", "text", "4 products"), col("price", "Price", "number", "$3 to $51", { prefix: "$", decimals: 2 }), col("days", "Days to deliver", "number", "4 to 21", { width: 140 })],
  rows: [
    { supplier: "Alder & Sons", product: "Bread knife", price: 11.2, days: 6 },
    { supplier: "Serra Ceramics", product: "Storage jar, set of 3", price: 13.75, days: 21 },
    { supplier: "Northmill", product: "Tea towel", price: 3, days: 4 },
    { supplier: "Foundry Lane", product: "Cast iron pan", price: 51, days: 14 },
  ],
};
