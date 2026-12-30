/**
 * Playground data for the Model catalog and the Model playground. The makers, models, prices, speeds
 * and answers are all made up, so nothing here goes out of date or says
 * something about a real product.
 */
import type { CatalogModel } from "@/library/model-catalog/types";
import type { ModelQuestion, ModelSetting } from "@/library/model-playground/types";

const logo = (background: string, shape: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="${background}"/>${shape}</svg>`)}`;
const HARBOUR = { maker: "Harbour", logoUrl: logo("#17324d", '<path d="M4 13.5c2.7 0 2.7-2 5.3-2s2.7 2 5.4 2 2.7-2 5.3-2M4 17.5c2.7 0 2.7-2 5.3-2s2.7 2 5.4 2 2.7-2 5.3-2" fill="none" stroke="#bce3f8" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7" r="2.3" fill="#fae08a"/>') };
const FERN = { maker: "Fern", logoUrl: logo("#dcefd9", '<path d="M12 20V6M12 17c-4 0-5.5-2-6-4.500 3.500 0 5.500 1.500 6 4.500zm0 0c4 0 5.500-2 6-4.500-3.500 0-5.500 1.500-6 4.500zm0-6C9 11 7.800 9.300 7.500 7.300c2.700 0 4.200 1.200 4.500 3.700zm0 0c3 0 4.200-1.700 4.500-3.700-2.700 0-4.200 1.200-4.500 3.700z" fill="#2f6b3a" stroke="#2f6b3a" stroke-width="1"/>') };
const OBLONG = { maker: "Oblong", logoUrl: logo("#fbc8b6", '<rect x="5" y="5" width="6" height="14" rx="3" fill="#8c2f16"/><rect x="13" y="5" width="6" height="8" rx="3" fill="#8c2f16"/>') };
const PLUME = { maker: "Plume", logoUrl: logo("#4b3a86", '<path d="M6 18.500C6 10 11 5.500 18.500 5.500c0 7.500-4 11.500-9.500 11.500M6 18.500 13 11" fill="none" stroke="#d8cbfb" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>') };

export const MODELS: CatalogModel[] = [
  { id: "harbour-large", name: "Harbour Large", ...HARBOUR, goodAt: "Hard questions", context: 400000, input: 3, output: 12, speed: 58 },
  { id: "harbour-small", name: "Harbour Small", ...HARBOUR, goodAt: "Sorting email", context: 200000, input: 0.25, output: 1, speed: 190 },
  { id: "fern-2", name: "Fern 2", ...FERN, goodAt: "Long documents", context: 1000000, input: 1.2, output: 4.8, speed: 84 },
  { id: "fern-2-mini", name: "Fern 2 Mini", ...FERN, goodAt: "Quick replies", context: 128000, input: 0.1, output: 0.4, speed: 240 },
  { id: "oblong-code", name: "Oblong Code", ...OBLONG, goodAt: "Writing code", context: 256000, input: 1.5, output: 6, speed: 96 },
  { id: "plume", name: "Plume", ...PLUME, goodAt: "Your own tone", context: 200000, input: 2, output: 8, speed: 72 },
  { id: "plume-voice", name: "Plume Voice", ...PLUME, goodAt: "Spoken calls", context: 64000, input: 0.6, output: 2.4, speed: 130 },
];

export const MODEL_SETTINGS: ModelSetting[] = [
  { id: "length", label: "Length", options: ["Short", "Medium", "Long"] },
  { id: "creativity", label: "Creativity", options: ["Low", "Medium", "High"] },
];

export const MODEL_QUESTIONS: ModelQuestion[] = [
  { name: "Sort an email", text: "Which label fits this email: Damaged, Waiting, Wrong amount or Changed mind?\n“The kettle arrived with a crack down one side. I sent it back two weeks ago and heard nothing.”" },
  { name: "Sum up a call", text: "Sum up this call in one sentence.\n“I was charged twice for one order.” “I’m sorry, I can see both charges. I’ve refunded the second one, it takes three to five days.”" },
  { name: "Write a reply", text: "Write a short reply to a customer whose parcel is a week late." },
];

/** What each model says to each question, by the place of the question above. */
const ANSWERS: Record<string, [string, string, string]> = {
  "harbour-large": [
    "Waiting. The crack is why they sent it back, but what they need now is an answer about a refund that is two weeks old.",
    "A customer was charged twice for one order, and the agent refunded the second charge, which takes three to five days.",
    "I’m sorry your parcel is a week late. I’ve asked the courier where it is and will write to you by tomorrow noon. If it’s lost, you can choose a new one or your money back.",
  ],
  "harbour-small": ["Damaged", "Customer was charged twice; second charge refunded, three to five days.", "Sorry for the delay. Your parcel is on its way and we’ll let you know when it moves."],
  "fern-2": [
    "Waiting. The email mentions damage, but the open problem is the missing reply. You may want a second label for emails like this one.",
    "The caller reported a double charge on one order, and it was settled on the call with a refund due in three to five days.",
    "Hello, your parcel should have been with you a week ago, and I’m sorry it isn’t. I’m checking with the courier today and will tell you what I find.",
  ],
  "fern-2-mini": ["Damaged. The kettle arrived cracked.", "Charged twice, refund on its way.", "Sorry your parcel is late! We’re looking into it and will update you soon."],
  "oblong-code": ['{ "label": "Waiting" }', '{ "issue": "charged twice", "solved": true, "refund_days": "3-5" }', "Your parcel is 7 days late. We have contacted the courier. Next update: tomorrow."],
  plume: [
    "Waiting. They’ve moved past the crack. Two weeks of silence is what this email is about.",
    "One order, two charges, and a refund that lands within five days.",
    "A week is a long time to wait for a parcel, and I’m sorry. I’m finding out where it is today, and you’ll hear from me either way.",
  ],
  "plume-voice": ["Waiting, because nobody has got back to them.", "They were charged twice and are getting the second charge back.", "Hi, I’m so sorry about the wait. Let me find your parcel and call you back today."],
};

/** The made-up answer of a model, or null for a question it has none for. */
export function sampleAnswer(modelId: string, question: string): string | null {
  const at = MODEL_QUESTIONS.findIndex((q) => q.text === question);
  return at < 0 ? null : (ANSWERS[modelId]?.[at] ?? null);
}

/** Time and cost that follow from the model's own speed and prices. */
export function answerFacts(m: CatalogModel, question: string, answer: string) {
  const read = Math.ceil(question.length / 4);
  const written = Math.ceil(answer.length / 4);
  return { seconds: Math.round((0.4 + written / m.speed) * 10) / 10, cost: (read * m.input + written * m.output) / 1e6 };
}
