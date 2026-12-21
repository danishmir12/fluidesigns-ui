"use client";

import { useMemo, useState } from "react";
import { CreditCard, Download, Plus, Receipt, UserMinus, Users } from "lucide-react";
import { Text } from "@/library/text/text";
import { Button } from "@/library/button/button";
import { Link } from "@/library/link/link";
import { SearchField } from "@/library/search/search";
import { Chart } from "@/library/chart/chart";
import { MetricCard } from "@/library/metric-card/metric-card";
import { DataTable, StatusBadge, Tag } from "@/library/data-table/data-table";
import type { DataTableColumn } from "@/library/data-table/types";
import "./dashboard.css";

/* ---------------------------------- Data ---------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const REVENUE = [18400, 21900, 20600, 26800, 25100, 31200, 34900, 33100, 38700, 42300, 41100, 48300];
const PREVIOUS = [14200, 15100, 16900, 17400, 19800, 21300, 20700, 23900, 25100, 27600, 29400, 31800];

const revenueByMonth = MONTHS.map((label, i) => ({ label, revenue: REVENUE[i], previous: PREVIOUS[i] }));

const signupsByChannel = [
  { label: "Organic", signups: 412 },
  { label: "Referral", signups: 268 },
  { label: "Paid", signups: 231 },
  { label: "Partners", signups: 147 },
  { label: "Events", signups: 64 },
];

type Plan = "Starter" | "Team" | "Business" | "Enterprise";
type AccountStatus = "Active" | "Trial" | "Past due";

interface Account {
  id: string;
  name: string;
  domain: string;
  plan: Plan;
  mrr: number;
  seats: number;
  trend: number[];
  status: AccountStatus;
}

const ACCOUNTS: Account[] = [
  { id: "a1", name: "Northwind Traders", domain: "northwind.io", plan: "Enterprise", mrr: 4820, seats: 140, trend: [31, 33, 34, 36, 38, 41, 44, 48], status: "Active" },
  { id: "a2", name: "Acme Robotics", domain: "acme-robotics.com", plan: "Business", mrr: 2140, seats: 62, trend: [18, 18, 19, 20, 20, 21, 21, 21], status: "Active" },
  { id: "a3", name: "Globex", domain: "globex.co", plan: "Business", mrr: 1960, seats: 55, trend: [24, 23, 22, 22, 21, 20, 20, 19], status: "Past due" },
  { id: "a4", name: "Umbrella Health", domain: "umbrella.health", plan: "Team", mrr: 1180, seats: 38, trend: [6, 7, 8, 8, 9, 10, 11, 12], status: "Active" },
  { id: "a5", name: "Initech", domain: "initech.dev", plan: "Team", mrr: 940, seats: 31, trend: [9, 9, 9, 10, 9, 9, 9, 9], status: "Active" },
  { id: "a6", name: "Wayne Logistics", domain: "waynelogistics.com", plan: "Enterprise", mrr: 3600, seats: 120, trend: [0, 0, 0, 12, 20, 28, 32, 36], status: "Trial" },
  { id: "a7", name: "Hooli", domain: "hooli.xyz", plan: "Starter", mrr: 290, seats: 9, trend: [2, 2, 3, 3, 3, 3, 3, 3], status: "Active" },
  { id: "a8", name: "Stark Industries", domain: "stark.industries", plan: "Business", mrr: 2480, seats: 70, trend: [19, 20, 21, 22, 23, 23, 24, 25], status: "Active" },
];

const PLAN_HUE = { Starter: "slate", Team: "blue", Business: "violet", Enterprise: "teal" } as const;
const STATUS_TONE = { Active: "success", Trial: "info", "Past due": "danger" } as const;
const usd = (v: number) => `$${v.toLocaleString("en-US")}`;
const compactUsd = (v: number) => `$${(v / 1000).toFixed(1)}k`;

const columns: DataTableColumn<Account>[] = [
  {
    id: "name",
    header: "Account",
    accessor: (a) => a.name,
    cell: (a) => (
      <div>
        <div style={{ fontWeight: 500 }}>{a.name}</div>
        <span className="fdt-secondary">{a.domain}</span>
      </div>
    ),
    minWidth: 200,
  },
  { id: "plan", header: "Plan", accessor: (a) => a.plan, cell: (a) => <Tag hue={PLAN_HUE[a.plan]}>{a.plan}</Tag> },
  { id: "seats", header: "Seats", accessor: (a) => a.seats, align: "right" },
  { id: "mrr", header: "MRR", accessor: (a) => a.mrr, cell: (a) => usd(a.mrr), align: "right" },
  {
    id: "trend",
    header: "Last 8 months",
    accessor: (a) => a.trend[a.trend.length - 1] - a.trend[0],
    cell: (a) => (
      <div style={{ width: 96 }}>
        <Chart
          data={a.trend.map((v, i) => ({ label: MONTHS[i + 4], value: v * 100 }))}
          series={[{ key: "value", label: "MRR", color: a.trend[a.trend.length - 1] < a.trend[0] ? "#c4302b" : "#2a4bd7" }]}
          size="spark"
          showTooltip={false}
          title={`${a.name} MRR trend`}
          tokens={{ height: 28 }}
        />
      </div>
    ),
    sortable: false,
    searchable: false,
  },
  {
    id: "status",
    header: "Status",
    accessor: (a) => a.status,
    cell: (a) => (
      <StatusBadge tone={STATUS_TONE[a.status]} dot soft>
        {a.status}
      </StatusBadge>
    ),
  },
];

/* ---------------------------------- Page ---------------------------------- */

