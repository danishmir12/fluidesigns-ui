/**
 * Playground data for the Chat interface: questions about the Refund emails
 * dataset, with the same numbers as in the Dataset table. The emails, the policy
 * and every answer are made up.
 */
import type { ChatAnswer, ChatBlock, ChatMessage, ChatPerson, ChatSetting, ChatSource } from "@/library/chat-interface/types";
import { PEOPLE } from "@/lib/annotation-samples";

export const CHAT_PERSON: ChatPerson = { name: PEOPLE[0].name, avatarUrl: PEOPLE[0].avatarUrl };
export const CHAT_TITLE = "Refund emails";
export const CHAT_SETTINGS: ChatSetting[] = [
  { id: "in", label: "Look in", options: ["Refund emails", "Support calls, autumn", "All datasets"] },
  { id: "model", label: "Model", options: ["Harbour Large", "Fern 2", "Plume"] },
];

type Reply = Pick<ChatAnswer, "blocks" | "sources">;

const POLICY: ChatSource = {
  id: "policy",
  name: "Refund policy",
  where: "Page 2",
  before: "Damaged goods are refunded in full, without sending them back.",
  quote: "The refund is paid within five working days of the first email.",
  after: "If it takes longer, the customer gets a $10 voucher as well.",
};
const KETTLE: ChatSource = {
  id: "kettle",
  name: "Email from Hannah Weiss",
  where: "14 Dec",
  before: "The kettle arrived with a crack down one side.",
  quote: "I sent it back two weeks ago and heard nothing.",
  after: "Could someone please tell me when I get my money back?",
};
const LABELS: ChatSource = {
  id: "labels",
  name: "Labels so far",
  where: "2,295 of 6,204 emails",
  before: "Damaged 1,012.",
  quote: "Waiting 684.",
  after: "Wrong amount 417. Changed mind 182.",
};

/** What the sample assistant can answer. The first one opens the chat. */
export const CHAT_REPLIES: Record<string, Reply> = {
  "Why do people ask for their money back?": {
    blocks: [
      { type: "text", text: ["Mostly because something arrived broken. But ", { text: "three in ten are waiting", source: "labels" }, " for a refund they were already promised, and those are the angriest emails."] },
      { type: "table", columns: ["Reason", "Emails", "Share"], rows: [["Damaged", "1,012", "44%"], ["Waiting", "684", "30%"], ["Wrong amount", "417", "18%"], ["Changed mind", "182", "8%"]] },
      { type: "text", text: ["This one is typical: ", { text: "“I sent it back two weeks ago and heard nothing.”", source: "kettle" }, " The policy says ", { text: "five working days", source: "policy" }, "."] },
    ],
    sources: [LABELS, KETTLE, POLICY],
  },
  "What would make the waiting emails go away?": {
    blocks: [
      { type: "text", text: ["Telling people where their money is. Two changes would cover most of them:"] },
      {
        type: "list",
        items: [
          ["Send a short email the day a parcel comes back. Most people who write have heard nothing at all."],
          ["Pay within ", { text: "the five working days the policy promises", source: "policy" }, ". Today it takes nine on average."],
        ],
      },
    ],
    sources: [POLICY],
  },
  "Which products are broken most often?": {
    blocks: [
      { type: "text", text: ["The kettle, by a long way. It ", { text: "often arrives with a crack down one side", source: "kettle" }, ", which points at the box and not at the kettle."] },
      { type: "table", columns: ["Product", "Damaged"], rows: [["Kettle, 1.7 litres", "388"], ["Storage jar, set of 3", "241"], ["Desk lamp", "156"]] },
    ],
    sources: [KETTLE],
  },
  "Write a reply to Hannah": {
    blocks: [
      { type: "text", text: ["Hello Hannah,"] },
      { type: "text", text: ["I’m sorry about the kettle, and sorry that nobody wrote back. Your $42.00 is on its way and will be with you by Friday. It took longer than ", { text: "the five days we promise", source: "policy" }, ", so I’ve added a $10 voucher."] },
      { type: "text", text: ["Amara"] },
    ],
    sources: [POLICY],
  },
};
export const CHAT_QUESTIONS = Object.keys(CHAT_REPLIES);

export const CHAT_START: ChatMessage[] = [
  { id: "q1", from: "person", by: CHAT_PERSON, text: CHAT_QUESTIONS[0] },
  { id: "a1", from: "assistant", status: "done", ...CHAT_REPLIES[CHAT_QUESTIONS[0]] },
];

export const replyTo = (question: string): Reply =>
  CHAT_REPLIES[question] ?? {
    blocks: [{ type: "text", text: ["Your own question would go to your model here. This sample only knows the answers to the questions it suggests."] }],
  };

/** The first `letters` letters of an answer, the way it looks while it is being written. */
export function cutBlocks(blocks: ChatBlock[], letters: number): { blocks: ChatBlock[]; done: boolean } {
  let left = letters;
  const cutText = (text: Extract<ChatBlock, { type: "text" }>["text"]) => {
    const out: typeof text = [];
    for (const t of text) {
      if (left <= 0) break;
      const words = typeof t === "string" ? t : t.text;
      const part = words.slice(0, left);
      left -= words.length;
      out.push(typeof t === "string" ? part : { ...t, text: part });
    }
    return out;
  };
  const shown: ChatBlock[] = [];
  for (const b of blocks) {
    if (left <= 0) break;
    if (b.type === "text") shown.push({ ...b, text: cutText(b.text) });
    else if (b.type === "list") {
      const items = [];
      for (const i of b.items) if (left > 0) items.push(cutText(i));
      shown.push({ ...b, items });
    } else {
      // A table comes in row by row.
      const rows = [];
      for (const r of b.rows)
        if (left > 0) {
          rows.push(r);
          left -= r.join("").length;
        }
      shown.push({ ...b, rows });
    }
  }
  return { blocks: shown, done: left > 0 };
}
