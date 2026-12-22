"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowDown, ChevronRight, Pause, Play, Search, Unplug, X } from "lucide-react";
import type { LiveLogsProps, LiveLogsSize, LiveLogsTokens, LiveLogsVariant, LogEntry, LogLevel } from "./types";
import "./live-logs.css";

export const LIVE_LOGS_BASE_TOKENS: LiveLogsTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  height: 320,
  background: "#ffffff",
  surface: "#f5f7fd",
  borderColor: "#e2e6f3",
  textColor: "#161d38",
  mutedColor: "#5d6685",
  accent: "#3450d8",
  warningColor: "#a96400",
  errorColor: "#c4343c",
};

export const LIVE_LOGS_SIZES: Record<LiveLogsSize, Partial<LiveLogsTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, height: 260 },
  md: { fontSize: 13, padding: 18, radius: 14, height: 320 },
  lg: { fontSize: 14, padding: 24, radius: 16, height: 400 },
};

export const LIVE_LOGS_VARIANTS: Record<LiveLogsVariant, { label: string; description: string }> = {
  console: { label: "Console", description: "Every line, with a chart and filters" },
  errors: { label: "Errors", description: "The same problem gathered into one row" },
  tail: { label: "Tail", description: "The last few lines, for a side panel" },
};

export function resolveLiveLogsTokens(size: LiveLogsSize = "md", overrides?: Partial<LiveLogsTokens>): LiveLogsTokens {
  return { ...LIVE_LOGS_BASE_TOKENS, ...LIVE_LOGS_SIZES[size], ...overrides };
}

