/**
 * Playground data for the Agent builder and the Agent run: one made-up agent
 * that answers refund emails for a homeware shop. The builder says what it
 * does, and the run shows it doing just that for one customer.
 */
import type { AgentPlan, AgentTool, AgentTrial, AgentTrigger } from "@/library/agent-builder/types";
import type { AgentRunData, RunStep } from "@/library/agent-run/types";

const logo = (background: string, shape: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="${background}"/>${shape}</svg>`)}`;
const line = (color: string, d: string) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

export const AGENT_NAME = "Refund helper";
export const AGENT_TOOLS: AgentTool[] = [
  { id: "mail", name: "Mailbox", logoUrl: logo("#bce3f8", line("#17324d", "M5 7.500h14v9.500H5zM5.500 8l6.500 5 6.500-5")) },
  { id: "orders", name: "Orders", logoUrl: logo("#fae08a", line("#6b4b00", "M6 9l6-3.500L18 9v6.500L12 19l-6-3.500zM6 9l6 3.500L18 9M12 12.500V19")) },
  { id: "policy", name: "Refund policy", logoUrl: logo("#d8cbfb", line("#3d2a86", "M8 5.500h8v13H8zM10.500 9.500h3M10.500 12.500h3")) },
  { id: "payments", name: "Payments", logoUrl: logo("#c1e7bb", line("#1f5a2c", "M5 7.500h14v9H5zM5 11h14")) },
  { id: "chat", name: "Team chat", logoUrl: logo("#fbc8b6", line("#8c2f16", "M6 6.500h12v8.500h-6.500L8 18v-3H6z")) },
];
export const AGENT_TRIGGERS: AgentTrigger[] = [
  { id: "email", label: "an email arrives in Refunds" },
  { id: "morning", label: "it is 9 in the morning" },
  { id: "hand", label: "someone starts it" },
];

export const AGENT_PLAN: AgentPlan = {
  trigger: "email",
  steps: [
    { id: "find", text: "Read the email and find the order", tool: "orders" },
    { id: "check", text: "Check if the policy allows a refund", tool: "policy" },
    { id: "refund", text: "Refund the order in full", tool: "payments", onlyIf: "the policy allows it" },
    { id: "reply", text: "Write back", tool: "mail" },
  ],
};
/** The same plan with two changes that aren't live yet. */
export const AGENT_DRAFT: AgentPlan = {
  ...AGENT_PLAN,
  steps: AGENT_PLAN.steps.map((s) => (s.id === "refund" ? { ...s, asksFirst: true } : s.id === "reply" ? { ...s, text: "Write back and say when the money arrives" } : s)),
};

/** What each sample step finds when it is tried. */
export const AGENT_FOUND: Record<string, string> = {
  find: "Found order 84120, a kettle for $42.00",
  check: "Yes. It arrived broken, 12 days ago",
  refund: "Would refund $42.00",
  reply: "Would write to Hannah: “It’s there by Friday”",
};
export const trialOf = (id: string): AgentTrial => ({ status: "done", text: AGENT_FOUND[id] ?? "Your own step would be tried with your model here" });

/** How the run goes when nobody steps in. Seconds and dollars are what each step takes. */
export const RUN_STEPS: RunStep[] = [
  {
    id: "find",
    title: "Found the order",
    todo: "Find the order",
    status: "done",
    start: 0,
    seconds: 14,
    cost: 0.011,
    why: "Hannah gave no order number, so it looked for her address.",
    calls: [
      { tool: "Mailbox", asked: "The newest email in Refunds", got: "“The kettle arrived with a crack down one side.”", seconds: 3 },
      { tool: "Orders", asked: "Orders from hannah.weiss@example.com", got: "84120, Kettle, 1.7 litres, $42.00", seconds: 11 },
    ],
  },
  {
    id: "check",
    title: "Checked the refund policy",
    todo: "Check the refund policy",
    status: "done",
    start: 14,
    seconds: 22,
    cost: 0.024,
    why: "The first try took too long, so it asked for page 2 only.",
    calls: [
      { tool: "Refund policy", asked: "The rules for broken goods", got: "No answer after 10 seconds", seconds: 10, failed: true },
      { tool: "Refund policy", asked: "The same, from page 2", got: "Refunded in full within 30 days, no need to send it back", seconds: 12 },
    ],
  },
  {
    id: "refund",
    title: "Refunded the order",
    todo: "Refund the order",
    status: "waiting",
    start: 36,
    seconds: 6,
    cost: 0.006,
    why: "The policy allows it: the kettle arrived broken, 12 days ago.",
    ask: {
      question: "Refund $42.00 to Hannah Weiss?",
      approve: "Approve refund",
      facts: [
        { id: "amount", label: "Amount", value: "$42.00", editable: true },
        { id: "order", label: "Order", value: "84120, Kettle, 1.7 litres" },
        { id: "to", label: "Paid to", value: "Card ending in 4417" },
      ],
    },
  },
  { id: "reply", title: "Wrote back to Hannah", todo: "Write back to Hannah", status: "todo" },
];
export const RUN: AgentRunData = { agent: AGENT_NAME, task: "Hannah’s email about a broken kettle", status: "waiting", steps: RUN_STEPS };
