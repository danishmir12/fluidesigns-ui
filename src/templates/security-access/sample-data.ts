/**
 * Shared playground data for the Security and access kit: one hospital group
 * running private models inside the EU. Its sign-in rule, roles, where its data
 * lives, its keys, the vendor's certificates and the audit log. Every company
 * and person is made up.
 */
import type { AuditCategory, AuditEvent } from "@/library/audit-export/types";
import type { Certification } from "@/library/certification-shelf/types";
import type { CustodyKey } from "@/library/key-custody/types";
import type { ResidencyData, ResidencySite, ResidencyZone } from "@/library/residency-map/types";
import type { MatrixGroup, MatrixRole, RoleGrant } from "@/library/role-matrix/types";
import type { SignOnDomain, SignOnPerson, SignOnProvider } from "@/library/sign-on-policy/types";

const face = (id: string) => `https://images.unsplash.com/${id}?w=96&h=96&fit=crop&crop=faces&q=70`;

/** "Today" for the sample, so server and browser agree. */
export const TODAY = "2026-12-22";

export const WORKSPACE = { name: "Calder Health", meta: "Private assistant for 412 clinicians and staff" };
export const VIEWER_EMAIL = "maren.holt@calderhealth.org";

/* ---- Sign-on ---- */
export const PROVIDER: SignOnProvider = { name: "Entra ID", protocol: "SAML 2.0", certificateEnds: "2027-09-14" };
/** The same provider with its signing certificate about to end. */
export const PROVIDER_ENDING: SignOnProvider = { ...PROVIDER, certificateEnds: "2027-01-08" };

export const DOMAINS: SignOnDomain[] = [
  { id: "main", name: "calderhealth.org", verified: true },
  { id: "research", name: "calder-research.eu", verified: false, record: { type: "TXT", host: "_signin.calder-research.eu", value: "signin-verify=7f3a91c04be2" } },
];

export const PEOPLE: SignOnPerson[] = [
  { email: "amara.okafor@calderhealth.org", name: "Amara Okafor", avatarUrl: face("photo-1544005313-94ddf0286df2"), group: "Clinical leads", role: "Reviewer" },
  { email: "tomas.reis@calderhealth.org", name: "Tomás Reis", avatarUrl: face("photo-1507003211169-0a1dd7228f2d"), group: "ML platform", role: "Builder" },
  { email: VIEWER_EMAIL, name: "Maren Holt", avatarUrl: face("photo-1573496359142-b8d87734a5a2"), group: "Security", role: "Owner", emergency: true },
  { email: "jonas.lind@calder-research.eu", name: "Jonas Lind", avatarUrl: face("photo-1500648767791-00dcc994a43e"), group: "Research partners", role: "Member" },
];

/* ---- Roles ---- */
const member = (i: number) => ({ name: PEOPLE[i].name, avatarUrl: PEOPLE[i].avatarUrl });
export const ROLES: MatrixRole[] = [
  { id: "owner", name: "Owner", count: 2, locked: true, members: [member(2)] },
  { id: "builder", name: "Builder", count: 14, members: [member(1), { name: "Leo Brandt" }] },
  { id: "reviewer", name: "Reviewer", count: 38, members: [member(0), { name: "Priya Nair", avatarUrl: face("photo-1534528741775-53994a69daeb") }] },
  { id: "member", name: "Member", count: 358, members: [member(3), { name: "Sofie Maas" }, { name: "Ada Kroll" }] },
];
/** Owner, Builder, Reviewer, Member. */
const grants = (owner: RoleGrant, builder: RoleGrant, reviewer: RoleGrant, member: RoleGrant) => ({ owner, builder, reviewer, member });
export const PERMISSIONS: MatrixGroup[] = [
  {
    title: "Models",
    permissions: [
      { id: "chat", label: "Use the assistant", grants: grants("yes", "yes", "yes", "yes") },
      { id: "deploy", label: "Put a model live", grants: grants("yes", "ask", "no", "no") },
      { id: "tune", label: "Tune on our data", grants: grants("yes", "yes", "no", "no") },
    ],
  },
  {
    title: "Data",
    permissions: [
      { id: "read-chats", label: "Read others' chats", sensitive: true, grants: grants("ask", "no", "ask", "no") },
      { id: "sources", label: "Connect a source", grants: grants("yes", "yes", "ask", "no") },
      { id: "export-data", label: "Export answers", grants: grants("yes", "ask", "yes", "no") },
    ],
  },
  {
    title: "Security",
    permissions: [
      { id: "people", label: "Invite and remove people", grants: grants("yes", "no", "no", "no") },
      { id: "log", label: "Export the audit log", grants: grants("yes", "no", "ask", "no") },
    ],
  },
];