export function liveLogsTokensToStyle(t: Partial<LiveLogsTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdll-radius": px(t.radius),
    "--fdll-pad": px(t.padding),
    "--fdll-font": px(t.fontSize),
    "--fdll-height": px(t.height),
    "--fdll-bg": t.background,
    "--fdll-surface": t.surface,
    "--fdll-border": t.borderColor,
    "--fdll-text": t.textColor,
    "--fdll-muted": t.mutedColor,
    "--fdll-accent": t.accent,
    "--fdll-warning": t.warningColor,
    "--fdll-error": t.errorColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const LEVELS: Record<LogLevel, { one: string; many: string }> = {
  error: { one: "Error", many: "Errors" },
  warning: { one: "Warning", many: "Warnings" },
  info: { one: "Info", many: "Info" },
};
const BARS = 48;
const KEEP = 1000;
const clock = (at: string | number, seconds = true) => new Date(at).toISOString().slice(11, seconds ? 19 : 16);

interface Line {
  key: string;
  last: LogEntry;
  count: number;
}
/** Folds repeats that sit next to each other into one line with a count. */
function fold(entries: LogEntry[]): Line[] {
  const lines: Line[] = [];
  for (const e of entries) {
    const prev = lines[lines.length - 1];
    if (prev && prev.last.message === e.message && prev.last.level === e.level && prev.last.source === e.source) {
      prev.last = e;
      prev.count += 1;
    } else lines.push({ key: e.id, last: e, count: 1 });
  }
  return lines;
}

export function LiveLogs({
  entries,
  title = "Live logs",
  onPoll,
  pollMs = 1200,
  showChart = true,
  showFilters = true,
  tailCount = 6,
  onReconnect,
  variant = "console",
  size = "md",
  status = "ready",
  tokens,
  className,
}: LiveLogsProps) {
  const uid = useId();
  const [added, setAdded] = useState<LogEntry[]>([]);
  const [following, setFollowing] = useState(false);
  const [level, setLevel] = useState<LogLevel | null>(null);
  const [query, setQuery] = useState("");
  const [moment, setMoment] = useState<[number, number] | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [pollFailed, setPollFailed] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const poll = useRef(onPoll);

  useEffect(() => {
    poll.current = onPoll;
  });

  const active = following && status === "ready";
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let waiting = false;
    const timer = setInterval(async () => {
      if (waiting || !poll.current) return;
      waiting = true;
      try {
        const fresh = await poll.current();
        if (!stopped && fresh.length) {
          setAdded((a) => [...a, ...fresh].slice(-KEEP));
          if (!atEnd.current) setUnseen((n) => n + fresh.length);
        }
      } catch {
        if (!stopped) {
          setPollFailed(true);
          setFollowing(false);
        }
      } finally {
        waiting = false;
      }
    }, pollMs);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [active, pollMs]);

  const all = useMemo(() => [...entries, ...added].sort((a, b) => a.at.localeCompare(b.at)), [entries, added]);

  // Stay on the newest line unless the reader has scrolled up.
  useEffect(() => {
    const el = scroller.current;
    if (el && atEnd.current) el.scrollTop = el.scrollHeight;
  }, [all, variant, status]);

  const root = {
    className: className ? `fdll ${className}` : "fdll",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: liveLogsTokensToStyle(resolveLiveLogsTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <header className="fdll-head">
          <h3>{title}</h3>
        </header>
        <div className="fdll-skeleton">
          {[72, 54, 88, 61, 79].map((w) => (
            <span key={w} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }

  const tail = variant === "tail";
  const gathered = variant === "errors";
  const filtering = showFilters && !tail;
  const q = filtering ? query.trim().toLowerCase() : "";
  const scope = gathered ? all.filter((e) => e.level !== "info") : all;
  const matching = scope.filter((e) => (!filtering || !level || e.level === level) && (!q || `${e.message} ${e.source ?? ""}`.toLowerCase().includes(q)));
  const start = all.length ? Date.parse(all[0].at) : 0;
  const end = all.length ? Date.parse(all[all.length - 1].at) : 0;
  const width = Math.max(1000, (end - start + 1) / BARS);
  const chart = showChart && !tail && all.length > 1;
  const inMoment = (e: LogEntry) => !moment || !chart || (Date.parse(e.at) >= moment[0] && Date.parse(e.at) < moment[1]);
  const shown = matching.filter(inMoment);
  const filtered = !!((filtering && level) || q || (moment && chart));

  const bars = chart
    ? Array.from({ length: BARS }, (_, i) => {
        const from = start + i * width;
        const inside = matching.filter((e) => Math.min(BARS - 1, Math.floor((Date.parse(e.at) - start) / width)) === i);
        const errors = inside.filter((e) => e.level === "error").length;
        const warnings = inside.filter((e) => e.level === "warning").length;
        return { from, to: from + width, errors, warnings, total: inside.length };
      })
    : [];
  const peak = Math.max(1, ...bars.map((b) => b.total));
  const clear = () => {
    setLevel(null);
    setQuery("");
    setMoment(null);
  };
  const toEnd = () => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    atEnd.current = true;
    setUnseen(0);
  };

  const lines = fold(shown);
  const groups = gathered
    ? [...shown.reduce((map, e) => map.set(`${e.level}|${e.message}`, [...(map.get(`${e.level}|${e.message}`) ?? []), e]), new Map<string, LogEntry[]>())]
        .map(([key, list]) => ({ key, list, last: list[list.length - 1] }))
        .sort((a, b) => (a.last.level === b.last.level ? b.list.length - a.list.length : a.last.level === "error" ? -1 : 1))
    : [];

  const facts = (e: LogEntry, key: string, extra: { label: string; value: string }[] = []) => (
    <dl className="fdll-facts" id={`${uid}-${key}`}>
      {[...extra, ...(e.fields ?? [])].map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
  const toggle = (key: string) => setOpenKey(openKey === key ? null : key);

  const line = ({ key, last: e, count }: Line) => {
    const openable = !!e.fields?.length;
    const open = openable && openKey === key;
    const inner = (
      <>
        <time dateTime={e.at}>{clock(e.at)}</time>
        <span className="fdll-source">{e.source}</span>
        <span className="fdll-message">
          {e.level !== "info" && <span className="fdll-sr">{LEVELS[e.level].one}: </span>}
          {e.message}
        </span>
        {count > 1 && <span className="fdll-count">{count} times</span>}
        {openable && <ChevronRight className="fdll-chev" aria-hidden />}
      </>
    );
    return (
      <li key={key} data-level={e.level}>
        {openable ? (
          <button type="button" className="fdll-line" aria-expanded={open} aria-controls={`${uid}-${key}`} onClick={() => toggle(key)}>
            {inner}
          </button>
        ) : (
          <div className="fdll-line">{inner}</div>
        )}
        {open && facts(e, key)}
      </li>
    );
  };

  const levels = (Object.keys(LEVELS) as LogLevel[]).filter((l) => scope.some((e) => e.level === l));

  return (
    <section {...root} aria-label={title}>
      <header className="fdll-head">
        <h3>{title}</h3>
        {filtering && (
          <>
            <div className="fdll-levels" role="group" aria-label="Filter by level">
              {levels.map((l) => (
                <button key={l} type="button" data-level={l} aria-pressed={level === l} onClick={() => setLevel(level === l ? null : l)}>
                  {LEVELS[l].many}
                  <span>{scope.filter((e) => e.level === l).length}</span>
                </button>
              ))}
            </div>
            <label className="fdll-search">
              <Search aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lines" aria-label="Search lines" />
            </label>
          </>
        )}
        {onPoll && status === "ready" && (
          <button
            type="button"
            className="fdll-follow"
            aria-pressed={following}
            onClick={() => {
              setPollFailed(false);
              if (!following && !gathered) toEnd();
              setFollowing(!following);
            }}
          >
            {following ? <Pause aria-hidden /> : <Play aria-hidden />}
            {following ? "Pause" : "Follow"}
          </button>
        )}
      </header>

      {(status === "disconnected" || pollFailed) && (
        <div className="fdll-lost" role="alert">
          <Unplug aria-hidden />
          <span>Lost the connection. New lines will not show until it is back.</span>
          {status === "disconnected" && onReconnect && (
            <button type="button" onClick={onReconnect}>
              Reconnect
            </button>
          )}
        </div>
      )}

      {chart && (
        <div className="fdll-chart">
          <div className="fdll-bars" role="group" aria-label="Lines over time. Pick a bar to see only that moment." data-picked={!!moment || undefined}>
            {bars.map((b, i) => {
              const on = !!moment && b.from < moment[1] && b.to > moment[0];
              const name = `${clock(b.from)}: ${b.total} ${b.total === 1 ? "line" : "lines"}${b.errors ? `, ${b.errors} ${b.errors === 1 ? "error" : "errors"}` : ""}`;
              return (
                <button key={i} type="button" disabled={!b.total && !on} aria-pressed={on} aria-label={name} title={name} onClick={() => setMoment(on ? null : [b.from, b.to])}>
                  <span style={{ height: `${(b.total / peak) * 100}%` }}>
                    {b.errors > 0 && <i data-level="error" style={{ flexGrow: b.errors }} />}
                    {b.warnings > 0 && <i data-level="warning" style={{ flexGrow: b.warnings }} />}
                    {b.total - b.errors - b.warnings > 0 && <i style={{ flexGrow: b.total - b.errors - b.warnings }} />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="fdll-axis" aria-hidden>
            <span>{clock(start, false)}</span>
            <span>{clock(end, false)} UTC</span>
          </div>
        </div>
      )}

      {filtered && (
        <div className="fdll-filtered" role="status">
          {shown.length} of {scope.length} lines{moment && chart ? `, ${clock(moment[0])} to ${clock(moment[1])}` : ""}
          <button type="button" onClick={clear}>
            <X aria-hidden />
            Clear
          </button>
        </div>
      )}

      {shown.length === 0 ? (
        <p className="fdll-empty">{filtered ? "No lines match." : gathered ? "No errors or warnings. Nice and quiet." : "No lines yet. They will show here once the model gets its first request."}</p>
      ) : gathered ? (
        <ul className="fdll-groups">
          {groups.map((g) => {
            const open = openKey === g.key;
            const sources = [...new Set(g.list.map((e) => e.source).filter(Boolean))].join(", ");
            return (
              <li key={g.key} data-level={g.last.level}>
                <button type="button" className="fdll-group" aria-expanded={open} aria-controls={`${uid}-${g.key}`} onClick={() => toggle(g.key)}>
                  <strong>{g.list.length}</strong>
                  <span>
                    <span className="fdll-sr">{g.list.length === 1 ? LEVELS[g.last.level].one : LEVELS[g.last.level].many}: </span>
                    {g.last.message}
                    <small>
                      {sources && `${sources}, `}last at {clock(g.last.at)}
                    </small>
                  </span>
                  <ChevronRight className="fdll-chev" aria-hidden />
                </button>
                {open && facts(g.last, g.key, [{ label: "First seen", value: clock(g.list[0].at) }])}
              </li>
            );
          })}
        </ul>
      ) : tail ? (
        <ul className="fdll-lines">{lines.slice(-tailCount).map(line)}</ul>
      ) : (
        <div className="fdll-window">
          <div
            className="fdll-scroll"
            ref={scroller}
            tabIndex={0}
            role="region"
            aria-label="Log lines"
            onScroll={(e) => {
              const el = e.currentTarget;
              atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
              if (atEnd.current && unseen) setUnseen(0);
            }}
          >
            <ul className="fdll-lines">{lines.map(line)}</ul>
          </div>
          {unseen > 0 && (
            <button type="button" className="fdll-jump" onClick={toEnd}>
              <ArrowDown aria-hidden />
              {unseen} new {unseen === 1 ? "line" : "lines"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
