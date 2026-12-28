"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Ban, Bot, ChevronDown, Download, Eye, PencilLine, Search, Share2, FileOutput, X } from "lucide-react";
import type { AccessAction, AccessEntry, AccessLedgerProps, AccessLedgerSize, AccessLedgerTokens, AccessLedgerVariant, AccessPerson } from "./types";
import "./access-ledger.css";

export const ACCESS_LEDGER_BASE_TOKENS: AccessLedgerTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  chartHeight: 52,
  background: "#ffffff",
  surface: "#f7f8fa",
  borderColor: "#e6e7ec",
  textColor: "#1b1f2a",
  mutedColor: "#6a7080",
  accent: "#1f6f5c",
  deniedColor: "#b93a32",
};

export const ACCESS_LEDGER_SIZES: Record<AccessLedgerSize, Partial<AccessLedgerTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, chartHeight: 40 },
  md: { fontSize: 13, padding: 18, radius: 14, chartHeight: 52 },
  lg: { fontSize: 14, padding: 24, radius: 16, chartHeight: 68 },
};

export const ACCESS_LEDGER_VARIANTS: Record<AccessLedgerVariant, { label: string; description: string }> = {
  table: { label: "Table", description: "Columns for who, what, why and when" },
  feed: { label: "Feed", description: "Sentences grouped by day" },
  recent: { label: "Recent", description: "The last few entries, for a side panel" },
};

export function resolveAccessLedgerTokens(size: AccessLedgerSize = "md", overrides?: Partial<AccessLedgerTokens>): AccessLedgerTokens {
  return { ...ACCESS_LEDGER_BASE_TOKENS, ...ACCESS_LEDGER_SIZES[size], ...overrides };
}

