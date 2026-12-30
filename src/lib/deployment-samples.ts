/** Playground data for the Deployment console: the models of the same made-up team. Every figure is invented. */
import type { Deployment } from "@/library/deployment-console/types";
import { PEOPLE } from "@/lib/annotation-samples";

export const DEPLOY_NOW = "2026-12-28T17:05:00Z";
const [AMARA, KENJI, LUCIA] = PEOPLE.map(({ name, avatarUrl }) => ({ name, avatarUrl }));

/** Small steady errors, the same on the server and in the browser. */
const steady = (seed: number, about: number) => Array.from({ length: 24 }, (_, i) => Math.round(about * (0.6 + (((i * 7 + seed * 13) % 11) / 11) * 0.8) * 100) / 100);

export const DEPLOYMENTS: Deployment[] = [
  {
    id: "dep_call_notes",
    name: "Call notes",
    note: "v2.4 runs out of memory on calls over an hour.",
    where: "Frankfurt, 6 copies",
    versions: [
      { id: "cn24", name: "v2.4", note: "Takes longer calls", share: 25, errors: 9.2, seconds: 4.1 },
      { id: "cn23", name: "v2.3", note: "Fewer made-up names", share: 75, errors: 0.3, seconds: 1.2 },
      { id: "cn22", name: "v2.2", note: "First one in Frankfurt", share: 0 },
    ],
    hours: [...steady(3, 0.3).slice(0, 20), 1.4, 2.2, 2.6, 2.5],
    requestsPerMinute: 1840,
    log: [
      { at: "2026-12-28T17:04:41Z", version: "v2.4", text: "Out of memory after 71 minutes of audio", error: true },
      { at: "2026-12-28T17:04:12Z", version: "v2.3", text: "Answered in 1.1 s, 38 minutes of audio" },
      { at: "2026-12-28T17:03:55Z", version: "v2.4", text: "Copy 2 is starting again" },
      { at: "2026-12-28T17:03:52Z", version: "v2.4", text: "Out of memory after 64 minutes of audio", error: true },
    ],
    deployedBy: KENJI,
    deployedAt: "2026-12-28T13:10:00Z",
  },
  {
    id: "dep_email_sorter",
    name: "Email sorter",
    note: "Reads refund emails and says what went wrong.",
    where: "Frankfurt, 4 copies",
    versions: [
      { id: "es31", name: "v3.1", note: "Learned from 2,295 labels", share: 100, errors: 0.1, seconds: 0.24 },
      { id: "es30", name: "v3.0", note: "Four labels, not three", share: 0 },
    ],
    hours: steady(5, 0.12),
    requestsPerMinute: 620,
    log: [
      { at: "2026-12-28T17:04:50Z", version: "v3.1", text: "Damaged, 97% sure, 212 ms" },
      { at: "2026-12-28T17:04:49Z", version: "v3.1", text: "Waiting, 88% sure, 240 ms" },
      { at: "2026-12-28T14:08:02Z", version: "v3.1", text: "Takes all traffic" },
    ],
    deployedBy: LUCIA,
    deployedAt: "2026-12-27T14:08:00Z",
  },
  {
    id: "dep_floor_watch",
    name: "Floor watch",
    note: "Spots people and hard hats on the warehouse cameras.",
    where: "On site in Rotterdam, 2 copies",
    versions: [
      { id: "fw18", name: "v1.8", note: "Better in low light", share: 100, errors: 0.4, seconds: 0.09 },
      { id: "fw17", name: "v1.7", share: 0 },
    ],
    hours: steady(8, 0.4).map((h, i) => (i > 3 && i < 9 ? null : h)),
    requestsPerMinute: 1440,
    log: [
      { at: "2026-12-28T17:04:58Z", version: "v1.8", text: "Camera 3, 2 people, 2 hard hats" },
      { at: "2026-12-28T17:04:57Z", version: "v1.8", text: "Camera 1, no one" },
    ],
    deployedBy: AMARA,
    deployedAt: "2026-12-19T10:30:00Z",
  },
  {
    id: "dep_shelf_count",
    name: "Shelf count",
    problem: "The model file is 41 GB and the machine has 24 GB. Pick a larger machine or a smaller version.",
    versions: [{ id: "sc10", name: "v1.0", share: 0 }],
    hours: Array.from({ length: 24 }, () => null),
    deployedBy: LUCIA,
    deployedAt: "2026-12-18T16:44:00Z",
  },
  {
    id: "dep_help_search",
    name: "Help search",
    note: "Finds the right help page for a question.",
    where: "Virginia, 2 copies",
    versions: [
      { id: "hs50", name: "v5.0", note: "Knows the autumn pages", share: 100, errors: 0, seconds: 0.06 },
      { id: "hs49", name: "v4.9", share: 0 },
    ],
    hours: steady(2, 0.05),
    requestsPerMinute: 95,
    log: [{ at: "2026-12-28T17:03:20Z", version: "v5.0", text: "“change delivery address”, 3 pages, 58 ms" }],
    deployedBy: AMARA,
    deployedAt: "2026-12-06T09:00:00Z",
  },
];