/* ---- Where data lives ---- */
export interface ResidencySample {
  zone: ResidencyZone;
  zoneLabel: string;
  sites: ResidencySite[];
  data: ResidencyData[];
}
const dataIn = (own: string, main: string, backup: string): ResidencyData[] => [
  { id: "chats", label: "Prompts and answers", home: main, copy: backup, kept: "30 days" },
  { id: "files", label: "Connected files", home: own, copy: main, kept: "Until deleted" },
  { id: "weights", label: "Tuned model weights", home: main, copy: backup, kept: "Until deleted" },
  { id: "log", label: "Audit log", home: backup, copy: own, kept: "7 years" },
  { id: "telemetry", label: "Usage counts", home: main, kept: "13 months" },
];
export const RESIDENCY: Record<"eu" | "us" | "in", ResidencySample> = {
  eu: {
    zone: "eu",
    zoneLabel: "the EU",
    sites: [
      { id: "rotterdam", name: "Rotterdam", operator: "Your own servers", lon: 4.48, lat: 51.92, open: true, labelSide: "top" },
      { id: "frankfurt", name: "Frankfurt", operator: "Your cloud account", lon: 8.68, lat: 50.11, open: true, labelSide: "right" },
      { id: "stockholm", name: "Stockholm", operator: "Your cloud account", lon: 18.07, lat: 59.33, open: true, labelSide: "right" },
      { id: "london", name: "London", operator: "Vendor support desk", lon: -0.13, lat: 51.5, open: false, blocked: 3, labelSide: "left" },
      { id: "virginia", name: "Virginia", operator: "Vendor cloud", lon: -77.4, lat: 39, open: false, blocked: 11 },
      { id: "singapore", name: "Singapore", operator: "Vendor cloud", lon: 103.8, lat: 1.35, open: false },
    ],
    data: dataIn("rotterdam", "frankfurt", "stockholm"),
  },
  us: {
    zone: "us",
    zoneLabel: "the United States",
    sites: [
      { id: "columbus", name: "Columbus", operator: "Your own servers", lon: -83, lat: 39.96, open: true, labelSide: "left" },
      { id: "virginia", name: "Virginia", operator: "Your cloud account", lon: -77.4, lat: 39, open: true, labelSide: "bottom" },
      { id: "oregon", name: "Oregon", operator: "Your cloud account", lon: -121.2, lat: 45.6, open: true, labelSide: "right" },
      { id: "montreal", name: "Montreal", operator: "Vendor cloud", lon: -73.57, lat: 45.5, open: false, blocked: 2, labelSide: "left" },
      { id: "frankfurt", name: "Frankfurt", operator: "Vendor cloud", lon: 8.68, lat: 50.11, open: false },
    ],
    data: dataIn("columbus", "virginia", "oregon"),
  },
  in: {
    zone: "in",
    zoneLabel: "India",
    sites: [
      { id: "bengaluru", name: "Bengaluru", operator: "Your own servers", lon: 77.59, lat: 12.97, open: true, labelSide: "right" },
      { id: "mumbai", name: "Mumbai", operator: "Your cloud account", lon: 72.88, lat: 19.08, open: true, labelSide: "left" },
      { id: "hyderabad", name: "Hyderabad", operator: "Your cloud account", lon: 78.49, lat: 17.39, open: true, labelSide: "right" },
      { id: "singapore", name: "Singapore", operator: "Vendor cloud", lon: 103.8, lat: 1.35, open: false, blocked: 6 },
      { id: "virginia", name: "Virginia", operator: "Vendor cloud", lon: -77.4, lat: 39, open: false },
    ],
    data: dataIn("bengaluru", "mumbai", "hyderabad"),
  },
};

/* ---- Keys ---- */
export const KEYS: CustodyKey[] = [
  { id: "content", name: "Content key", protects: "Prompts and answers", holder: "you", keptIn: "your cloud key store", fingerprint: "a41f7c09e2", rotatedAt: "2026-10-27", rotateEvery: 90 },
  { id: "weights", name: "Model key", protects: "Tuned model weights", holder: "hardware", keptIn: "hardware module, Rotterdam", fingerprint: "3be806d15f", rotatedAt: "2026-10-01", rotateEvery: 90 },
  { id: "telemetry", name: "Service key", protects: "Usage counts", holder: "vendor", keptIn: "vendor key store, Frankfurt", fingerprint: "c5d2914a70", rotatedAt: "2026-12-02", rotateEvery: 30 },
];
/** The same keys, with one past its date. */
export const KEYS_OVERDUE: CustodyKey[] = KEYS.map((k) => (k.id === "content" ? { ...k, rotatedAt: "2026-09-11" } : k));

/** Stand-in for the key service: a new fingerprint made from the old one. */
export const nextFingerprint = (old: string) => {
  let seed = 7;
  for (const c of old) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  let out = "";
  while (out.length < 10) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    out += (seed >>> 28).toString(16);
  }
  return out;
};