export function accessLedgerTokensToStyle(t: Partial<AccessLedgerTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdal-radius": px(t.radius),
    "--fdal-pad": px(t.padding),
    "--fdal-font": px(t.fontSize),
    "--fdal-chart-h": px(t.chartHeight),
    "--fdal-bg": t.background,
    "--fdal-surface": t.surface,
    "--fdal-border": t.borderColor,
    "--fdal-text": t.textColor,
    "--fdal-muted": t.mutedColor,
    "--fdal-accent": t.accent,
    "--fdal-denied": t.deniedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const ACTIONS: Record<AccessAction, { word: string; sentence: string; Icon: typeof Eye }> = {
  viewed: { word: "Viewed", sentence: "viewed", Icon: Eye },
  downloaded: { word: "Downloaded", sentence: "downloaded", Icon: Download },
  exported: { word: "Exported", sentence: "exported", Icon: FileOutput },
  shared: { word: "Shared", sentence: "shared", Icon: Share2 },
  changed: { word: "Changed", sentence: "changed", Icon: PencilLine },
  denied: { word: "Refused", sentence: "was refused", Icon: Ban },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = 86_400_000;
const two = (n: number) => String(n).padStart(2, "0");
const dayKey = (iso: string) => iso.slice(0, 10);
const dayText = (key: string) => {
  const d = new Date(key);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
const timeText = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Avatar({ person }: { person: AccessPerson }) {
  return (
    <span className="fdal-avatar" data-system={person.system || undefined} aria-hidden>
      {/* Plain <img>: the library stays framework-free. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : person.system ? <Bot /> : initials(person.name)}
    </span>
  );
}

export function AccessLedger({
  entries,
  title = "Who opened this data",
  from,
  to,
  showChart = true,
  showFilters = true,
  recentCount = 4,
  onOpenEntry,
  variant = "table",
  size = "md",
  status = "ready",
  tokens,
  className,
}: AccessLedgerProps) {
  const t = resolveAccessLedgerTokens(size, tokens);
  const uid = useId();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState<AccessAction | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const drag = useRef<number | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const stop = () => {
      drag.current = null;
    };
    window.addEventListener("pointerup", stop);
    return () => window.removeEventListener("pointerup", stop);
  }, []);

  const sorted = useMemo(() => [...entries].sort((a, b) => b.at.localeCompare(a.at)), [entries]);
  const days = useMemo(() => {
    if (!sorted.length) return [];
    const start = Date.parse(from ?? dayKey(sorted[sorted.length - 1].at));
    const end = Date.parse(to ?? dayKey(sorted[0].at));
    const keys: string[] = [];
    for (let d = start; d <= end; d += DAY) keys.push(new Date(d).toISOString().slice(0, 10));
    return keys;
  }, [sorted, from, to]);
  const people = useMemo(() => [...new Map(sorted.map((e) => [e.person.id, e.person])).values()], [sorted]);

  const recent = variant === "recent";
  const filtering = showFilters && !recent;
  const q = query.trim().toLowerCase();
  // Everything except the day range, so the chart shows what the other filters leave.
  const matching = sorted.filter(
    (e) =>
      !filtering ||
      ((!action || e.action === action) &&
        (!personId || e.person.id === personId) &&
        (!q || [e.person.name, e.person.org, e.target, e.purpose, e.amount].some((x) => x?.toLowerCase().includes(q)))),
  );
  const span = range && days.length ? [days[Math.min(...range)], days[Math.max(...range)]] : null;
  const inRange = span ? matching.filter((e) => dayKey(e.at) >= span[0] && dayKey(e.at) <= span[1]) : matching;
  const rows = recent && !all ? inRange.slice(0, recentCount) : inRange;
  const filtered = !!(q || action || personId || span);
  const actions = (Object.keys(ACTIONS) as AccessAction[]).filter((a) => sorted.some((e) => e.action === a));
  const perDay = days.map((d) => {
    const on = matching.filter((e) => dayKey(e.at) === d);
    return { day: d, total: on.length, denied: on.filter((e) => e.action === "denied").length };
  });
  const peak = Math.max(1, ...perDay.map((d) => d.total));

  const clear = () => {
    setQuery("");
    setAction(null);
    setPersonId(null);
    setRange(null);
  };
  const toggle = (e: AccessEntry) => {
    const next = openId === e.id ? null : e.id;
    setOpenId(next);
    onOpenEntry?.(next ? e : null);
  };
  // Click picks a day (again clears it); drag picks a range.
  const pickDay = (i: number) => setRange((r) => (r && r[0] === i && r[1] === i ? null : [i, i]));

  const root = {
    className: className ? `fdal ${className}` : "fdal",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: accessLedgerTokensToStyle(t),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdal-head">
          <h3>{title}</h3>
        </div>
        <div className="fdal-skeleton">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} />
          ))}
        </div>
      </div>
    );
  }

  const chart = showChart && !recent && days.length > 1;
  const details = (e: AccessEntry) => (
    <dl className="fdal-details" id={`${uid}-${e.id}`}>
      {(e.purpose ? [{ label: "Purpose given", value: e.purpose }] : []).concat(e.details ?? []).map((d) => (
        <div key={d.label}>
          <dt>{d.label}</dt>
          <dd>{d.value}</dd>
        </div>
      ))}
    </dl>
  );
  const row = (e: AccessEntry) => {
    const { word, sentence, Icon } = ACTIONS[e.action];
    const isOpen = openId === e.id;
    return (
      <li key={e.id} data-open={isOpen || undefined} data-action={e.action}>
        <button type="button" className="fdal-row" aria-expanded={isOpen} aria-controls={`${uid}-${e.id}`} onClick={() => toggle(e)}>
          {variant === "table" ? (
            <>
              <span className="fdal-who">
                <Avatar person={e.person} />
                <span>
                  <strong>{e.person.name}</strong>
                  {e.person.org && <small>{e.person.org}</small>}
                </span>
              </span>
              <span className="fdal-what">
                <span className="fdal-action">
                  <Icon aria-hidden />
                  {word}
                </span>
                <span className="fdal-target">
                  {e.target}
                  {e.amount && <small>{e.amount}</small>}
                </span>
              </span>
              <span className="fdal-why">{e.purpose ?? "No purpose given"}</span>
              <time dateTime={e.at}>
                {dayText(dayKey(e.at))}
                <small>{timeText(e.at)}</small>
              </time>
            </>
          ) : (
            <>
              <span className="fdal-stack">
                <Avatar person={e.person} />
                <i aria-hidden>
                  <Icon />
                </i>
              </span>
              <span className="fdal-sentence">
                <span>
                  <strong>{e.person.name}</strong> {sentence} {e.action === "denied" ? "access to " : ""}
                  <strong>{e.target}</strong>
                </span>
                <small>
                  {[e.person.org, e.amount].filter(Boolean).join(", ")}
                </small>
              </span>
              <time dateTime={e.at}>{recent ? dayText(dayKey(e.at)) : timeText(e.at)}</time>
            </>
          )}
          <ChevronDown className="fdal-chev" aria-hidden />
        </button>
        {isOpen && details(e)}
      </li>
    );
  };

  return (
    <section {...root} aria-label={title}>
      <header className="fdal-head">
        <div>
          <h3>{title}</h3>
          <p role="status">
            {filtered ? `${inRange.length} of ${sorted.length} entries` : `${sorted.length} ${sorted.length === 1 ? "entry" : "entries"}`}
            {span && `, ${span[0] === span[1] ? dayText(span[0]) : `${dayText(span[0])} to ${dayText(span[1])}`}`}
          </p>
        </div>
        {filtering && (
          <label className="fdal-search">
            <Search aria-hidden />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, file or purpose" aria-label="Search entries" />
          </label>
        )}
      </header>

      {chart && (
        <div className="fdal-chart">
          <div className="fdal-days" role="group" aria-label="Activity per day. Pick a day, or drag for a range." data-ranged={!!span || undefined}>
            {perDay.map((d, i) => (
              <button
                key={d.day}
                type="button"
                aria-pressed={!!span && d.day >= span[0] && d.day <= span[1]}
                aria-label={`${dayText(d.day)}: ${d.total} ${d.total === 1 ? "entry" : "entries"}${d.denied ? `, ${d.denied} refused` : ""}`}
                title={`${dayText(d.day)}: ${d.total}`}
                onPointerDown={(e) => {
                  // Let the pointer enter other bars while dragging, on touch too.
                  (e.target as Element).releasePointerCapture?.(e.pointerId);
                  drag.current = i;
                  moved.current = false;
                }}
                onPointerEnter={() => {
                  if (drag.current === null || drag.current === i) return;
                  moved.current = true;
                  setRange([drag.current, i]);
                }}
                onClick={() => {
                  if (!moved.current) pickDay(i);
                  moved.current = false;
                }}
              >
                <span style={{ height: `${(d.total / peak) * 100}%` }}>{d.denied > 0 && <i style={{ height: `${(d.denied / d.total) * 100}%` }} />}</span>
              </button>
            ))}
          </div>
          <div className="fdal-axis" aria-hidden>
            <span>{dayText(days[0])}</span>
            <span>{dayText(days[Math.floor((days.length - 1) / 2)])}</span>
            <span>{dayText(days[days.length - 1])}</span>
          </div>
        </div>
      )}

      {filtering && (
        <div className="fdal-filters">
          <div className="fdal-chips" role="group" aria-label="Filter by action">
            {actions.map((a) => (
              <button key={a} type="button" data-action={a} aria-pressed={action === a} onClick={() => setAction(action === a ? null : a)}>
                {ACTIONS[a].word}
                <span>{sorted.filter((e) => e.action === a).length}</span>
              </button>
            ))}
          </div>
          <div className="fdal-people" role="group" aria-label="Filter by person">
            {people.map((p) => (
              <button key={p.id} type="button" aria-pressed={personId === p.id} aria-label={p.name} title={p.name} onClick={() => setPersonId(personId === p.id ? null : p.id)}>
                <Avatar person={p} />
              </button>
            ))}
          </div>
          {filtered && (
            <button type="button" className="fdal-clear" onClick={clear}>
              <X aria-hidden />
              Clear
            </button>
          )}
        </div>
      )}

      {variant === "table" && rows.length > 0 && (
        <div className="fdal-cols" aria-hidden>
          <span>Who</span>
          <span>What</span>
          <span>Why</span>
          <span>When (UTC)</span>
        </div>
      )}
      {rows.length ? (
        <ul className="fdal-rows">
          {rows.map((e, i) => {
            const key = dayKey(e.at);
            const newDay = variant === "feed" && (i === 0 || dayKey(rows[i - 1].at) !== key);
            return newDay ? (
              <Fragment key={e.id}>
                <li className="fdal-day">{dayText(key)}</li>
                {row(e)}
              </Fragment>
            ) : (
              row(e)
            );
          })}
        </ul>
      ) : (
        <div className="fdal-empty">
          {filtered ? (
            <>
              Nothing matches these filters.
              <button type="button" onClick={clear}>
                Show all {sorted.length}
              </button>
            </>
          ) : (
            "Nobody has opened this data yet. Every view, download and export will be listed here."
          )}
        </div>
      )}
      {recent && inRange.length > recentCount && (
        <button type="button" className="fdal-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${inRange.length}`}
        </button>
      )}
    </section>
  );
}
