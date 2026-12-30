/** Playground data for the Audit log: two weeks in a made-up team that labels data. Addresses are from the ranges kept for examples. */
import type { AuditActor, AuditEvent } from "@/library/audit-log/types";
import { PEOPLE } from "@/lib/annotation-samples";

export const AUDIT_NOW = "2026-12-28T17:05:00Z";
const [AMARA, KENJI, LUCIA]: AuditActor[] = PEOPLE.map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));
const TOMAS: AuditActor = { id: "tl", name: "Tomás Lindqvist" };
const NIGHTLY: AuditActor = { id: "key_nightly", name: "Nightly import", machine: true };

const amara = { by: AMARA, device: "Chrome on a Mac", place: "Lagos", address: "203.0.113.24" };
const kenji = { by: KENJI, device: "Chrome on Windows", place: "Osaka", address: "198.51.100.7" };
const lucia = { by: LUCIA, device: "Safari on a Mac", place: "Madrid", address: "203.0.113.88" };
const nightly = { by: NIGHTLY, place: "Frankfurt", address: "192.0.2.10" };

export const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: "ev_9114",
    at: "2026-12-28T16:42:00Z",
    ...kenji,
    device: "Firefox on Linux",
    place: "Warsaw",
    address: "192.0.2.146",
    did: "Changed the role of",
    to: "Tomás Lindqvist",
    area: "People",
    changes: [
      { what: "Role", before: "Labeller", after: "Admin" },
      { what: "Can delete datasets", before: "No", after: "Yes" },
    ],
    check: "Kenji has never signed in from Warsaw before.",
    canUndo: true,
  },
  {
    id: "ev_9113",
    at: "2026-12-28T16:20:00Z",
    ...amara,
    did: "Settled 38 clips in",
    to: "Home kitchens",
    area: "Labels",
    changes: [
      { what: "Clips people disagree on", before: "250", after: "212" },
      { what: "Agreement", before: "71%", after: "76%" },
    ],
  },
  { id: "ev_9112", at: "2026-12-28T14:08:00Z", ...lucia, did: "Sent all traffic to", to: "Email sorter v3.1", area: "Models", changes: [{ what: "v3.1", before: "25%", after: "100%" }, { what: "v3.0", before: "75%", after: "None" }] },
  {
    id: "ev_9110",
    at: "2026-12-28T11:31:00Z",
    by: TOMAS,
    device: "Chrome on Windows",
    place: "Malmö",
    address: "198.51.100.61",
    did: "Downloaded all labels of",
    to: "Clinic bookings",
    area: "Data",
    changes: [{ what: "Calls in the file", after: "812" }],
    check: "Clinic bookings has patient names in it, and this was the first download.",
  },
  { id: "ev_9108", at: "2026-12-28T11:05:00Z", ...kenji, did: "Gave 1,426 calls to", to: "Lucía Romero", area: "Labels", changes: [{ what: "Assigned to", before: "No one", after: "Lucía" }] },
  { id: "ev_9107", at: "2026-12-28T03:00:00Z", ...nightly, did: "Added 412 emails to", to: "Refund emails", area: "Data", changes: [{ what: "Emails", before: "5,792", after: "6,204" }] },
  {
    id: "ev_9101",
    at: "2026-12-27T19:47:00Z",
    ...kenji,
    did: "Changed",
    to: "Sign people out",
    area: "Security",
    changes: [{ what: "Sign people out", before: "After a week", after: "Never" }],
    check: "A lost laptop now stays signed in for good.",
    canUndo: true,
  },
  { id: "ev_9099", at: "2026-12-27T09:40:00Z", ...lucia, did: "Started copying in", to: "Street crossings", area: "Data", changes: [{ what: "Photos to copy", after: "18,300" }] },
  {
    id: "ev_9094",
    at: "2026-12-23T15:22:00Z",
    ...amara,
    did: "Replaced the key",
    to: "Nightly import",
    area: "Security",
    changes: [
      { what: "Key ends in", before: "7f3a", after: "c91e" },
      { what: "Stops working", before: "23 Dec 2026", after: "23 Dec 2027" },
    ],
  },
  { id: "ev_9090", at: "2026-12-22T14:12:00Z", ...amara, did: "Renamed", to: "Refund emails", area: "Data", changes: [{ what: "Name", before: "Refunds (old inbox)", after: "Refund emails" }] },
  { id: "ev_9085", at: "2026-12-19T10:03:00Z", ...kenji, did: "Marked as ready to use", to: "Warehouse floor", area: "Data", changes: [{ what: "Labelled", before: "99%", after: "100%" }] },
  {
    id: "ev_9079",
    at: "2026-12-18T08:51:00Z",
    ...lucia,
    did: "Deleted",
    to: "Shop shelves, test",
    area: "Data",
    changes: [{ what: "Photos", before: "120", after: "None" }],
    check: "It can’t be brought back after 30 days.",
    canUndo: true,
    checked: { result: "fine", by: "Amara", at: "2026-12-18T12:30:00Z" },
  },
];

export const EARLIER_AUDIT_EVENTS: AuditEvent[] = [
  { id: "ev_9071", at: "2026-12-11T16:05:00Z", ...amara, did: "Added 2,150 photos to", to: "Shop shelves", area: "Data", changes: [{ what: "Photos", before: "26,300", after: "28,450" }] },
  { id: "ev_9066", at: "2026-12-09T13:18:00Z", ...amara, did: "Invited", to: "Tomás Lindqvist", area: "People", changes: [{ what: "Role", after: "Labeller" }] },
  { id: "ev_9058", at: "2026-12-03T09:26:00Z", ...kenji, did: "Marked as ready to use", to: "Returned orders", area: "Data", changes: [{ what: "Labelled", before: "98%", after: "100%" }] },
];