/**
 * Revenue dashboard: a page assembled from the library.
 *   Atoms      Text, Button, Link, Search field, Chart
 *   Molecules  Metric card, Data table
 */
export function Dashboard() {
  const [query, setQuery] = useState("");
  const accounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ACCOUNTS.filter((a) => `${a.name} ${a.domain} ${a.plan}`.toLowerCase().includes(q)) : ACCOUNTS;
  }, [query]);

  return (
    <div className="fdpage">
      <header className="fdpage-header">
        <div className="fdpage-title">
          <Text variant="overline">Overview · December 2026</Text>
          <Text variant="display" size="sm">
            Revenue
          </Text>
        </div>
        <div className="fdpage-actions">
          <SearchField
            variant="filled"
            size="sm"
            value={query}
            onValueChange={setQuery}
            placeholder="Search accounts"
            aria-label="Search accounts"
            shortcut="/"
            tokens={{ width: 220 }}
          />
          <Button variant="secondary" size="sm" iconLeft={<Download />}>
            Export
          </Button>
          <Button size="sm" iconLeft={<Plus />}>
            New report
          </Button>
        </div>
      </header>

      <section className="fdpage-metrics" aria-label="Key metrics">
        <MetricCard
          label="Monthly revenue"
          value="$48,290"
          delta={{ value: "+17.5%", trend: "up" }}
          caption="vs Nov"
          trend={REVENUE}
          trendLabels={MONTHS}
          formatValue={compactUsd}
          icon={<CreditCard />}
        />
        <MetricCard
          label="Active customers"
          value="2,184"
          delta={{ value: "+86", trend: "up" }}
          caption="this month"
          trend={[1610, 1655, 1702, 1748, 1790, 1851, 1902, 1958, 2011, 2064, 2098, 2184]}
          trendLabels={MONTHS}
          icon={<Users />}
        />
        <MetricCard
          label="Churn rate"
          value="2.4%"
          delta={{ value: "+0.6 pt", trend: "up", goodDirection: "down" }}
          caption="vs Nov"
          trend={[2.1, 1.9, 2.0, 1.8, 1.7, 1.9, 1.6, 1.8, 1.7, 1.9, 1.8, 2.4]}
          trendLabels={MONTHS}
          formatValue={(v) => `${v.toFixed(1)}%`}
          icon={<UserMinus />}
        />
        <MetricCard
          label="Revenue per customer"
          value="$22.11"
          delta={{ value: "+4.2%", trend: "up" }}
          caption="vs Nov"
          trend={[11.4, 13.2, 12.1, 15.3, 14.0, 16.9, 18.3, 16.9, 19.2, 20.5, 19.6, 22.1]}
          trendLabels={MONTHS}
          chart="bar"
          formatValue={(v) => `$${v.toFixed(2)}`}
          icon={<Receipt />}
        />
      </section>

      <section className="fdpage-charts">
        <div className="fdpage-panel">
          <div className="fdpage-panel-head">
            <div>
              <Text variant="heading" size="sm">
                Monthly recurring revenue
              </Text>
              <Text variant="caption">This year against last, January to December</Text>
            </div>
            <Link variant="standalone" size="sm" href="#revenue">
              Full report
            </Link>
          </div>
          <Chart
            data={revenueByMonth}
            series={[
              { key: "revenue", label: "2026" },
              { key: "previous", label: "2025", color: "#a4b4f5" },
            ]}
            variant="area"
            size="md"
            formatValue={compactUsd}
            title="Monthly recurring revenue, 2026 against 2025"
          />
        </div>
        <div className="fdpage-panel">
          <div className="fdpage-panel-head">
            <div>
              <Text variant="heading" size="sm">
                Signups by channel
              </Text>
              <Text variant="caption">Last 30 days</Text>
            </div>
          </div>
          <Chart
            data={signupsByChannel}
            series={[{ key: "signups", label: "Signups", color: "#14a38b" }]}
            variant="bar"
            size="md"
            title="Signups by channel in the last 30 days"
          />
        </div>
      </section>

      <DataTable
        title="Top accounts"
        count={accounts.length}
        description="By monthly recurring revenue"
        data={accounts}
        columns={columns}
        getRowId={(a) => a.id}
        searchable={false}
        selectable
        pagination
        pageSize={5}
        defaultSort={{ columnId: "mrr", direction: "desc" }}
        emptyTitle="No accounts match"
        emptyDescription="Try a different name, domain or plan."
        rowButton={{ label: "View", onSelect: () => {} }}
      />
    </div>
  );
}
