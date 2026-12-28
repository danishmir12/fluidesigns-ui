/**
 * Playground data for the Agreement meter: fifty clips from the warehouse
 * camera, each labelled by the same three people as the timelines.
 */
import type { AgreementItem } from "@/library/agreement-meter/types";

/** A frame of the footage, and what the three said about it. */
type Clip = [frame: string, ao: string, kw?: string, lr?: string];

const AGREED: Clip[] = [["2-5", "in"], ["5-1", "turn"], ["6-3", "cross"], ["8", "walk"], ["10-1", "leave"], ["11-2", "empty"], ["8", "walk"], ["2-5", "in"]];

const SPLIT: Clip[] = [
  ["4-6", "turn", "in", "turn"],
  ["9-6", "leave", "leave", "walk"],
  ["7-1", "cross", "walk", "cross"],
  ["10-5", "leave", "empty", "leave"],
  ["5-7", "turn", "cross", "cross"],
  ["5-1", "turn", "in", "turn"],
  ["2-5", "in", "turn", "in"],
  ["7-1", "cross", "cross", "walk"],
  ["5-7", "cross", "turn", "in"],
  ["9-6", "leave", "walk", "leave"],
  ["10-5", "empty", "leave", "leave"],
  ["4-6", "in", "in", "turn"],
];

/** How long the clips run, in seconds. */
const LENGTHS = [4.2, 2.8, 6.1, 3.5, 5.4, 2.2, 7.3];

/** Fifty clips, `split` of them labelled differently, in the order they were filmed. */
export function clips(split: number): AgreementItem[] {
  let done = 0;
  return Array.from({ length: 50 }, (_, i) => {
    // Spread through the fifty, as they would be.
    const differs = Math.floor(((i + 1) * split) / 50) > done;
    const [frame, ao, kw = ao, lr = ao] = differs ? SPLIT[done++ % SPLIT.length] : AGREED[(i * 3) % AGREED.length];
    return { id: `clip-${i + 1}`, name: `Clip ${i + 1}`, votes: { ao, kw, lr }, seconds: LENGTHS[i % LENGTHS.length], image: `/samples/clips/${frame}.jpg` };
  });
}
