/** Playground data for the Access table and Sign-in rules: the same made-up team, and the keys it uses. */
import type { AccessGrant, AccessMember } from "@/library/access-table/types";
import type { SignInRule } from "@/library/sign-in-rules/types";
import { PEOPLE } from "@/lib/annotation-samples";

export const ACCESS_NOW = "2026-12-28T17:05:00Z";
export const ACCESS_ROLES = ["Admin", "Reviewer", "Labeller", "Viewer"];
export const ACCESS_LEVELS = ["No access", "Can view", "Can label", "Can edit"];

const face = (id: string) => PEOPLE.find((p) => p.id === id)?.avatarUrl;
const grants = (kitchens: string, calls: string, emails: string, clinic: string): AccessGrant[] => [
  { id: "ds_home_kitchens", name: "Home kitchens", level: kitchens },
  { id: "ds_support_calls", name: "Support calls, autumn", level: calls },
  { id: "ds_refund_emails", name: "Refund emails", level: emails },
  { id: "ds_clinic", name: "Clinic bookings", level: clinic },
];
const [NONE, VIEW, LABEL, EDIT] = ACCESS_LEVELS;

export const ACCESS_MEMBERS: AccessMember[] = [
  {
    id: "tl",
    name: "Tomás Lindqvist",
    kind: "person",
    about: "tomas@example.com",
    role: "Admin",
    signsInWith: "Password only",
    problem: "Tomás hasn’t set up two-step sign-in.",
    fix: "Send reminder",
    lastSeen: "2026-12-28T16:58:00Z",
    grants: grants(NONE, LABEL, LABEL, EDIT),
    devices: [
      { id: "d1", name: "Chrome on Windows", place: "Malmö", lastSeen: "2026-12-28T16:58:00Z" },
      { id: "d2", name: "Phone, Android", place: "Malmö", lastSeen: "2026-12-14T07:20:00Z" },
    ],
  },
  {
    id: "ao",
    name: "Amara Okafor",
    kind: "person",
    avatarUrl: face("ao"),
    about: "Owns the team, so the role can’t be changed.",
    role: "Admin",
    signsInWith: "Company sign-on",
    lastSeen: "2026-12-28T16:20:00Z",
    grants: grants(EDIT, EDIT, EDIT, EDIT),
    devices: [{ id: "d1", name: "Chrome on a Mac", place: "Lagos", lastSeen: "2026-12-28T16:20:00Z", current: true }],
    locked: true,
  },
  {
    id: "kw",
    name: "Kenji Watanabe",
    kind: "person",
    avatarUrl: face("kw"),
    about: "kenji@example.com",
    role: "Admin",
    signsInWith: "Company sign-on",
    lastSeen: "2026-12-28T16:42:00Z",
    grants: grants(EDIT, EDIT, VIEW, NONE),
    devices: [
      { id: "d1", name: "Chrome on Windows", place: "Osaka", lastSeen: "2026-12-28T11:05:00Z" },
      { id: "d2", name: "Firefox on Linux", place: "Warsaw", lastSeen: "2026-12-28T16:42:00Z" },
    ],
  },
  {
    id: "key_nightly",
    name: "Nightly import",
    kind: "key",
    about: "Adds new refund emails every night. Ends in c91e.",
    role: "Labeller",
    signsInWith: "Key from 23 Dec",
    lastSeen: "2026-12-28T03:00:00Z",
    grants: grants(NONE, NONE, EDIT, NONE),
  },
  {
    id: "lr",
    name: "Lucía Romero",
    kind: "person",
    avatarUrl: face("lr"),
    about: "lucia@example.com",
    role: "Reviewer",
    signsInWith: "Company sign-on",
    lastSeen: "2026-12-27T19:47:00Z",
    grants: grants(LABEL, EDIT, EDIT, VIEW),
    devices: [{ id: "d1", name: "Safari on a Mac", place: "Madrid", lastSeen: "2026-12-27T19:47:00Z" }],
  },
  {
    id: "key_dashboard",
    name: "Sales dashboard",
    kind: "key",
    about: "Reads counts for the weekly report. Ends in 04b2.",
    role: "Viewer",
    signsInWith: "Key from Oct 2024",
    problem: "This key is over two years old.",
    fix: "Replace key",
    lastSeen: "2026-12-21T06:00:00Z",
    grants: grants(VIEW, VIEW, VIEW, NONE),
  },
  {
    id: "io",
    name: "Ines Oliveira",
    kind: "person",
    about: "ines@example.com, invited 22 Dec.",
    role: "Viewer",
    signsInWith: "Invited",
    grants: grants(VIEW, NONE, NONE, NONE),
  },
];

export const SIGN_IN_RULES: SignInRule[] = [
  {
    id: "two-step",
    name: "Two-step sign-in",
    about: "A code as well as a password",
    value: true,
    count: 5,
    missing: [
      { id: "tl", name: "Tomás Lindqvist", why: "Password only", fix: "Send reminder" },
      { id: "io", name: "Ines Oliveira", why: "Invited, not here yet", fix: "Send reminder" },
    ],
  },
  {
    id: "sso",
    name: "Company sign-on",
    about: "People use their work account",
    value: true,
    count: 5,
    missing: [{ id: "tl", name: "Tomás Lindqvist", why: "Password only", fix: "Send reminder" }],
    effects: { off: "Everyone needs a password again." },
  },
  {
    id: "sign-out",
    name: "Sign people out",
    about: "They sign in again after this long",
    options: ["After a day", "After a week", "After a month", "Never"],
    off: "Never",
    value: "Never",
    count: 5,
    effects: { "After a day": "3 people are signed out tonight.", "After a week": "1 person is signed out today.", "After a month": "Nobody is signed out today." },
  },
  {
    id: "new-place",
    name: "Check new places",
    about: "A code when someone signs in from somewhere new",
    value: false,
    count: 5,
    effects: { on: "Kenji is asked for a code in Warsaw." },
  },
  {
    id: "keys",
    name: "Replace old keys",
    about: "A key stops working after this long",
    options: ["After 90 days", "After a year", "Never"],
    off: "Never",
    value: "After a year",
    count: 2,
    unit: "keys",
    missing: [{ id: "key_dashboard", name: "Sales dashboard", kind: "key", why: "From Oct 2024", fix: "Replace key" }],
    effects: { "After 90 days": "Sales dashboard stops working today.", Never: "Old keys keep working." },
  },
];
