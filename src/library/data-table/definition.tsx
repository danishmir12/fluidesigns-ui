"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { ComponentDefinition, CodeTab } from "@/registry/types";
import { SOURCES } from "@/generated/sources";
import { hasValue } from "@/lib/axis";
import { byText, nth } from "@/lib/demo";
import { cssBlock, diff, escapeHtml, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import {
  DATA_TABLE_BASE_TOKENS,
  DATA_TABLE_SIZES,
  DATA_TABLE_VARIANTS,
  DATA_TABLE_VARIANT_CONFLICTS,
  DataTable,
  normalizeVariants,
  resolveDataTableTokens,
  dataTableTokensToStyle,
} from "./data-table";
import type { DataTableSize, DataTableTokens, DataTableVariant } from "./types";
import {
  ACCOUNTS,
  ACCOUNT_COLUMNS,
  ACCOUNT_FILTERS,
  AccountDetails,
  accountBulkActions,
  accountPrimaryAction,
  accountTeam,
  accountToolbarMenu,
  csatScore,
  onboardingSteps,
  accountRowActions,
  accountRowButton,
  PLAN_HUE,
  formatCurrency,
  formatDate,
} from "./sample-data";

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

export type TableState =
  | "hover"
  | "selected"
  | "focus"
  | "disabled"
  | "loading"
  | "empty"
  | "error";

export type TableConfig = {
  /** Comma-separated stack of variants ("" = default), e.g. "borderless,striped". */
  variant: string;
  size: DataTableSize;
  /** Comma-separated states ("" = default), e.g. "hover,selected". */
  state: string;
  align: "left" | "center";
  showHeader: boolean;
  searchable: boolean;
  filters: boolean;
  filterLayout: "separate" | "combined";
  primaryAction: boolean;
  toolbarMenu: boolean;
  selectable: boolean;
  expandable: boolean;
  rowActions: boolean;
  rowButton: boolean;
  stickyActions: boolean;
  resizableColumns: boolean;
  showRowNumbers: boolean;
  columnVisibility: boolean;
  pagination: boolean;
  pageSize: number;
  stickyHeader: boolean;
  scrollHeight: number;
} & { [K in keyof DataTableTokens]: DataTableTokens[K] };

const TOKEN_KEYS = Object.keys(DATA_TABLE_BASE_TOKENS) as (keyof DataTableTokens)[];

/** Smaller table for the short clips on the Previews page. */
const CLIP_TABLE: Partial<TableConfig> = {
  size: "compact",
  showHeader: false,
  searchable: false,
  filters: false,
  columnVisibility: false,
  primaryAction: false,
  toolbarMenu: false,
};

export const TABLE_DEFAULTS: TableConfig = {
  variant: "",
  size: "default",
  state: "",
  align: "left",
  showHeader: true,
  searchable: true,
  filters: true,
  filterLayout: "combined",
  primaryAction: true,
  toolbarMenu: true,
  selectable: true,
  expandable: true,
  rowActions: true,
  rowButton: true,
  stickyActions: true,
  resizableColumns: true,
  showRowNumbers: false,
  columnVisibility: true,
  pagination: true,
  pageSize: 8,
  stickyHeader: true,
  scrollHeight: 0,
  ...resolveDataTableTokens("default", "default"),
};

const FONT_OPTIONS = [
  { label: "Inherit (Geist)", value: "inherit" },
  { label: "System UI", value: "ui-sans-serif, system-ui, sans-serif" },
  { label: "Serif", value: "Georgia, 'Times New Roman', serif" },
  { label: "Monospace", value: "ui-monospace, SFMono-Regular, Menlo, monospace" },
];

const NEUTRAL_SWATCHES = ["#ffffff", "#fafafa", "#f5f5f5", "#f0f0f1", "#e9e9eb", "transparent"];
const TINT_SWATCHES = ["#fafafa", "#f5f5f5", "#f5f7fe", "#eaeffd", "#ecfdf3", "#fffaeb"];
const LINE_SWATCHES = ["#e9e9eb", "#f0f0f1", "#e4e4e7", "#d5d7da", "#181d27"];
const INK_SWATCHES = ["#181d27", "#414651", "#535862", "#717680"];
const ACCENT_SWATCHES = ["#2a4bd7", "#171717", "#18794e", "#7c3aed", "#c42b2b"];

const has = hasValue;

export function variantList(c: Pick<TableConfig, "variant">): DataTableVariant[] {
  return normalizeVariants(c.variant.split(",").filter(Boolean) as DataTableVariant[]);
}

/** Value for the `variant` prop: a single string, or an array when variants are stacked. */
function variantProp(c: TableConfig): DataTableVariant | DataTableVariant[] {
  const list = variantList(c);
  return list.length === 0 ? "default" : list.length === 1 ? list[0] : list;
}

function systemState(c: TableConfig): "loading" | "empty" | "error" | undefined {
  return (["loading", "empty", "error"] as const).find((s) => has(c.state, s));
}

function tokensOf(c: TableConfig): DataTableTokens {
  const t = {} as Record<string, unknown>;
  for (const k of TOKEN_KEYS) t[k] = c[k];
  return t as unknown as DataTableTokens;
}

export function tableTokenOverrides(c: TableConfig): Partial<DataTableTokens> {
  return diff(tokensOf(c), resolveDataTableTokens(c.size, variantList(c)), TOKEN_KEYS);
}

/* -------------------------------------------------------------------------- */
/*                                   Preview                                  */
/* -------------------------------------------------------------------------- */

function TablePreview({ config: c, infoSlot }: { config: TableConfig; infoSlot?: HTMLElement | null }) {
  const [log, setLog] = useState<string | null>(null);
  const overrides = useMemo(() => tableTokenOverrides(c), [c]);
  const rowActions = useMemo(() => accountRowActions((a, r) => setLog(`${a}: ${r.name}`)), []);
  const rowButton = useMemo(() => accountRowButton((a, r) => setLog(`${a}: ${r.name}`)), []);
  const bulkActions = useMemo(
    () => accountBulkActions((a, ids) => setLog(`${a}: ${ids.length} account${ids.length === 1 ? "" : "s"}`)),
    [],
  );
  const primaryAction = useMemo(() => accountPrimaryAction((a) => setLog(a)), []);
  const toolbarMenu = useMemo(() => accountToolbarMenu((a) => setLog(a)), []);
  const status = systemState(c) ?? "ready";

  const table = (
      <DataTable
        key={`${c.state}-${c.pageSize}`}
        data={has(c.state, "empty") ? [] : ACCOUNTS}
        columns={ACCOUNT_COLUMNS}
        getRowId={(r) => r.id}
        size={c.size}
        variant={variantProp(c)}
        tokens={overrides}
        status={status}
        align={c.align}
        title={c.showHeader ? "Customers" : undefined}
        count={c.showHeader ? ACCOUNTS.length : undefined}
        description={c.showHeader ? "Accounts billed this cycle across all regions." : undefined}
        searchable={c.searchable}
        searchPlaceholder="Search customers…"
        filters={c.filters ? ACCOUNT_FILTERS : []}
        filterLayout={c.filterLayout}
        primaryAction={c.primaryAction ? primaryAction : undefined}
        toolbarMenu={c.toolbarMenu ? toolbarMenu : undefined}
        selectable={c.selectable}
        defaultSelectedIds={has(c.state, "selected") ? ["ACC-1043", "ACC-1046"] : []}
        isRowDisabled={has(c.state, "disabled") ? (r) => r.status === "Churned" || r.status === "Paused" : undefined}
        bulkActions={bulkActions}
        rowActions={c.rowActions ? rowActions : undefined}
        rowButton={c.rowButton ? rowButton : undefined}
        showRowNumbers={c.showRowNumbers}
        stickyActions={c.stickyActions}
        resizableColumns={c.resizableColumns}
        renderExpanded={c.expandable ? (r) => <AccountDetails row={r} /> : undefined}
        columnVisibility={c.columnVisibility}
        pagination={c.pagination}
        pageSize={c.pageSize}
        stickyHeader={c.stickyHeader}
        maxHeight={c.scrollHeight > 0 ? c.scrollHeight : undefined}
        previewHoverRowId={has(c.state, "hover") ? "ACC-1043" : undefined}
        previewFocusRowId={has(c.state, "focus") ? "ACC-1044" : undefined}
        onRetry={() => setLog("Retry requested")}
      />
  );
  const info = (
      <div className="h-5 text-xs text-subtle" aria-live="polite">
        {log ? (
          <span>
            Last action → <span className="font-medium text-ink">{log}</span>
          </span>
        ) : (
          "Try sorting, searching, selecting rows, expanding a row or the row menu. Arrow keys move between rows; Space selects; Enter expands."
        )}
      </div>
  );
  if (infoSlot !== undefined) return <>{table}{infoSlot && createPortal(info, infoSlot)}</>;
  return (
    <div className="flex w-full flex-col gap-3">
      {table}
      {info}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Code gen                                  */
/* -------------------------------------------------------------------------- */

const SAMPLE = ACCOUNTS.slice(0, 6);

function usageProps(c: TableConfig): Record<string, PropValue> {
  const overrides = tableTokenOverrides(c);
  const tokenLiteral = objectLiteral(overrides as Record<string, unknown>);
  const status = systemState(c);
  return {
    data: raw(has(c.state, "empty") ? "[]" : "accounts"),
    columns: raw("columns"),
    getRowId: raw("(row) => row.id"),
    size: c.size !== "default" ? c.size : undefined,
    variant: (() => {
      const v = variantProp(c);
      return Array.isArray(v) ? raw(JSON.stringify(v).replace(/,/g, ", ")) : v !== "default" ? v : undefined;
    })(),
    tokens: tokenLiteral ? raw(tokenLiteral) : undefined,
    status,
    align: c.align !== "left" ? c.align : undefined,
    title: c.showHeader ? "Customers" : undefined,
    count: c.showHeader ? raw("accounts.length") : undefined,
    description: c.showHeader ? "Accounts billed this cycle across all regions." : undefined,
    searchable: c.searchable ? undefined : false,
    searchPlaceholder: c.searchable ? "Search customers…" : undefined,
    filters: c.filters ? raw("filters") : undefined,
    filterLayout: c.filters && c.filterLayout === "combined" ? "combined" : undefined,
    toolbarMenu: c.toolbarMenu ? raw("toolbarMenu") : undefined,
    primaryAction: c.primaryAction ? raw("primaryAction") : undefined,
    selectable: c.selectable ? undefined : false,
    defaultSelectedIds: has(c.state, "selected") ? raw(`["ACC-1043", "ACC-1046"]`) : undefined,
    isRowDisabled: has(c.state, "disabled") ? raw(`(row) => row.status === "Churned" || row.status === "Paused"`) : undefined,
    bulkActions: c.selectable ? raw("bulkActions") : undefined,
    rowActions: c.rowActions ? raw("rowActions") : undefined,
    rowButton: c.rowButton ? raw("rowButton") : undefined,
    showRowNumbers: c.showRowNumbers ? true : undefined,
    stickyActions: (c.rowButton || c.rowActions) && !c.stickyActions ? false : undefined,
    resizableColumns: c.resizableColumns ? true : undefined,
    renderExpanded: c.expandable ? raw("(row) => <AccountDetails row={row} />") : undefined,
    columnVisibility: c.columnVisibility ? undefined : false,
    pagination: c.pagination ? undefined : false,
    pageSize: c.pagination && c.pageSize !== 10 ? c.pageSize : undefined,
    stickyHeader: c.stickyHeader ? undefined : false,
    maxHeight: c.scrollHeight > 0 ? c.scrollHeight : undefined,
    onRetry: has(c.state, "error") ? raw("() => window.location.reload()") : undefined,
  };
}

function usageFile(c: TableConfig, importPath: string): string {
  const rowsLiteral = SAMPLE.map(
    (a) =>
      `  {\n    id: ${JSON.stringify(a.id)}, name: ${JSON.stringify(a.name)}, email: ${JSON.stringify(a.email)}, plan: ${JSON.stringify(a.plan)}, status: ${JSON.stringify(a.status)},\n    mrr: ${a.mrr}, seats: ${a.seats}, region: ${JSON.stringify(a.region)}, lastActive: ${JSON.stringify(a.lastActive)}, onboarding: ${onboardingSteps(a)}, csat: ${csatScore(a)},\n    team: [\n${accountTeam(a).map((p) => `      { name: ${JSON.stringify(p.name)}${p.src ? `, src: ${JSON.stringify(p.src)}` : ""} },`).join("\n")}\n    ],\n  },`,
  ).join("\n");
  const cssStates = [has(c.state, "hover") && "Row hover", has(c.state, "focus") && "Focus"].filter(Boolean);
  const stateNote = cssStates.length
    ? `\n// ${cssStates.join(" and ")} ${cssStates.length > 1 ? "are interaction states" : "is an interaction state"} handled by CSS (:hover / :focus-visible); no prop is needed.\n`
    : "";
  return `"use client";

import { Archive, ${c.toolbarMenu ? "ArrowDownUp, " : ""}Download, Eye, Pencil, ${c.primaryAction ? "Plus, " : ""}Trash2${c.toolbarMenu ? ", Upload" : ""} } from "lucide-react";
import {
  AvatarStack,
  DataTable,
  Progress,
  Rating,
  StatusBadge,
  Tag,
  type AvatarPerson,
  type StatusTone,
  type TagHue,
} from "${importPath}/data-table";
import type {
  DataTableBulkAction,
  DataTableColumn,
  DataTableFilter,
  DataTableRowAction,${c.rowButton ? "\n  DataTableRowButton," : ""}${c.primaryAction ? "\n  DataTableToolbarAction," : ""}${c.toolbarMenu ? "\n  DataTableProps," : ""}
} from "${importPath}/types";

type Status = "Active" | "Trial" | "Past due" | "Paused" | "Churned";

interface Account {
  id: string;
  name: string;
  email: string;
  plan: string;
  status: Status;
  mrr: number;
  seats: number;
  region: string;
  lastActive: string;
  /** Onboarding steps done, out of 5. */
  onboarding: number;
  /** Customer satisfaction, 1 to 5; null before the first survey. */
  csat: number | null;
  /** Account team, owner first. Photos are optional: without one the avatar shows an initial. */
  team: AvatarPerson[];
}

const accounts: Account[] = [
${rowsLiteral}
];

const tone: Record<Status, StatusTone> = {
  Active: "success",
  Trial: "info",
  "Past due": "warning",
  Paused: "neutral",
  Churned: "danger",
};

const planHue: Record<string, TagHue> = { Starter: "slate", Growth: "teal", Scale: "blue", Enterprise: "violet" };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const columns: DataTableColumn<Account>[] = [
  {
    id: "name",
    header: "Customer",
    accessor: (r) => r.name,
    sortable: true,
    hideable: false,
    minWidth: 220,
    cell: (r) => (
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.3 }}>
        <span style={{ fontWeight: 500 }}>{r.name}</span>
        <span className="fdt-secondary">{r.email}</span>
      </div>
    ),
  },
  { id: "plan", header: "Plan", accessor: (r) => r.plan, sortable: true, width: 120, cell: (r) => <Tag hue={planHue[r.plan]}>{r.plan}</Tag> },
  {
    id: "status",
    header: "Status",
    accessor: (r) => r.status,
    sortable: true,
    width: 130,
    cell: (r) => (
      <StatusBadge tone={tone[r.status]} dot soft>
        {r.status}
      </StatusBadge>
    ),
  },
  { id: "mrr", header: "MRR", accessor: (r) => r.mrr, sortable: true, align: "right", width: 110, cell: (r) => usd.format(r.mrr) },
  { id: "team", header: "Team", accessor: (r) => r.team.length, sortable: true, width: 150, searchable: false, cell: (r) => <AvatarStack people={r.team} max={5} /> },
  {
    id: "onboarding",
    header: "Onboarding",
    accessor: (r) => r.onboarding,
    sortable: true,
    width: 140,
    cell: (r) => <Progress value={r.onboarding} max={5} label={\`Onboarding steps done for \${r.name}\`} />,
  },
  { id: "csat", header: "CSAT", accessor: (r) => r.csat, sortable: true, width: 120, cell: (r) => (r.csat === null ? "—" : <Rating value={r.csat} />) },
  { id: "seats", header: "Seats", accessor: (r) => r.seats, sortable: true, align: "right", width: 90 },
  { id: "region", header: "Region", accessor: (r) => r.region, sortable: true, width: 120 },
  { id: "lastActive", header: "Last active", accessor: (r) => r.lastActive, sortable: true, width: 130 },
];

const filters: DataTableFilter<Account>[] = [
  {
    id: "status",
    label: "Status",
    options: (["Active", "Trial", "Past due", "Paused", "Churned"] as const).map((s) => ({ label: s, value: s })),
    predicate: (row, value) => row.status === value,
  },
  {
    id: "plan",
    label: "Plan",
    options: ["Starter", "Growth", "Scale", "Enterprise"].map((p) => ({ label: p, value: p })),
    predicate: (row, value) => row.plan === value,
  },
];

const rowActions = (row: Account): DataTableRowAction<Account>[] => [
  { label: "View account", icon: <Eye size={14} />, onSelect: (r) => console.log("view", r.id) },
  { label: "Edit details", icon: <Pencil size={14} />, onSelect: (r) => console.log("edit", r.id) },
  { label: "Delete account", icon: <Trash2 size={14} />, destructive: true, disabled: row.status === "Active", onSelect: (r) => console.log("delete", r.id) },
];

${c.primaryAction ? `const primaryAction: DataTableToolbarAction = { label: "Add customer", icon: <Plus size={14} />, onSelect: () => console.log("add customer") };

` : ""}${c.toolbarMenu ? `const toolbarMenu: DataTableProps<Account>["toolbarMenu"] = {
  label: "Import / Export",
  icon: <ArrowDownUp size={14} />,
  items: [
    { label: "Import from CSV", icon: <Upload size={14} />, onSelect: () => console.log("import") },
    { label: "Export as CSV", icon: <Download size={14} />, onSelect: () => console.log("export") },
  ],
};

` : ""}${c.rowButton ? `const rowButton: DataTableRowButton<Account> = { label: "View", onSelect: (r) => console.log("open", r.id) };

` : ""}const bulkActions: DataTableBulkAction[] = [
  { label: "Export", icon: <Download size={14} />, onSelect: (ids) => console.log("export", ids) },
  { label: "Archive", icon: <Archive size={14} />, onSelect: (ids) => console.log("archive", ids) },
  { label: "Delete", icon: <Trash2 size={14} />, destructive: true, onSelect: (ids) => console.log("delete", ids) },
];

function AccountDetails({ row }: { row: Account }) {
  return (
    <div style={{ display: "flex", gap: 32, fontSize: 13 }}>
      <div><div style={{ color: "#a3a3a3", fontSize: 12 }}>Account ID</div>{row.id}</div>
      <div><div style={{ color: "#a3a3a3", fontSize: 12 }}>Billing email</div>{row.email}</div>
      <div><div style={{ color: "#a3a3a3", fontSize: 12 }}>Annual value</div>{usd.format(row.mrr * 12)}</div>
    </div>
  );
}
${stateNote}
export function CustomersTable() {
  return (
    <DataTable
${jsxProps(usageProps(c))}
    />
  );
}
`;
}

function themeVars(c: TableConfig): Record<string, string | number> {
  const style = dataTableTokensToStyle(tokensOf(c)) as Record<string, string | number>;
  return style;
}

const STAR_PATH = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z";

/** Static markup for the avatar stack, progress and rating cells (HTML export). */
function avatarsHtml(r: (typeof SAMPLE)[number]): string {
  const team = accountTeam(r);
  const shown = team.length > 5 ? team.slice(0, 4) : team;
  const label = team.length <= 2 ? team.map((p) => p.name).join(" and ") : `${team.slice(0, 2).map((p) => p.name).join(", ")} and ${team.length - 2} more`;
  return `<span class="fdt-avatars" role="img" aria-label="${escapeHtml(label)}">${shown
    .map((p) => (p.src ? `<span class="fdt-avatar" data-photo><img src="${p.src}" alt="" loading="lazy"></span>` : `<span class="fdt-avatar">${p.name[0]}</span>`))
    .join("")}${team.length > shown.length ? `<span class="fdt-avatar fdt-avatar--more">+${team.length - shown.length}</span>` : ""}</span>`;
}
function progressHtml(value: number, max = 5): string {
  return `<span class="fdt-progress"${value >= max ? " data-complete" : ""}><span class="fdt-progress-value">${value}/${max}</span><span class="fdt-progress-track" role="progressbar" aria-label="Onboarding" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}"><span class="fdt-progress-fill" style="width:${(value / max) * 100}%"></span></span></span>`;
}
function ratingHtml(value: number | null, max = 5): string {
  if (value === null) return "—";
  const star = (on: boolean) => `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"${on ? " data-on" : ""}><path d="${STAR_PATH}"/></svg>`;
  return `<span class="fdt-rating" role="img" aria-label="${value} out of ${max}">${Array.from({ length: max }, (_, i) => star(i < value)).join("")}</span>`;
}

function htmlFile(c: TableConfig): string {
  const t = tokensOf(c);
  const classes = [
    "fdt",
    t.showOuterBorder && "fdt--outer",
    t.showRowDividers && "fdt--rows",
    t.showColumnDividers && "fdt--cols",
    t.striped && "fdt--striped",
    t.uppercaseHeader && "fdt--upper",
    t.roundedHeader && "fdt--pill-header",
    c.stickyHeader && "fdt--sticky",
    c.stickyActions && "fdt--sticky-actions",
  ]
    .filter(Boolean)
    .join(" ");
  const toneOf: Record<string, string> = { Active: "success", Trial: "info", "Past due": "warning", Paused: "neutral", Churned: "danger" };
  const a = c.align;
  const th = (label: string, key: string, align: string = a) =>
    `          <th class="fdt-th" data-align="${align}" aria-sort="none"><button type="button" class="fdt-sort" data-key="${key}">${label}</button></th>`;
  const colCount = 9 + (c.selectable ? 1 : 0) + (c.showRowNumbers ? 1 : 0) + (c.rowButton ? 1 : 0);
  const rows = SAMPLE.map((r, i) => {
    const disabled = has(c.state, "disabled") && (r.status === "Churned" || r.status === "Paused");
    const selected = has(c.state, "selected") && (r.id === "ACC-1043" || r.id === "ACC-1046");
    return `        <tr class="fdt-row"${selected ? " data-selected" : ""}${disabled ? " data-disabled" : ""} tabindex="-1">
${c.selectable ? `          <td class="fdt-td fdt-td--icon"><input type="checkbox" class="fdt-checkbox" aria-label="Select ${escapeHtml(r.name)}"${selected ? " checked" : ""}${disabled ? " disabled" : ""}></td>\n` : ""}${c.showRowNumbers ? `          <td class="fdt-td fdt-td--num" data-value="${i + 1}">${i + 1}</td>\n` : ""}          <td class="fdt-td" data-align="${a}" data-value="${escapeHtml(r.name)}"><span style="font-weight:500">${escapeHtml(r.name)}</span><span class="fdt-secondary">${escapeHtml(r.email)}</span></td>
          <td class="fdt-td" data-align="${a}" data-value="${r.plan}"><span class="fdt-tag" data-hue="${PLAN_HUE[r.plan]}">${r.plan}</span></td>
          <td class="fdt-td" data-align="${a}" data-value="${r.status}"><span class="fdt-badge" data-tone="${toneOf[r.status]}" data-soft><span class="fdt-badge-dot" aria-hidden="true"></span>${r.status}</span></td>
          <td class="fdt-td" data-align="right" data-value="${r.mrr}">${formatCurrency(r.mrr)}</td>
          <td class="fdt-td" data-align="${a}" data-value="${accountTeam(r).length}">${avatarsHtml(r)}</td>
          <td class="fdt-td" data-align="${a}" data-value="${onboardingSteps(r)}">${progressHtml(onboardingSteps(r))}</td>
          <td class="fdt-td" data-align="${a}" data-value="${csatScore(r) ?? 0}">${ratingHtml(csatScore(r))}</td>
          <td class="fdt-td" data-align="right" data-value="${r.seats}">${r.seats}</td>
          <td class="fdt-td" data-align="${a}" data-value="${r.lastActive}">${formatDate(r.lastActive)}</td>
${c.rowButton ? `          <td class="fdt-td fdt-td--actions"><div class="fdt-actions"><button type="button" class="fdt-btn fdt-row-btn"${disabled ? " disabled" : ""}>View</button></div></td>\n` : ""}        </tr>`;
  }).join("\n");

  const body =
    has(c.state, "loading")
      ? `        <tr class="fdt-row fdt-row--skeleton"><td class="fdt-td" colspan="${colCount}"><span class="fdt-skeleton" style="width:60%"></span></td></tr>\n        <tr class="fdt-row fdt-row--skeleton"><td class="fdt-td" colspan="${colCount}"><span class="fdt-skeleton" style="width:45%"></span></td></tr>`
      : has(c.state, "empty")
        ? `        <tr><td class="fdt-td fdt-message" colspan="${colCount}"><div class="fdt-message-inner"><div class="fdt-message-title">No records yet</div><div class="fdt-message-text">When records are created they will appear here.</div></div></td></tr>`
        : has(c.state, "error")
          ? `        <tr><td class="fdt-td fdt-message" colspan="${colCount}"><div class="fdt-message-inner" role="alert"><div class="fdt-message-title">Couldn’t load data</div><div class="fdt-message-text">Something went wrong while fetching records.</div><button type="button" class="fdt-btn">Try again</button></div></td></tr>`
          : rows;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Customers</title>
  <link rel="stylesheet" href="data-table.css" />
  <link rel="stylesheet" href="fluidesigns-theme.css" />
  <style>body { margin: 40px; font-family: system-ui, sans-serif; }</style>
</head>
<body>
  <div class="${classes}" id="customers">
    <div class="fdt-frame">
    <div class="fdt-toolbar">
${c.showHeader ? `      <div class="fdt-heading">\n        <div class="fdt-title">Customers<span class="fdt-count">${SAMPLE.length}</span></div>\n        <div class="fdt-description">Accounts billed this cycle across all regions.</div>\n      </div>\n` : ""}      <div class="fdt-tools">
${c.searchable ? `        <label class="fdt-search"><input type="search" placeholder="Search customers…" aria-label="Search rows" /></label>\n` : ""}${c.filters ? `        <button type="button" class="fdt-btn">Filter</button>\n` : ""}${c.toolbarMenu ? `        <button type="button" class="fdt-btn">Import / Export</button>\n` : ""}${c.primaryAction ? `        <button type="button" class="fdt-btn fdt-btn--primary">Add customer</button>\n` : ""}      </div>
    </div>
      <div class="fdt-scroll-wrap">
      <div class="fdt-scroll"${c.scrollHeight > 0 ? ` style="max-height:${c.scrollHeight}px"` : ""}>
      <table class="fdt-table">
        <thead>
          <tr>
${c.selectable ? `          <th class="fdt-th fdt-th--icon"><input type="checkbox" class="fdt-checkbox" aria-label="Select all rows" data-select-all></th>\n` : ""}${c.showRowNumbers ? `          <th class="fdt-th fdt-th--num" scope="col">#</th>\n` : ""}${th("Customer", "name")}
${th("Plan", "plan")}
${th("Status", "status")}
${th("MRR", "mrr", "right")}
${th("Team", "team")}
${th("Onboarding", "onboarding")}
${th("CSAT", "csat")}
${th("Seats", "seats", "right")}
${th("Last active", "lastActive")}
${c.rowButton ? `          <th class="fdt-th fdt-th--actions" scope="col">Actions</th>\n` : ""}          </tr>
        </thead>
        <tbody>
${body}
        </tbody>
      </table>
      </div>
${c.rowButton && c.stickyActions ? `      <div class="fdt-pin-shadow" aria-hidden="true"></div>\n` : ""}      </div>
${c.pagination ? `      <div class="fdt-footer">\n        <div class="fdt-footer-meta"><span class="fdt-range">1–${SAMPLE.length} of ${SAMPLE.length}</span><span data-count>0 selected</span></div>\n        <nav class="fdt-pager" aria-label="Pagination"><button type="button" class="fdt-page-btn fdt-page-btn--step" aria-label="Previous page" disabled>&lsaquo;</button><button type="button" class="fdt-page-btn" aria-current="page">1</button><button type="button" class="fdt-page-btn fdt-page-btn--step" aria-label="Next page" disabled>&rsaquo;</button></nav>\n      </div>\n` : ""}    </div>
  </div>

  <script>
    // Progressive enhancement: sorting, search and row selection.
    (function () {
      var root = document.getElementById("customers");
      var tbody = root.querySelector("tbody");
      var rows = function () { return Array.prototype.slice.call(tbody.querySelectorAll("tr.fdt-row")); };
      var colIndex = function (th) { return Array.prototype.indexOf.call(th.parentNode.children, th); };

      root.querySelectorAll(".fdt-sort").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var th = btn.closest("th");
          var dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
          root.querySelectorAll("th[aria-sort]").forEach(function (h) { h.setAttribute("aria-sort", "none"); });
          th.setAttribute("aria-sort", dir);
          var i = colIndex(th);
          rows().sort(function (a, b) {
            var av = a.children[i].dataset.value, bv = b.children[i].dataset.value;
            var cmp = isNaN(av) || isNaN(bv) ? av.localeCompare(bv) : av - bv;
            return dir === "ascending" ? cmp : -cmp;
          }).forEach(function (r) { tbody.appendChild(r); });
        });
      });

      // Edge shadow on the pinned actions column while content is scrolled under it.
      var scroller = root.querySelector(".fdt-scroll");
      function edges() {
        var max = scroller.scrollWidth - scroller.clientWidth;
        scroller.toggleAttribute("data-overflow-start", scroller.scrollLeft > 1);
        scroller.toggleAttribute("data-overflow-end", scroller.scrollLeft < max - 1);
        var pinned = scroller.querySelector(".fdt-th--actions");
        scroller.parentNode.style.setProperty("--fdt-actions-w", pinned ? pinned.offsetWidth + "px" : "0px");
      }
      scroller.addEventListener("scroll", edges, { passive: true });
      window.addEventListener("resize", edges);
      edges();

      var search = root.querySelector(".fdt-search input");
      if (search) search.addEventListener("input", function () {
        var q = search.value.trim().toLowerCase();
        rows().forEach(function (r) { r.hidden = q && r.textContent.toLowerCase().indexOf(q) === -1; });
      });

      var all = root.querySelector("[data-select-all]");
      var count = root.querySelector("[data-count]");
      function sync() {
        var boxes = tbody.querySelectorAll(".fdt-checkbox:not(:disabled)");
        var checked = tbody.querySelectorAll(".fdt-checkbox:checked");
        rows().forEach(function (r) {
          var cb = r.querySelector(".fdt-checkbox");
          if (cb) r.toggleAttribute("data-selected", cb.checked);
        });
        if (all) { all.checked = checked.length && checked.length === boxes.length; all.indeterminate = checked.length > 0 && checked.length < boxes.length; }
        if (count) count.textContent = checked.length + " selected";
      }
      tbody.addEventListener("change", sync);
      if (all) all.addEventListener("change", function () {
        tbody.querySelectorAll(".fdt-checkbox:not(:disabled)").forEach(function (cb) { cb.checked = all.checked; });
        sync();
      });
      sync();
    })();
  </script>
