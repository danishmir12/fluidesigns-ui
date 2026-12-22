"use client";

import { useMemo, useState } from "react";
import {
  Check as CheckIcon,
  Search as SearchIcon,
  Search,
  Plus,
  X,
  Check,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  ArrowUpDown,
  Ellipsis,
  Filter,
  ListFilter,
  Columns3,
  SlidersHorizontal,
  Settings,
  User,
  Users,
  UserPlus,
  Mail,
  Bell,
  Calendar,
  Clock,
  Download,
  Upload,
  Copy,
  Pencil,
  Trash2,
  Archive,
  Eye,
  EyeOff,
  Lock,
  Link2,
  ExternalLink,
  Info,
  CircleAlert,
  TriangleAlert,
  CircleCheck,
  CircleHelp,
  LoaderCircle,
  RefreshCw,
  Inbox,
  FileText,
  Folder,
  Image,
  LayoutGrid,
  Table2,
  AppWindow,
  PanelRight,
  Menu,
  House,
  Star,
  Heart,
  Share2,
  Send,
  MessageSquare,
  CreditCard,
  Receipt,
  ChartBar,
  TrendingUp,
  Globe,
  Zap,
} from "lucide-react";
import { COLOR_GROUPS, RADII, SHADOWS, SPACING, TYPE_SCALE } from "@/lib/tokens";
import { copyText } from "@/components/playground/code-panel";
import { cn } from "@/lib/cn";

function useCopied() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (text: string) => {
    if (await copyText(text)) {
      setCopied(text);
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 1400);
    }
  };
  return { copied, copy };
}

