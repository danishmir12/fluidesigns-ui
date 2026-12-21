import { Archive, ArrowDownUp, Copy, Download, Eye, FileSpreadsheet, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { AvatarStack, Progress, Rating, StatusBadge, Tag, type AvatarPerson, type StatusTone, type TagHue } from "./data-table";
import type {
  DataTableBulkAction,
  DataTableColumn,
  DataTableFilter,
  DataTableRowAction,
  DataTableRowButton,
  DataTableToolbarAction,
  DataTableProps,
} from "./types";

export type AccountStatus = "Active" | "Trial" | "Past due" | "Paused" | "Churned";

export interface Account {
  id: string;
  name: string;
  email: string;
  plan: "Starter" | "Growth" | "Scale" | "Enterprise";
  status: AccountStatus;
  mrr: number;
  seats: number;
  region: string;
  owner: string;
  lastActive: string;
  createdAt: string;
}

const STATUS_TONE: Record<AccountStatus, StatusTone> = {
  Active: "success",
  Trial: "info",
  "Past due": "warning",
  Paused: "neutral",
  Churned: "danger",
};

export const ACCOUNTS: Account[] = [
  { id: "ACC-1042", name: "Northwind Logistics", email: "ops@northwind.io", plan: "Enterprise", status: "Active", mrr: 12400, seats: 184, region: "EU West", owner: "Priya Raman", lastActive: "2026-12-16", createdAt: "2023-04-11" },
  { id: "ACC-1043", name: "Halcyon Health", email: "it@halcyon.health", plan: "Scale", status: "Active", mrr: 4820, seats: 62, region: "US East", owner: "Marcus Lee", lastActive: "2026-12-17", createdAt: "2024-01-22" },
  { id: "ACC-1044", name: "Brightline Studio", email: "hello@brightline.studio", plan: "Growth", status: "Trial", mrr: 0, seats: 9, region: "APAC", owner: "Aiko Tan", lastActive: "2026-12-15", createdAt: "2026-12-02" },
  { id: "ACC-1045", name: "Ferro & Finch", email: "finance@ferrofinch.com", plan: "Growth", status: "Past due", mrr: 1180, seats: 21, region: "UK", owner: "Priya Raman", lastActive: "2026-12-09", createdAt: "2024-08-30" },
  { id: "ACC-1046", name: "Quanta Robotics", email: "admin@quanta.ai", plan: "Enterprise", status: "Active", mrr: 18950, seats: 310, region: "US West", owner: "Daniel Okafor", lastActive: "2026-12-17", createdAt: "2022-11-03" },
  { id: "ACC-1047", name: "Mellow Coffee Co.", email: "team@mellow.coffee", plan: "Starter", status: "Paused", mrr: 0, seats: 3, region: "EU Central", owner: "Lena Fischer", lastActive: "2026-10-28", createdAt: "2025-03-14" },
  { id: "ACC-1048", name: "Arcadia Learning", email: "it@arcadia.edu", plan: "Scale", status: "Active", mrr: 6240, seats: 95, region: "US East", owner: "Marcus Lee", lastActive: "2026-12-16", createdAt: "2023-09-01" },
  { id: "ACC-1049", name: "Tidewater Energy", email: "procurement@tidewater.energy", plan: "Enterprise", status: "Churned", mrr: 0, seats: 0, region: "UK", owner: "Daniel Okafor", lastActive: "2026-08-12", createdAt: "2021-06-19" },
  { id: "ACC-1050", name: "Pixel & Pine", email: "studio@pixelpine.co", plan: "Starter", status: "Active", mrr: 49, seats: 2, region: "APAC", owner: "Aiko Tan", lastActive: "2026-12-14", createdAt: "2025-11-20" },
  { id: "ACC-1051", name: "Kestrel Analytics", email: "billing@kestrel.dev", plan: "Growth", status: "Active", mrr: 1490, seats: 28, region: "EU West", owner: "Lena Fischer", lastActive: "2026-12-17", createdAt: "2024-05-07" },
  { id: "ACC-1052", name: "Orbital Freight", email: "systems@orbitalfreight.com", plan: "Scale", status: "Past due", mrr: 3960, seats: 48, region: "US Central", owner: "Priya Raman", lastActive: "2026-12-05", createdAt: "2023-12-12" },
  { id: "ACC-1053", name: "Lumen Legal", email: "ops@lumenlegal.law", plan: "Growth", status: "Trial", mrr: 0, seats: 14, region: "US East", owner: "Marcus Lee", lastActive: "2026-12-16", createdAt: "2026-12-08" },
  { id: "ACC-1054", name: "Saffron Kitchens", email: "owner@saffronkitchens.in", plan: "Starter", status: "Active", mrr: 99, seats: 5, region: "APAC", owner: "Aiko Tan", lastActive: "2026-12-13", createdAt: "2025-07-02" },
  { id: "ACC-1055", name: "Vector Biolabs", email: "it@vectorbio.com", plan: "Enterprise", status: "Active", mrr: 22300, seats: 402, region: "US West", owner: "Daniel Okafor", lastActive: "2026-12-17", createdAt: "2022-02-17" },
  { id: "ACC-1056", name: "Nordlys Outdoor", email: "web@nordlys.no", plan: "Growth", status: "Churned", mrr: 0, seats: 0, region: "EU North", owner: "Lena Fischer", lastActive: "2026-07-30", createdAt: "2024-02-26" },
  { id: "ACC-1057", name: "Cobalt Insurance", email: "vendor@cobalt.insure", plan: "Scale", status: "Active", mrr: 7810, seats: 120, region: "UK", owner: "Priya Raman", lastActive: "2026-12-15", createdAt: "2023-03-09" },
  { id: "ACC-1058", name: "Juniper Media", email: "tech@junipermedia.tv", plan: "Growth", status: "Active", mrr: 1720, seats: 33, region: "US Central", owner: "Marcus Lee", lastActive: "2026-12-11", createdAt: "2024-10-15" },
  { id: "ACC-1059", name: "Atlas Civic", email: "digital@atlascivic.gov", plan: "Enterprise", status: "Paused", mrr: 0, seats: 76, region: "US East", owner: "Daniel Okafor", lastActive: "2026-11-02", createdAt: "2023-07-24" },
  { id: "ACC-1060", name: "Hollow Oak Games", email: "dev@hollowoak.gg", plan: "Starter", status: "Trial", mrr: 0, seats: 4, region: "EU Central", owner: "Lena Fischer", lastActive: "2026-12-17", createdAt: "2026-12-12" },
  { id: "ACC-1061", name: "Meridian Partners", email: "it@meridianpartners.com", plan: "Scale", status: "Active", mrr: 5300, seats: 70, region: "US West", owner: "Aiko Tan", lastActive: "2026-12-16", createdAt: "2023-05-18" },
  { id: "ACC-1062", name: "Riverstone Dental", email: "office@riverstone.dental", plan: "Starter", status: "Past due", mrr: 49, seats: 3, region: "US Central", owner: "Marcus Lee", lastActive: "2026-11-29", createdAt: "2025-09-03" },
  { id: "ACC-1063", name: "Glasshouse Ventures", email: "ops@glasshouse.vc", plan: "Growth", status: "Active", mrr: 1260, seats: 18, region: "EU West", owner: "Priya Raman", lastActive: "2026-12-12", createdAt: "2024-12-01" },
  { id: "ACC-1064", name: "Solstice Retail", email: "ecom@solstice.shop", plan: "Scale", status: "Active", mrr: 4150, seats: 54, region: "APAC", owner: "Aiko Tan", lastActive: "2026-12-17", createdAt: "2023-10-27" },
  { id: "ACC-1065", name: "Waypoint Mobility", email: "fleet@waypoint.io", plan: "Enterprise", status: "Active", mrr: 15700, seats: 228, region: "EU Central", owner: "Daniel Okafor", lastActive: "2026-12-16", createdAt: "2022-08-08" },
];

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatCurrency = (n: number) => currency.format(n);
export const formatDate = (iso: string) => date.format(new Date(`${iso}T00:00:00Z`));

/* Solid "logo" tiles, picked deterministically from the name so a customer
   always keeps the same colour. Deep, slightly muted hues that hold white text. */
const TILE_COLOURS = ["#2a4bd7", "#0e7c6b", "#b4530c", "#9f1f5c", "#5b3fb5", "#1f2937", "#0369a1", "#4d7c0f"];

function tileColour(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TILE_COLOURS[h % TILE_COLOURS.length];
}

/** Month-over-month MRR change in percent, derived from the id so it is stable. */
export function mrrChange(row: Account): number | null {
  if (!row.mrr) return null;
  const n = Number(row.id.slice(-2));
  const v = ((n * 37) % 23) - 6;
  return v === 0 ? 1.2 : v + ((n % 10) / 10);
}

export const PLAN_HUE: Record<Account["plan"], TagHue> = {
  Starter: "slate",
  Growth: "teal",
  Scale: "blue",
  Enterprise: "violet",
};

/** A stable 30-day MRR series for the sparkline, ending at the current MRR. */
export function mrrSeries(row: Account): number[] {
  const change = mrrChange(row) ?? 0;
  const n = Number(row.id.slice(-2));
  const start = 1 - change / 100;
  return Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const wobble = (Math.sin((i + n) * 1.3) * 0.22 + Math.sin(i * 0.7 + n) * 0.12) * (Math.abs(change) / 100);
    return start + (1 - start) * t + (i === 11 ? 0 : wobble);
  });
}