/* ---- Certificates ---- */
export const CERTIFICATIONS: Certification[] = [
  {
    id: "iso27001",
    name: "ISO 27001",
    short: "ISO 27001",
    about: "There is a working system for keeping information secure, and someone outside checked it.",
    current: { from: "2025-06-16", to: "2028-06-15" },
    earlier: [{ from: "2022-06-16", to: "2025-06-15" }],
    auditor: "Lindqvist Assurance",
    scope: "Model hosting, support and all three EU sites",
    url: "https://example.com/certificates/iso-27001",
  },
  {
    id: "soc2",
    name: "SOC 2 Type II",
    short: "SOC 2",
    about: "The security controls were not only designed but worked every day of the audit period.",
    current: { from: "2026-02-01", to: "2027-01-31" },
    earlier: [
      { from: "2024-02-01", to: "2025-01-31" },
      { from: "2025-02-01", to: "2026-01-31" },
    ],
    auditor: "Harrow & Finch CPAs",
    scope: "Security, availability and confidentiality",
  },
  {
    id: "nen7510",
    name: "NEN 7510",
    short: "NEN 7510",
    about: "The Dutch standard for keeping patient information secure.",
    current: { from: "2025-11-03", to: "2028-11-02" },
    auditor: "Lindqvist Assurance",
    scope: "Everything that touches patient records",
  },
  {
    id: "iso42001",
    name: "ISO 42001",
    short: "ISO 42001",
    about: "AI systems are built and watched under a managed process, from data to retirement.",
    current: { from: "2027-03-01", to: "2030-02-28" },
    auditor: "Lindqvist Assurance",
    scope: "Model tuning, testing and release",
  },
];
/** The same shelf after the SOC 2 period ended without a new audit. */
export const CERTIFICATIONS_LAPSED: Certification[] = CERTIFICATIONS.map((c) =>
  c.id === "soc2" ? { ...c, current: { from: "2025-02-01", to: "2026-01-31" }, earlier: [{ from: "2023-08-01", to: "2024-07-31" }] } : c,
);

/* ---- Audit log ---- */
export const AUDIT_CATEGORIES: AuditCategory[] = [
  { id: "signin", label: "Sign-ins" },
  { id: "access", label: "Roles and access" },
  { id: "data", label: "Data" },
  { id: "keys", label: "Keys" },
];

type Pattern = Pick<AuditEvent, "actor" | "action" | "category" | "target" | "result" | "ip">;
const [amara, tomas, maren, jonas] = PEOPLE.map((p) => p.email);
const PATTERNS: Pattern[] = [
  { actor: amara, action: "session.started", category: "signin", target: "Entra ID", result: "allowed", ip: "192.0.2.41" },
  { actor: tomas, action: "session.started", category: "signin", target: "Entra ID", result: "allowed", ip: "192.0.2.17" },
  { actor: tomas, action: "source.connected", category: "data", target: "Discharge letters, 2024 to 2026", result: "allowed", ip: "192.0.2.17" },
  { actor: "tuning-job", action: "data.read", category: "data", target: "Discharge letters, de-identified", result: "allowed", ip: "10.20.4.8" },
  { actor: amara, action: "chat.read", category: "data", target: "Chat 8841, approved by Maren Holt", result: "allowed", ip: "192.0.2.41" },
  { actor: jonas, action: "session.started", category: "signin", target: "Email link", result: "allowed", ip: "198.51.100.23" },
  { actor: maren, action: "role.assigned", category: "access", target: "Sofie Maas to Reviewer", result: "allowed", ip: "192.0.2.5" },
  { actor: jonas, action: "chat.read", category: "data", target: "Chat 9017", result: "refused", ip: "198.51.100.23" },
  { actor: "vendor-support", action: "data.export", category: "data", target: "Prompts to London", result: "refused", ip: "203.0.113.90" },
  { actor: "rotation-job", action: "key.rotated", category: "keys", target: "Service key", result: "allowed", ip: "10.20.4.2" },
  { actor: maren, action: "session.started", category: "signin", target: "Hardware key", result: "allowed", ip: "192.0.2.5" },
];
/** 90 days of made-up events, the same on every load. */
export const AUDIT_EVENTS: AuditEvent[] = Array.from({ length: 268 }, (_, i) => {
  const p = PATTERNS[(i * 7 + (i % 5) * 3) % PATTERNS.length];
  // Spread over 90 days up to this morning.
  const at = new Date(Date.parse(`${TODAY}T08:52:00Z`) - i * 8.03 * 3_600_000 - ((i * 37) % 50) * 60_000);
  return { ...p, id: `e${i}`, at: at.toISOString().replace(".000", "") };
});