function Colours() {
  const { copied, copy } = useCopied();
  return (
    <div className="flex flex-col gap-10">
      {COLOR_GROUPS.map((g) => (
        <section key={g.name}>
          <h2 className="text-[15px] font-semibold">{g.name}</h2>
          <p className="mt-1 mb-4 text-[13px] text-muted">{g.description}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {g.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => copy(c.value)}
                className="group overflow-hidden rounded-lg border border-line bg-surface text-left transition-shadow hover:shadow-sm"
              >
                <div className="h-16 border-b border-line" style={{ background: c.value }} />
                <div className="p-2.5">
                  <div className="flex items-center justify-between text-[12.5px] font-medium">
                    {c.name}
                    {copied === c.value ? <CheckIcon size={12} className="text-success" /> : <Copy size={12} className="text-faint opacity-0 group-hover:opacity-100" />}
                  </div>
                  <div className="font-mono text-[11.5px] text-subtle">{c.value}</div>
                  <div className="mt-1 text-[11.5px] leading-4 text-muted">{c.usage}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Typography() {
  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-xl border border-line bg-surface p-5">
        <div className="text-[12px] font-semibold tracking-wide text-subtle uppercase">Typeface</div>
        <div className="mt-3 grid gap-6 md:grid-cols-2">
          <div>
            <div className="text-[40px] leading-none font-semibold tracking-[-0.03em]">Geist Sans</div>
            <p className="mt-2 text-[13px] text-muted">Interface and content. Weights 400, 500 and 600. Tabular figures in tables.</p>
          </div>
          <div>
            <div className="font-mono text-[34px] leading-none">Geist Mono</div>
            <p className="mt-2 text-[13px] text-muted">Code, tokens, IDs and fixed-width data.</p>
          </div>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {TYPE_SCALE.map((t) => (
          <div key={t.name} className="flex flex-col gap-2 border-b border-line px-5 py-4 last:border-0 md:flex-row md:items-center md:gap-6">
            <div className="w-40 flex-none">
              <div className="text-[13px] font-medium">{t.name}</div>
              <div className="font-mono text-[11.5px] text-subtle">
                {t.size}/{t.line} · {t.weight}
              </div>
            </div>
            <div
              className="min-w-0 flex-1 truncate"
              style={{
                fontSize: t.size,
                lineHeight: `${t.line}px`,
                fontWeight: t.weight,
                letterSpacing: t.tracking,
                textTransform: t.name === "Overline" ? "uppercase" : undefined,
              }}
            >
              Customers billed this cycle
            </div>
            <div className="text-[12px] text-muted md:w-44 md:text-right">{t.usage}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Spacing() {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {SPACING.map((s) => (
        <div key={s} className="flex items-center gap-6 border-b border-line px-5 py-3 last:border-0">
          <div className="w-24 font-mono text-[12px] text-muted">space-{s / 4 >= 1 ? s / 4 : s / 4}</div>
          <div className="w-14 font-mono text-[12px] text-ink">{s}px</div>
          <div className="h-3 rounded-sm bg-accent/80" style={{ width: s * 3 }} />
        </div>
      ))}
    </div>
  );
}

function Radius() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {RADII.map((r) => (
        <div key={r.name} className="rounded-xl border border-line bg-surface p-4">
          <div className="h-16 w-full border-2 border-ink/80 bg-canvas" style={{ borderRadius: Math.min(r.value, 32) }} />
          <div className="mt-3 text-[13px] font-medium">{r.name}</div>
          <div className="font-mono text-[11.5px] text-subtle">{r.value === 999 ? "9999px" : `${r.value}px`}</div>
          <div className="mt-1 text-[11.5px] text-muted">{r.usage}</div>
        </div>
      ))}
    </div>
  );
}

function Shadows() {
  return (
    <div className="grid gap-6 rounded-xl bg-canvas p-2 sm:grid-cols-2 lg:grid-cols-3">
      {SHADOWS.map((s) => (
        <div key={s.name} className="rounded-xl bg-surface p-5" style={{ boxShadow: s.value }}>
          <div className="text-[13px] font-medium">shadow-{s.name}</div>
          <div className="mt-1 text-[12px] text-muted">{s.usage}</div>
          <div className="mt-3 font-mono text-[11px] leading-4 break-words text-subtle">{s.value}</div>
        </div>
      ))}
    </div>
  );
}

const ICON_NAMES = [
  "Search", "Plus", "X", "Check", "ChevronDown", "ChevronRight", "ArrowUpRight", "ArrowUpDown", "Ellipsis", "Filter",
  "ListFilter", "Columns3", "SlidersHorizontal", "Settings", "User", "Users", "UserPlus", "Mail", "Bell", "Calendar",
  "Clock", "Download", "Upload", "Copy", "Pencil", "Trash2", "Archive", "Eye", "EyeOff", "Lock",
  "Link2", "ExternalLink", "Info", "CircleAlert", "TriangleAlert", "CircleCheck", "CircleHelp", "LoaderCircle", "RefreshCw", "Inbox",
  "FileText", "Folder", "Image", "LayoutGrid", "Table2", "AppWindow", "PanelRight", "Menu", "House", "Star",
  "Heart", "Share2", "Send", "MessageSquare", "CreditCard", "Receipt", "ChartBar", "TrendingUp", "Globe", "Zap",
] as const;

const ICON_MAP: Record<string, IconComponent> = { Search, Plus, X, Check, ChevronDown, ChevronRight, ArrowUpRight, ArrowUpDown, Ellipsis, Filter, ListFilter, Columns3, SlidersHorizontal, Settings, User, Users, UserPlus, Mail, Bell, Calendar, Clock, Download, Upload, Copy, Pencil, Trash2, Archive, Eye, EyeOff, Lock, Link2, ExternalLink, Info, CircleAlert, TriangleAlert, CircleCheck, CircleHelp, LoaderCircle, RefreshCw, Inbox, FileText, Folder, Image, LayoutGrid, Table2, AppWindow, PanelRight, Menu, House, Star, Heart, Share2, Send, MessageSquare, CreditCard, Receipt, ChartBar, TrendingUp, Globe, Zap };

type IconComponent = React.ComponentType<{ size?: number; strokeWidth?: number }>;

function IconsPage() {
  const [q, setQ] = useState("");
  const [size, setSize] = useState(16);
  const { copied, copy } = useCopied();
  const list = useMemo(() => ICON_NAMES.filter((n) => n.toLowerCase().includes(q.toLowerCase())), [q]);
  const lib: Record<string, IconComponent> = ICON_MAP;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex h-8 w-64 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-subtle focus-within:border-accent">
          <SearchIcon size={13} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons" className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none" />
        </label>
        <div className="flex items-center gap-1 rounded-md bg-surface-2 p-0.5">
          {[14, 16, 20, 24].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={cn("h-7 rounded-[5px] px-2.5 text-[12px] font-medium", size === s ? "bg-surface text-ink shadow-xs" : "text-muted")}
            >
              {s}px
            </button>
          ))}
        </div>
      </div>
      <p className="text-[13px] text-muted">
        Lucide, 1.5–2px stroke. Use 14px in dense controls, 16px in buttons and menus, 20px in modal headers. Click an icon to copy its import.
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
        {list.map((name) => {
          const Icon = lib[name];
          if (!Icon) return null;
          const imp = `import { ${name} } from "lucide-react";`;
          return (
            <button
              key={name}
              type="button"
              onClick={() => copy(imp)}
              className="flex h-24 flex-col items-center justify-center gap-2 rounded-lg border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong hover:bg-canvas"
            >
              {copied === imp ? <CheckIcon size={size} className="text-success" /> : <Icon size={size} strokeWidth={1.75} />}
              <span className="max-w-full truncate px-1 text-[11px] text-subtle">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const PAGES: Record<string, { title: string; description: string; Body: React.ComponentType }> = {
  colours: { title: "Colours", description: "A white and pale blue base with a single cobalt accent and four status tones. Click a swatch to copy its value.", Body: Colours },
  typography: { title: "Typography", description: "Geist Sans for interface and content, Geist Mono for code and data. A compact scale tuned for dense product UI.", Body: Typography },
  spacing: { title: "Spacing", description: "A 4px grid with a few 2px and 6px half-steps for tight controls.", Body: Spacing },
  radius: { title: "Border radius", description: "Small radii keep the system precise. Larger surfaces get slightly larger corners.", Body: Radius },
  shadows: { title: "Shadows", description: "Shadows are layered and low-contrast. Elevation signals that something floats above the page.", Body: Shadows },
  icons: { title: "Icons", description: "The library uses Lucide icons throughout.", Body: IconsPage },
};

export function FoundationPage({ slug }: { slug: string }) {
  const page = PAGES[slug];
  if (!page) return null;
  const { Body } = page;
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 py-8 md:px-8 lg:px-10">
      <header>
        <div className="text-[12.5px] text-subtle">Foundations</div>
        <h1 className="mt-2 text-[26px] font-semibold tracking-[-0.02em]">{page.title}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted">{page.description}</p>
      </header>
      <Body />
    </div>
  );
}