</body>
</html>
`;
}

function tailwindFile(c: TableConfig): string {
  const t = tokensOf(c);
  const px = `px-[${t.cellPaddingX}px]`;
  const outer = t.showOuterBorder ? ` border border-[${t.borderColor}]` : "";
  const rowDiv = t.showRowDividers ? ` [&:not(:last-child)>td]:border-b [&>td]:border-[${t.dividerColor}]` : "";
  const colDiv = t.showColumnDividers ? ` [&>*:not(:last-child)]:border-r [&>*]:border-[${t.dividerColor}]` : "";
  const stripe = t.striped ? ` even:bg-[${t.stripeBackground}]` : "";
  const upper = t.uppercaseHeader ? " uppercase tracking-[0.04em]" : "";
  const align = c.align === "center" ? "text-center" : "text-left";
  const font = t.fontFamily !== "inherit" ? ` font-[${t.fontFamily.split(",")[0].replace(/'/g, "").trim().replace(/ /g, "_")}]` : "";
  const thCls = `h-[${t.headerHeight}px] ${px} ${align} text-[${t.headerFontSize}px] font-[${t.headerFontWeight}] text-[${t.headerColor}] bg-[${t.headerBackground}]${t.roundedHeader ? " first:rounded-l-[8px] last:rounded-r-[8px]" : ` border-b border-[${t.borderColor}]`} whitespace-nowrap${upper}${c.stickyHeader ? " sticky top-0 z-[1]" : ""}`;
  const tdCls = `h-[${t.rowHeight}px] ${px} py-[${t.cellPaddingY}px] whitespace-nowrap`;
  const badge: Record<string, string> = {
    Active: "bg-[#ecfdf3] text-[#067647]",
    Trial: "bg-[#f2f5fe] text-[#2a4bd7]",
    "Past due": "bg-[#fffaeb] text-[#b54708]",
    Paused: "bg-[#fafafa] text-[#414651]",
    Churned: "bg-[#fef3f2] text-[#b42318]",
  };
  const badgeCls = "inline-flex h-[24px] items-center gap-[6px] rounded-full pl-[8px] pr-[9px] text-[12px] font-medium leading-none";
  const dotCls = "size-[6px] rounded-full bg-current shadow-[0_0_0_3px_color-mix(in_srgb,currentColor_16%,transparent)]";
  const tag: Record<string, string> = {
    slate: "bg-[#f1f2f4] text-[#3f4652]",
    blue: "bg-[#eef2fe] text-[#2a4bd7]",
    violet: "bg-[#f3f0fd] text-[#5b3fb5]",
    teal: "bg-[#e8f6f2] text-[#0e6b5c]",
    amber: "bg-[#fdf2e5] text-[#9a4d0c]",
    rose: "bg-[#fdeef3] text-[#a3204f]",
  };
  const tagCls = "inline-flex h-[22px] items-center rounded-[6px] px-[8px] text-[12px] font-medium leading-none";
  const avatarCls = "-ml-[6px] grid size-[26px] place-items-center overflow-hidden rounded-full bg-white text-[11px] font-medium shadow-[0_0_0_2px_#fff]";
  const avatars = (r: (typeof SAMPLE)[number]) => {
    const team = accountTeam(r);
    const shown = team.length > 5 ? team.slice(0, 4) : team;
    return `<span className="inline-flex items-center pl-[6px] align-middle">${shown
      .map((p) => (p.src ? `<span className="${avatarCls}"><img src="${p.src}" alt="" className="size-full object-cover" /></span>` : `<span className="${avatarCls} ring-1 ring-inset ring-[#e4e4e7]">${p.name[0]}</span>`))
      .join("")}${team.length > shown.length ? `<span className="${avatarCls} bg-[#f4f4f5] text-[#717680]">+${team.length - shown.length}</span>` : ""}</span>`;
  };
  const progress = (v: number) =>
    `<span className="inline-flex items-center gap-[10px] align-middle"><span className="min-w-[24px] tabular-nums text-[#717680]">${v}/5</span><span className="relative h-[4px] w-[64px] overflow-hidden rounded-full bg-[#ebebec]"><span className="absolute inset-y-0 left-0 rounded-full bg-[${t.textColor}]" style={{ width: "${(v / 5) * 100}%" }} /></span></span>`;
  const numCls = `h-[${t.rowHeight}px] pl-[${t.cellPaddingX}px] text-left text-[#a3a3a3] tabular-nums`;
  const rows = SAMPLE.slice(0, 4)
    .map((r, i) => {
      const selected = has(c.state, "selected") && (r.id === "ACC-1043" || r.id === "ACC-1046");
      const bg = selected ? `bg-[${t.selectedBackground}]` : `bg-[${t.rowBackground}]${stripe}`;
      return `          <tr className="${bg} hover:bg-[${t.hoverBackground}] transition-colors${rowDiv}${colDiv}">
${c.showRowNumbers ? `            <td className="${numCls}">${i + 1}</td>\n` : ""}            <td className="${tdCls} ${align} font-medium">${r.name}</td>
            <td className="${tdCls} ${align}"><span className="${tagCls} ${tag[PLAN_HUE[r.plan]]}">${r.plan}</span></td>
            <td className="${tdCls} ${align}"><span className="${badgeCls} ${badge[r.status]}"><span aria-hidden className="${dotCls}" />${r.status}</span></td>
            <td className="${tdCls} text-right tabular-nums">${formatCurrency(r.mrr)}</td>
            <td className="${tdCls} ${align}">${avatars(r)}</td>
            <td className="${tdCls} ${align}">${progress(onboardingSteps(r))}</td>
${c.rowButton ? `            <td className="${tdCls} text-right${c.stickyActions ? ` sticky right-0 bg-[${t.rowBackground}] shadow-[inset_1px_0_0_${t.borderColor}]` : ""}"><button type="button" className="h-[28px] rounded-[7px] border border-[#e5e5e5] bg-white px-[10px] text-[12.5px] font-medium hover:bg-[#fafafa]">View</button></td>\n` : ""}          </tr>`;
    })
    .join("\n");
  return `// Static Tailwind CSS markup for the current configuration.
// For sorting, selection, pagination and menus use the React component (React tab).
export function CustomersTableStatic() {
  return (
    <div className="overflow-hidden rounded-[${t.radius}px]${outer} bg-[${t.rowBackground}]">
      <div className="overflow-x-auto${c.scrollHeight > 0 ? ` max-h-[${c.scrollHeight}px] overflow-y-auto` : ""}">
        <table className="w-full border-separate border-spacing-0 text-[${t.fontSize}px] font-[${t.fontWeight}] text-[${t.textColor}]${font}">
          <thead>
            <tr${colDiv ? ` className="${colDiv.trim()}"` : ""}>
${c.showRowNumbers ? `              <th scope="col" className="${thCls.replace(px, `pl-[${t.cellPaddingX}px]`)}">#</th>\n` : ""}              <th scope="col" className="${thCls}">Customer</th>
              <th scope="col" className="${thCls}">Plan</th>
              <th scope="col" className="${thCls}">Status</th>
              <th scope="col" className="${thCls.replace(align, "text-right")}">MRR</th>
              <th scope="col" className="${thCls}">Team</th>
              <th scope="col" className="${thCls}">Onboarding</th>
${c.rowButton ? `              <th scope="col" className="${thCls.replace(align, "text-right")}${c.stickyActions ? ` right-0 shadow-[inset_1px_0_0_${t.borderColor}]${c.stickyHeader ? "" : " sticky"}` : ""}">Actions</th>\n` : ""}            </tr>
          </thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
    </div>
  );
}
`;
}

function typedConfigFile(c: TableConfig): string {
  const overrides = objectLiteral(tableTokenOverrides(c) as Record<string, unknown>, "    ");
  return `import type { DataTableProps, DataTableTokens, DataTableVariant } from "@/components/fluidesigns/data-table/types";

/**
 * Shared table configuration generated from the Fluidesigns playground.
 * Spread it into any <DataTable /> to reuse this exact look.
 */
export const tokens: Partial<DataTableTokens> = ${overrides ?? "{}"};

export const tableConfig = {
  size: ${JSON.stringify(c.size)},
  variant: ${JSON.stringify(variantProp(c)).replace(/,/g, ", ")} as DataTableVariant | DataTableVariant[],
  align: ${JSON.stringify(c.align)},
  tokens,
  searchable: ${c.searchable},
  filterLayout: ${JSON.stringify(c.filterLayout)},
  selectable: ${c.selectable},
  showRowNumbers: ${c.showRowNumbers},
  stickyActions: ${c.stickyActions},
  resizableColumns: ${c.resizableColumns},
  columnVisibility: ${c.columnVisibility},
  pagination: ${c.pagination},
  pageSize: ${c.pageSize},
  stickyHeader: ${c.stickyHeader},${c.scrollHeight > 0 ? `\n  maxHeight: ${c.scrollHeight},` : ""}
} satisfies Partial<DataTableProps<unknown>>;

// Usage:
// <DataTable {...tableConfig} data={rows} columns={columns} getRowId={(r) => r.id} />
`;
}

function getCode(c: TableConfig): CodeTab[] {
  const src = (f: string) => SOURCES[`data-table/${f}`] ?? "";
  const theme = `/* Fluidesigns Data Table theme generated from the playground.\n   Load after data-table.css. Scope it to a class to theme a single table. */\n${cssBlock(".fdt", themeVars(c))}\n`;
  return [
    {
      id: "react",
      label: "React",
      note: "Works in React 18/19 projects whose bundler supports CSS imports (Vite, Next.js, Remix). Copy the three library files into components/fluidesigns/data-table/.",
      files: [
        { filename: "customers-table.tsx", language: "tsx", code: usageFile(c, "./data-table") },
        { filename: "data-table/data-table.tsx", language: "tsx", code: src("data-table.tsx") },
        { filename: "data-table/types.ts", language: "ts", code: src("types.ts") },
        { filename: "data-table/data-table.css", language: "css", code: src("data-table.css") },
      ],
    },
    {
      id: "next",
      label: "Next.js",
      note: "Tested in this Next.js 16 App Router project. The table is a Client Component; the page stays a Server Component.",
      files: [
        {
          filename: "app/customers/page.tsx",
          language: "tsx",
          code: `import { CustomersTable } from "@/components/customers-table";

export const metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <main style={{ padding: 32 }}>
      <CustomersTable />
    </main>
  );
}
`,
        },
        { filename: "components/customers-table.tsx", language: "tsx", code: usageFile(c, "@/components/fluidesigns/data-table") },
        {
          filename: "terminal",
          language: "bash",
          code: `npm install radix-ui lucide-react