/** Sparkline points for a 64×20 box, as an SVG `points` string. */
export function sparkPoints(series: number[], w = 64, h = 20): string {
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  return series
    .map((v, i) => `${((i / (series.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`)
    .join(" ");
}

function Trend({ row }: { row: Account }) {
  const v = mrrChange(row);
  if (v === null) return <span style={{ color: "#a4a7ae" }}>—</span>;
  const dir = v > 0 ? "up" : v < 0 ? "down" : "flat";
  const points = sparkPoints(mrrSeries(row));
  const last = points.split(" ").pop()!.split(",");
  return (
    <span className="fdt-trend" data-dir={dir}>
      <svg width="64" height="20" viewBox="0 0 64 20" aria-hidden>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r="2" fill="currentColor" />
      </svg>
      <span className="fdt-trend-value">
        <span className="fdt-trend-arrow" aria-hidden>
          {dir === "up" ? "▲" : "▼"}
        </span>
        {dir === "up" ? "+" : "−"}
        {Math.abs(v).toFixed(1)}%
      </span>
    </span>
  );
}

/* People on each account. Some have photos, some fall back to their initial,
   which is how real teams look. Photos: Unsplash (free to use). */
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=64&h=64&fit=crop&crop=faces&q=80`;
export const PEOPLE: Record<string, AvatarPerson> = {
  "Priya Raman": { name: "Priya Raman", src: photo("1494790108377-be9c29b29330") },
  "Marcus Lee": { name: "Marcus Lee", src: photo("1507003211169-0a1dd7228f2d") },
  "Aiko Tan": { name: "Aiko Tan", src: photo("1544005313-94ddf0286df2") },
  "Daniel Okafor": { name: "Daniel Okafor", src: photo("1500648767791-00dcc994a43e") },
  "Lena Fischer": { name: "Lena Fischer" },
  "Omar Haddad": { name: "Omar Haddad", src: photo("1506794778202-cad84cf45f1d") },
  "Sofia Marin": { name: "Sofia Marin" },
  "Jonas Berg": { name: "Jonas Berg", src: photo("1599566150163-29194dcaad36") },
  "Chen Wei": { name: "Chen Wei" },
  "Ruth Adler": { name: "Ruth Adler", src: photo("1438761681033-6461ffad8d80") },
  "Ben Carter": { name: "Ben Carter" },
  "Elif Kaya": { name: "Elif Kaya", src: photo("1534528741775-53994a69daeb") },
  "Theo Martin": { name: "Theo Martin", src: photo("1539571696357-5a69c17a67c6") },
  "Maya Singh": { name: "Maya Singh" },
};
const HELPERS = Object.keys(PEOPLE).slice(5);

const seed = (row: Account) => Number(row.id.slice(-2));

/** The account team: the owner first, then up to five others. Stable per account. */
export function accountTeam(row: Account): AvatarPerson[] {
  const n = seed(row);
  const size = row.status === "Churned" ? 1 : 1 + ((n * 7) % 6);
  const names = [row.owner];
  for (let i = 0; names.length < size; i++) {
    const name = HELPERS[(n * 3 + i * 5) % HELPERS.length];
    if (!names.includes(name)) names.push(name);
  }
  return names.map((name) => PEOPLE[name] ?? { name });
}

/** Onboarding steps done, out of 5. */
export function onboardingSteps(row: Account): number {
  const n = seed(row);
  if (row.status === "Churned") return n % 3;
  if (row.status === "Trial") return 1 + (n % 3);
  if (row.status === "Paused" || row.status === "Past due") return 2 + (n % 3);
  return n % 4 === 0 ? 4 : 5;
}

/** Latest customer-satisfaction score, 1 to 5. Trials have none yet. */
export function csatScore(row: Account): number | null {
  if (row.status === "Trial") return null;
  const n = seed(row);
  if (row.status === "Churned") return 2;
  if (row.status === "Past due" || row.status === "Paused") return 3 + (n % 2);
  return n % 3 === 0 ? 4 : 5;
}

/** Text that shortens with an ellipsis when its column is narrowed. */
const TRUNCATE = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /[a-z]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export const ACCOUNT_COLUMNS: DataTableColumn<Account>[] = [
  {
    id: "name",
    header: "Customer",
    accessor: (r) => r.name,
    sortable: true,
    hideable: false,
    minWidth: 240,
    cell: (r) => (
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <span
          aria-hidden
          style={{
            display: "grid",
            placeItems: "center",
            width: 24,
            height: 24,
            flex: "none",
            borderRadius: 6,
            background: tileColour(r.name),
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: "0.02em",
            boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.08)",
          }}
        >
          {initials(r.name)}
        </span>
        <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1.3 }}>
          <span style={{ fontWeight: 500, ...TRUNCATE }}>{r.name}</span>
          <span className="fdt-secondary" style={TRUNCATE}>
            {r.email}
          </span>
        </span>
      </div>
    ),
  },
  {
    id: "plan",
    header: "Plan",
    accessor: (r) => r.plan,
    sortable: true,
    width: 120,
    cell: (r) => <Tag hue={PLAN_HUE[r.plan]}>{r.plan}</Tag>,
  },
  {
    id: "team",
    header: "Team",
    accessor: (r) => accountTeam(r).length,
    sortable: true,
    width: 150,
    searchable: false,
    cell: (r) => <AvatarStack people={accountTeam(r)} max={5} />,
  },
  {
    id: "status",
    header: "Status",
    accessor: (r) => r.status,
    sortable: true,
    width: 130,
    cell: (r) => (
      <StatusBadge tone={STATUS_TONE[r.status]} dot soft>
        {r.status}
      </StatusBadge>
    ),
  },
  {
    id: "mrr",
    header: "MRR",
    accessor: (r) => r.mrr,
    sortable: true,
    align: "right",
    width: 110,
    cell: (r) => (r.mrr ? formatCurrency(r.mrr) : <span style={{ color: "#a4a7ae" }}>—</span>),
  },
  {
    id: "change",
    header: "30-day trend",
    accessor: (r) => mrrChange(r),
    sortable: true,
    align: "left",
    width: 150,
    searchable: false,
    cell: (r) => <Trend row={r} />,
  },
  {
    id: "onboarding",
    header: "Onboarding",
    accessor: (r) => onboardingSteps(r),
    sortable: true,
    width: 140,
    searchable: false,
    cell: (r) => <Progress value={onboardingSteps(r)} max={5} label={`Onboarding steps done for ${r.name}`} />,
  },
  {
    id: "csat",
    header: "CSAT",
    accessor: (r) => csatScore(r),
    sortable: true,
    width: 120,
    searchable: false,
    cell: (r) => {
      const v = csatScore(r);
      return v === null ? <span style={{ color: "#a4a7ae" }}>—</span> : <Rating value={v} />;
    },
  },
  { id: "seats", header: "Seats", accessor: (r) => r.seats, sortable: true, align: "right", width: 90 },
  { id: "region", header: "Region", accessor: (r) => r.region, sortable: true, width: 120 },
  {
    id: "lastActive",
    header: "Last active",
    accessor: (r) => r.lastActive,
    sortable: true,
    width: 130,
    searchable: false,
    cell: (r) => formatDate(r.lastActive),
  },
];

export const ACCOUNT_FILTERS: DataTableFilter<Account>[] = [
  {
    id: "status",
    label: "Status",
    options: ["Active", "Trial", "Past due", "Paused", "Churned"].map((s) => ({ label: s, value: s })),
    predicate: (row, v) => row.status === v,
  },
  {
    id: "plan",
    label: "Plan",
    options: ["Starter", "Growth", "Scale", "Enterprise"].map((s) => ({ label: s, value: s })),
    predicate: (row, v) => row.plan === v,
  },
];

export function accountRowActions(onAction: (label: string, row: Account) => void): (row: Account) => DataTableRowAction<Account>[] {
  return (row) => [
    { label: "View account", icon: <Eye size={14} />, onSelect: (r) => onAction("View", r) },
    { label: "Edit details", icon: <Pencil size={14} />, onSelect: (r) => onAction("Edit", r) },
    { label: "Copy account ID", icon: <Copy size={14} />, onSelect: (r) => onAction("Copy ID", r) },
    {
      label: "Delete account",
      icon: <Trash2 size={14} />,
      destructive: true,
      disabled: row.status === "Active" && row.plan === "Enterprise",
      onSelect: (r) => onAction("Delete", r),
    },
  ];
}

export function accountRowButton(onAction: (label: string, row: Account) => void): DataTableRowButton<Account> {
  return { label: "View", icon: <Eye size={13} aria-hidden />, onSelect: (r) => onAction("View", r) };
}

export function accountBulkActions(onAction: (label: string, ids: string[]) => void): DataTableBulkAction[] {
  return [
    { label: "Export", icon: <Download size={14} />, onSelect: (ids) => onAction("Export", ids) },
    { label: "Archive", icon: <Archive size={14} />, onSelect: (ids) => onAction("Archive", ids) },
    { label: "Delete", icon: <Trash2 size={14} />, destructive: true, onSelect: (ids) => onAction("Delete", ids) },
  ];
}

export function accountPrimaryAction(onAction: (label: string) => void): DataTableToolbarAction {
  return { label: "Add customer", icon: <Plus size={14} aria-hidden />, onSelect: () => onAction("Add customer") };
}

export function accountToolbarMenu(onAction: (label: string) => void): DataTableProps<Account>["toolbarMenu"] {
  return {
    label: "Import / Export",
    icon: <ArrowDownUp size={14} aria-hidden />,
    items: [
      { label: "Import from CSV", icon: <Upload size={14} />, onSelect: () => onAction("Import from CSV") },
      { label: "Export as CSV", icon: <Download size={14} />, onSelect: () => onAction("Export as CSV") },
      { label: "Export to Sheets", icon: <FileSpreadsheet size={14} />, onSelect: () => onAction("Export to Sheets") },
    ],
  };
}

export function AccountDetails({ row }: { row: Account }) {
  const item = (label: string, value: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ color: "#717680", fontSize: 12 }}>{label}</span>
      <span style={{ fontSize: 13 }}>{value}</span>
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(140px, 1fr))", gap: 16, maxWidth: 760 }}>
      {item("Account ID", row.id)}
      {item("Billing email", row.email)}
      {item("Customer since", formatDate(row.createdAt))}
      {item("Annual value", formatCurrency(row.mrr * 12))}
    </div>
  );
}