# then copy the library files into your project:
# components/fluidesigns/data-table/data-table.tsx
# components/fluidesigns/data-table/types.ts
# components/fluidesigns/data-table/data-table.css
`,
        },
      ],
    },
    {
      id: "html",
      label: "HTML",
      note: "Semantic markup with the same stylesheet, plus a small script for sorting, search and selection. Menus, filters and expandable rows need the React component.",
      files: [
        { filename: "customers.html", language: "html", code: htmlFile(c) },
        { filename: "fluidesigns-theme.css", language: "css", code: theme },
      ],
    },
    {
      id: "css",
      label: "CSS",
      note: "The theme file holds every value you set in the playground. data-table.css is the shared component stylesheet.",
      files: [
        { filename: "fluidesigns-theme.css", language: "css", code: theme },
        { filename: "data-table.css", language: "css", code: src("data-table.css") },
      ],
    },
    {
      id: "tailwind",
      label: "Tailwind",
      note: "Static markup expressed with Tailwind v4 utility classes for this configuration. It is a visual starting point, not the interactive component.",
      files: [{ filename: "customers-table-static.tsx", language: "tsx", code: tailwindFile(c) }],
    },
    {
      id: "typescript",
      label: "TypeScript",
      note: "Prop and token types, plus a typed config object you can share across tables.",
      files: [
        { filename: "table-config.ts", language: "ts", code: typedConfigFile(c) },
        { filename: "data-table/types.ts", language: "ts", code: src("types.ts") },
      ],
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*                                 Definition                                 */
/* -------------------------------------------------------------------------- */

export const dataTableDefinition: ComponentDefinition<TableConfig> = {
  slug: "data-tables",
  name: "Data Table",
  description:
    "A dense, keyboard-friendly table for operational data. Sorting, search, filters, selection with bulk actions, expandable rows, row menus and pagination are built in; every visual value is a token.",
  defaults: TABLE_DEFAULTS,
  axes: {
    variants: {
      key: "variant",
      label: "Variant",
      mode: "multi",
      emptyLabel: "Default",
      hint: "Variants stack. Bordered can't be combined with Borderless or Minimal.",
      conflicts: DATA_TABLE_VARIANT_CONFLICTS,
      options: [
        { value: "bordered", label: "Bordered", description: "Full grid with column dividers" },
        { value: "borderless", label: "Borderless", description: "No outer frame or row lines" },
        { value: "striped", label: "Striped", description: "Alternating row backgrounds" },
        { value: "minimal", label: "Minimal", description: "Open layout, inset rounded header bar" },
      ],
    },
    sizes: {
      key: "size",
      label: "Size",
      mode: "single",
      hint: "One density at a time.",
      options: [
        { value: "dense", label: "Dense", description: "32px rows" },
        { value: "compact", label: "Compact", description: "40px rows" },
        { value: "default", label: "Default", description: "52px rows" },
        { value: "comfortable", label: "Comfortable", description: "64px rows" },
      ],
    },
    states: {
      key: "state",
      label: "State",
      mode: "multi",
      emptyLabel: "Default",
      groups: [
        { id: "interaction", label: "Interaction", mode: "multi", hint: "Combine freely" },
        { id: "system", label: "System", mode: "single", exclusive: true, hint: "Replaces the rows, so one at a time" },
      ],
      options: [
        { value: "hover", label: "Row hover", group: "interaction" },
        { value: "selected", label: "Selected rows", group: "interaction" },
        { value: "focus", label: "Focus", group: "interaction" },
        { value: "disabled", label: "Disabled rows", group: "interaction" },
        { value: "loading", label: "Loading", group: "system" },
        { value: "empty", label: "Empty", group: "system" },
        { value: "error", label: "Error", group: "system" },
      ],
    },
  },
  onChange: (key, value, next) => {
    if (key === "size") return DATA_TABLE_SIZES[value as DataTableSize] as Partial<TableConfig>;
    if (key === "variant") {
      // Reset every variant-owned token, then apply the new stack.
      const resolved = resolveDataTableTokens(next.size, variantList({ variant: String(value) }));
      const owned = new Set(Object.values(DATA_TABLE_VARIANTS).flatMap((t) => Object.keys(t))) as Set<keyof DataTableTokens>;
      const patch: Record<string, unknown> = {};
      for (const k of owned) patch[k] = resolved[k];
      return patch as Partial<TableConfig>;
    }
    return {};
  },
  controls: [
    {
      title: "Configuration",
      controls: [
        { type: "axis", axis: "variants", key: "variant", label: "Variant", hint: "Multi-select: variants stack" },
        { type: "axis", axis: "sizes", key: "size", label: "Size" },
        { type: "axis", axis: "states", key: "state", label: "State", hint: "Multi-select: interaction states combine" },
      ],
    },
    {
      title: "Density",
      controls: [
        { type: "slider", key: "rowHeight", label: "Row height", min: 28, max: 72, unit: "px" },
        { type: "slider", key: "headerHeight", label: "Header height", min: 28, max: 60, unit: "px" },
        { type: "slider", key: "cellPaddingX", label: "Column spacing", min: 6, max: 32, unit: "px", hint: "Horizontal cell padding" },
        { type: "slider", key: "cellPaddingY", label: "Cell padding", min: 0, max: 20, unit: "px", hint: "Vertical cell padding" },
      ],
    },
    {
      title: "Borders & shape",
      controls: [
        { type: "toggle", key: "showOuterBorder", label: "Outer border" },
        { type: "toggle", key: "showRowDividers", label: "Row dividers" },
        { type: "toggle", key: "showColumnDividers", label: "Column dividers" },
        { type: "toggle", key: "striped", label: "Striped rows" },
        { type: "toggle", key: "roundedHeader", label: "Rounded header bar", hint: "Inset header with no line under it" },
        { type: "slider", key: "radius", label: "Border radius", min: 0, max: 16, unit: "px" },
        { type: "color", key: "borderColor", label: "Frame colour", swatches: LINE_SWATCHES, hint: "Outer frame, toolbar and header line" },
        { type: "color", key: "dividerColor", label: "Divider colour", swatches: LINE_SWATCHES, hint: "Lines between rows and columns" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "headerBackground", label: "Header background", swatches: NEUTRAL_SWATCHES },
        { type: "color", key: "headerColor", label: "Header text", swatches: INK_SWATCHES },
        { type: "color", key: "rowBackground", label: "Row background", swatches: NEUTRAL_SWATCHES },
        { type: "color", key: "stripeBackground", label: "Stripe background", swatches: NEUTRAL_SWATCHES, when: (c) => c.striped },
        { type: "color", key: "hoverBackground", label: "Hover background", swatches: TINT_SWATCHES },
        { type: "color", key: "selectedBackground", label: "Selected background", swatches: TINT_SWATCHES },
        { type: "color", key: "accentColor", label: "Accent (focus, checkbox)", swatches: ACCENT_SWATCHES },
      ],
    },
    {
      title: "Typography",
      controls: [
        { type: "select", key: "fontFamily", label: "Font family", options: FONT_OPTIONS },
        { type: "slider", key: "fontSize", label: "Body size", min: 11, max: 16, step: 0.5, unit: "px" },
        { type: "segmented", key: "fontWeight", label: "Body weight", options: [{ value: "400", label: "400" }, { value: "450", label: "450" }, { value: "500", label: "500" }] },
        { type: "slider", key: "headerFontSize", label: "Header size", min: 10, max: 15, step: 0.5, unit: "px" },
        { type: "segmented", key: "headerFontWeight", label: "Header weight", options: [{ value: "400", label: "400" }, { value: "500", label: "500" }, { value: "600", label: "600" }] },
        { type: "toggle", key: "uppercaseHeader", label: "Uppercase header" },
        { type: "segmented", key: "align", label: "Text alignment", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }], hint: "Numeric columns stay right-aligned" },
      ],
    },
    {
      title: "Features",
      controls: [
        { type: "toggle", key: "showHeader", label: "Title & description" },
        { type: "toggle", key: "searchable", label: "Search" },
        { type: "toggle", key: "filters", label: "Filters" },
        { type: "segmented", key: "filterLayout", label: "Filter button", options: [{ value: "combined", label: "One, with count" }, { value: "separate", label: "One per filter" }], when: (c) => c.filters },
        { type: "toggle", key: "toolbarMenu", label: "Import / Export menu" },
        { type: "toggle", key: "primaryAction", label: "Primary button", hint: "\"Add customer\" at the end of the toolbar" },
        { type: "toggle", key: "columnVisibility", label: "Column visibility" },
        { type: "toggle", key: "selectable", label: "Row selection & bulk actions" },
        { type: "toggle", key: "expandable", label: "Expandable rows" },
        { type: "toggle", key: "rowButton", label: "Inline row button" },
        { type: "toggle", key: "rowActions", label: "Row action menu" },
        { type: "toggle", key: "resizableColumns", label: "Resizable columns", hint: "Drag a header edge; double-click resets (React)" },
        { type: "toggle", key: "stickyActions", label: "Pin actions column", hint: "Stays on the right while the table scrolls sideways", when: (c) => c.rowButton || c.rowActions },
        { type: "toggle", key: "showRowNumbers", label: "Row numbers" },
        { type: "toggle", key: "pagination", label: "Pagination" },
        { type: "segmented", key: "pageSize", label: "Rows per page", options: [{ value: "5", label: "5" }, { value: "8", label: "8" }, { value: "10", label: "10" }, { value: "20", label: "20" }], when: (c) => c.pagination },
        { type: "toggle", key: "stickyHeader", label: "Sticky header" },
        { type: "slider", key: "scrollHeight", label: "Scroll height", min: 0, max: 640, step: 20, unit: "px", hint: "0 = grow with content" },
      ],
    },
  ],
  Preview: TablePreview,
  previewLayout: "padded",
  getCode,
  install: {
    dependencies: ["radix-ui", "lucide-react"],
    files: ["data-table/data-table.tsx", "data-table/types.ts", "data-table/data-table.css"],
    notes: [
      "React 18 or 19. No Tailwind required: styles live in data-table.css and are driven by CSS custom properties.",
      "Sorting, search, filtering and pagination run client-side over the data you pass. For server-side data, pass the current page and handle queries in your data layer.",
    ],
  },
  props: [
    { name: "data", type: "T[]", description: "Rows to render." },
    { name: "columns", type: "DataTableColumn<T>[]", description: "Column definitions: id, header, accessor, optional cell renderer, width, align, sortable, hideable." },
    { name: "getRowId", type: "(row: T) => string", description: "Stable id per row. Used for selection and expansion." },
    { name: "size", type: `"dense" | "compact" | "default" | "comfortable"`, default: `"default"`, description: "Density preset. Sets row height, header height, padding and type size." },
    { name: "variant", type: `DataTableVariant | DataTableVariant[]`, default: `"default"`, description: "\"default\" | \"bordered\" | \"borderless\" | \"striped\" | \"minimal\". Pass an array to stack variants, e.g. [\"borderless\", \"striped\"]. Combines freely with size and status." },
    { name: "resizableColumns", type: "boolean", default: "false", description: "Drag the right edge of a header to resize its column; double-click resets. The handle is keyboard accessible (arrow keys, Shift for bigger steps, Enter resets). React only; the static HTML and Tailwind exports keep fixed widths." },
    { name: "title / count / description", type: "string / number | string / string", description: "Toolbar heading. `count` renders a small pill after the title, e.g. the number of records." },
    { name: "status", type: `"ready" | "loading" | "empty" | "error"`, default: `"ready"`, description: "System state. Loading shows skeleton rows; error shows a retry message." },
    { name: "tokens", type: "Partial<DataTableTokens>", description: "Override any visual token (heights, padding, colours, borders, radius, type) on top of size + variant." },
    { name: "align", type: `"left" | "center" | "right"`, default: `"left"`, description: "Default text alignment for columns that do not set their own." },
    { name: "searchable", type: "boolean", default: "true", description: "Shows the search field. Searches every column with searchable !== false." },
    { name: "filters", type: "DataTableFilter<T>[]", default: "[]", description: "Single-choice filter menus in the toolbar." },
    { name: "filterLayout", type: `"separate" | "combined"`, default: `"separate"`, description: "\"combined\" puts every filter in one Filter menu whose button shows how many are active." },
    { name: "toolbarMenu", type: "{ label, icon?, items: DataTableToolbarAction[] }", description: "A dropdown of secondary actions in the toolbar, e.g. Import / Export." },
    { name: "primaryAction", type: "DataTableToolbarAction", description: "Primary (accent) button at the end of the toolbar, e.g. \"Add customer\"." },
    { name: "AvatarStack / Progress / Rating", type: "cell components", description: "Exported helpers for column cells: overlapping photo or initial avatars with a +N overflow, a \"3/5\" fraction with a bar, and a read-only star rating." },
    { name: "selectable", type: "boolean", default: "true", description: "Checkbox selection with select-all for the current page." },
    { name: "selectedIds / onSelectedIdsChange", type: "string[] / (ids) => void", description: "Controlled selection. Use defaultSelectedIds for uncontrolled." },
    { name: "isRowDisabled", type: "(row: T) => boolean", description: "Disabled rows cannot be selected, expanded or opened." },
    { name: "bulkActions", type: "DataTableBulkAction[]", description: "Actions in the floating selection bar shown while rows are selected." },
    { name: "rowActions", type: "(row: T) => DataTableRowAction<T>[]", description: "Items for the per-row overflow menu." },
    { name: "rowButton", type: "DataTableRowButton<T>", description: "One inline bordered button per row (e.g. View), shown before the overflow menu." },
    { name: "showRowNumbers", type: "boolean", default: "false", description: "Adds a muted # column with the row's position across pages." },
    { name: "stickyActions", type: "boolean", default: "true", description: "Pins the actions column to the right edge, with an edge shadow while content scrolls under it." },
    { name: "renderExpanded", type: "(row: T) => ReactNode", description: "Enables expandable rows with this detail content." },
    { name: "columnVisibility", type: "boolean", default: "true", description: "Shows the Columns menu for hiding columns." },
    { name: "pagination / pageSize / pageSizeOptions", type: "boolean / number / number[]", default: "true / 10 / [5,10,20,50]", description: "Client-side pagination." },
    { name: "stickyHeader / maxHeight", type: "boolean / number | string", default: "true / –", description: "Keep the header visible while the body scrolls inside maxHeight." },
    { name: "emptyTitle, emptyDescription, errorTitle, errorDescription, onRetry", type: "string / () => void", description: "Copy and retry handler for the empty and error states." },
  ],
  guidelines: {
    use: [
      "Use for records people scan, compare and act on: accounts, invoices, users, jobs.",
      "Pick density from the task: Dense or Compact for monitoring and power users, Default for most admin screens, Comfortable when rows hold two lines of content.",
      "Right-align numbers and keep units in the header (MRR, Seats) so values line up.",
      "Keep row actions to four or fewer and put destructive ones last, separated.",
      "Show a real empty state with the next step, and an error state with a retry.",
    ],
    avoid: [
      "Don’t combine column dividers with stripes; pick one way to separate content.",
      "Don’t centre-align long text or numbers; centre only short status-like values.",
      "Don’t hide the primary identifier column; it is marked hideable: false in the sample.",
      "Don’t use the table for fewer than ~3 rows of key/value data; use a description list.",
    ],
    accessibility: [
      "Sortable headers are buttons and expose aria-sort on the header cell.",
      "Rows use a roving tab stop: Tab enters the table once, ↑/↓/Home/End move between rows, Space toggles selection, Enter expands.",
      "Checkboxes are native inputs with labels; select-all reports the indeterminate state.",
      "Menus use Radix DropdownMenu for focus management and typeahead.",
      "Loading sets aria-busy on the table; the error message uses role=alert.",
    ],
  },
  demo: {
    config: { pageSize: 5 },
    steps: [
      { action: "wait", label: "Customers table, default variant", hold: 1000 },
      { action: "click", target: byText(".fdt-sort", "MRR"), label: "Sort by MRR, low to high" },
      { action: "click", target: byText(".fdt-sort", "MRR"), label: "Sort by MRR, high to low" },
      { action: "click", target: nth(".fdt-row .fdt-checkbox", 0), label: "Select a row" },
      { action: "click", target: nth(".fdt-row .fdt-checkbox", 2), label: "Select another; the selection bar appears" },
      { action: "move", target: ".fdt-bulk", label: "Bulk actions float above the footer", hold: 1200 },
      { action: "click", target: ".fdt-bulk .fdt-btn--ghost", label: "Clear the selection" },
      { action: "click", target: nth(".fdt-expand", 0), label: "Expand a row for details", hold: 1400 },
      { action: "click", target: nth(".fdt-expand", 0), label: "Collapse it" },
      { action: "press", target: byText(".fdt-tools .fdt-btn", "Filter"), label: "Open the filters" },
      { action: "click", target: byText('[role="menuitemradio"]', "Past due", "document"), label: "Filter to Past due", hold: 1400 },
      { action: "press", target: byText(".fdt-tools .fdt-btn", "Filter"), label: "The Filter button counts active filters" },
      { action: "click", target: byText('[role="menuitem"]', "Clear filters", "document"), label: "Clear the filters" },
      { action: "type", target: ".fdt-search input", text: "north", label: "Search customers", hold: 1200 },
      { action: "click", target: '.fdt-search button[aria-label="Clear search"]', label: "Clear the search" },
      { action: "click", target: 'button[aria-label="Page 2"]', label: "Go to page 2" },
      { action: "click", target: nth(".fdt-row-btn", 0), label: "Open a customer with the View button" },
      { action: "click", target: 'button[aria-label="Page 1"]', label: "Back to page 1" },
      { action: "config", patch: { variant: "minimal" }, label: "Minimal variant", hold: 1400 },
      { action: "config", patch: { variant: "bordered,striped" }, label: "Bordered + striped, stacked", hold: 1400 },
      { action: "config", patch: { size: "compact" }, label: "Compact size", hold: 1400 },
      { action: "config", patch: { state: "loading" }, label: "Loading state", hold: 1400 },
      { action: "config", patch: { state: "empty" }, label: "Empty state", hold: 1400 },
      { action: "config", patch: { state: "", variant: "", size: "default" }, label: "Back to the default table", hold: 1200 },
    ],
  },
  clips: [
    {
      id: "table-sort",
      title: "Sort by revenue",
      description: "Click a header once for ascending, again for descending.",
      trigger: "auto",
      config: { ...CLIP_TABLE, pageSize: 4 },
      steps: [
        { action: "wait", label: "Unsorted", hold: 900 },
        { action: "click", target: byText(".fdt-sort", "MRR"), label: "MRR, low to high", hold: 1300 },
        { action: "click", target: byText(".fdt-sort", "MRR"), label: "MRR, high to low", hold: 1600 },
      ],
    },
    {
      id: "table-bulk",
      title: "Select rows, act in bulk",
      description: "Selecting rows raises a floating bar with bulk actions.",
      trigger: "auto",
      config: { ...CLIP_TABLE, pageSize: 4 },
      steps: [
        { action: "click", target: nth(".fdt-row .fdt-checkbox", 0), label: "Select a row", hold: 500 },
        { action: "click", target: nth(".fdt-row .fdt-checkbox", 1), label: "And another", hold: 900 },
        { action: "click", target: byText(".fdt-bulk .fdt-btn", "Export"), label: "Export both", hold: 1200 },
        { action: "click", target: ".fdt-bulk .fdt-btn--ghost", label: "Clear the selection", hold: 1000 },
      ],
    },
    {
      id: "table-expand",
      title: "Expand for details",
      description: "Rows open in place to show more without leaving the table.",
      trigger: "hover",
      config: { ...CLIP_TABLE, pageSize: 3 },
      steps: [
        { action: "click", target: nth(".fdt-expand", 0), label: "Expand the first row", hold: 1800 },
        { action: "click", target: nth(".fdt-expand", 0), label: "Collapse it", hold: 500 },
        { action: "click", target: nth(".fdt-expand", 1), label: "Expand the next one", hold: 1800 },
      ],
    },
    {
      id: "table-row-actions",
      title: "Open a customer",
      description: "The pinned Actions column stays in reach while the table scrolls.",
      trigger: "hover",
      config: { ...CLIP_TABLE, pageSize: 4 },
      steps: [
        { action: "click", target: nth(".fdt-row-btn", 1), label: "View a customer", hold: 1100 },
        { action: "press", target: nth('.fdt-actions button[aria-label="Row actions"]', 2), label: "More actions", hold: 1100 },
        { action: "click", target: byText('[role="menuitem"]', "Edit details", "document"), label: "Edit details", hold: 1200 },
      ],
    },
  ],
};
