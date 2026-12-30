"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { DropdownMenu, Switch } from "radix-ui";
import { ArrowDown, ArrowUp, Check, ChevronDown, KeyRound, Plus, Search, X } from "lucide-react";
import type { AccessMember, AccessSortKey, SecurityAccessProps, SecurityAccessSize, SecurityAccessTokens, SecurityAccessVariant } from "./types";
import "./security-access.css";

export const SECURITY_ACCESS_BASE_TOKENS: SecurityAccessTokens = {
  radius: 12,
  padding: 18,
  fontSize: 13,
  rowHeight: 48,
  panelRadius: 7,
  background: "#ffffff",
  borderColor: "#e6e6e8",
  textColor: "#17181c",
  mutedColor: "#696b73",
  primaryColor: "#2a4bd7",
  primaryTextColor: "#ffffff",
  problemColor: "#c8321f",
};

export const SECURITY_ACCESS_SIZES: Record<SecurityAccessSize, Partial<SecurityAccessTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42 },
  md: { padding: 18, fontSize: 13, rowHeight: 48 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54 },
};

export const SECURITY_ACCESS_VARIANTS: Record<SecurityAccessVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "The rules for signing in, and who can get in" },
  compact: { label: "Compact", description: "Who can get in, for a page with its own heading" },
};

export function resolveSecurityAccessTokens(size: SecurityAccessSize = "md", overrides?: Partial<SecurityAccessTokens>): SecurityAccessTokens {
  return { ...SECURITY_ACCESS_BASE_TOKENS, ...SECURITY_ACCESS_SIZES[size], ...overrides };
}

export function securityAccessTokensToStyle(t: Partial<SecurityAccessTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdsa-radius": px(t.radius),
    "--fdsa-pad": px(t.padding),
    "--fdsa-font": px(t.fontSize),
    "--fdsa-row": px(t.rowHeight),
    "--fdsa-panel": px(t.panelRadius),
    "--fdsa-bg": t.background,
    "--fdsa-border": t.borderColor,
    "--fdsa-text": t.textColor,
    "--fdsa-muted": t.mutedColor,
    "--fdsa-primary": t.primaryColor,
    "--fdsa-on-primary": t.primaryTextColor,
    "--fdsa-problem": t.problemColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a face with a name, a field. */
const ROOM: Record<string, number> = { name: 160, role: 118 };

/* --------------------------------- Resizing -------------------------------- */

const between = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Follows the pointer from a press on a handle until it is let go. */
function follow(e: PointerEvent<HTMLElement>, along: "x" | "y", move: (by: number) => void, end?: () => void) {
  // A finger on the edge of a row is scrolling.
  if (e.button || (along === "y" && e.pointerType === "touch")) return;
  e.preventDefault();
  const el = e.currentTarget;
  const at = (ev: { clientX: number; clientY: number }) => (along === "x" ? ev.clientX : ev.clientY);
  const from = at(e);
  const on = (ev: globalThis.PointerEvent) => move(at(ev) - from);
  const off = () => {
    el.removeEventListener("pointermove", on);
    el.removeEventListener("lostpointercapture", off);
    delete el.dataset.held;
    end?.();
  };
  el.setPointerCapture(e.pointerId);
  el.dataset.held = "";
  el.addEventListener("pointermove", on);
  el.addEventListener("lostpointercapture", off);
}

/** The edge people drag. The same is done from the keyboard with Shift and the arrows, on the button beside it. */
function Edge({ along, onStart, onReset }: { along: "x" | "y"; onStart: (el: HTMLElement) => (by: number) => void; onReset: () => void }) {
  return <span className="fdsa-edge" data-along={along} aria-hidden onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))} onDoubleClick={onReset} onClick={(e) => e.stopPropagation()} />;
}

/** The narrowest a column goes: the first four letters of its heading stay readable, and a short one stays whole. */
function leastOf(th: HTMLElement) {
  const text = th.querySelector("button > span")?.firstChild;
  if (!text) return 64;
  const long = text.textContent!.length > 5;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, long ? 4 : text.textContent!.length);
  const { paddingLeft, paddingRight, fontSize } = getComputedStyle(th);
  // Beside the letters: the dots, the arrow and its gap.
  return Math.ceil(range.getBoundingClientRect().width + (long ? parseFloat(fontSize) : 0) + 17 + parseFloat(paddingLeft) + parseFloat(paddingRight));
}

/** Widths of a table that always fills its frame: what one column gains, the next one gives. In percent, so they keep when the frame changes. */
function shareWidths(el: HTMLElement, set: (w: Record<string, number>) => void) {
  const th = el.closest("th")!;
  const cells = [...th.parentElement!.children] as HTMLElement[];
  const from = cells.map((c) => c.getBoundingClientRect().width);
  const total = th.parentElement!.getBoundingClientRect().width;
  const i = cells.indexOf(th);
  if (i + 1 >= cells.length) return () => {};
  const least = [cells[i], cells[i + 1]].map((c) => Math.max(leastOf(c), ROOM[c.dataset.col!] ?? 0));
  return (by: number) => {
    const d = between(by, Math.min(0, least[0] - from[i]), Math.max(0, from[i + 1] - least[1]));
    set(Object.fromEntries(cells.map((c, n) => [c.dataset.col, ((from[n] + (n === i ? d : n === i + 1 ? -d : 0)) / total) * 100])));
  };
}

/** Column widths and row heights people chose. A double-click on an edge puts it back. */
function useSizes() {
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [heights, setHeights] = useState<Record<string, number>>({});
  const pull = (el: HTMLElement, id: string) => {
    const from = el.closest("tr")!.getBoundingClientRect().height;
    return (by: number) => setHeights((h) => ({ ...h, [id]: between(from + by, 34, 200) }));
  };
  return {
    widthOf: (col: string) => (widths[col] ? ({ "--w": `${widths[col]}%` } as CSSProperties) : undefined),
    heightOf: (id: string) => (heights[id] ? ({ "--fdsa-row": `${heights[id]}px` } as CSSProperties) : undefined),
    colEdge: <Edge along="x" onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />,
    rowEdge: (id: string) => <Edge along="y" onStart={(el) => pull(el, id)} onReset={() => setHeights((h) => ({ ...h, [id]: 0 }))} />,
    onHeadKey: (e: KeyboardEvent<HTMLElement>) => {
      if (!e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      shareWidths(e.currentTarget, setWidths)(e.key === "ArrowRight" ? 16 : -16);
    },
    onRowKey: (e: KeyboardEvent<HTMLElement>, id: string) => {
      if (!e.shiftKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      pull(e.currentTarget, id)(e.key === "ArrowDown" ? 8 : -8);
    },
  };
}

/** The nearest thing around it that scrolls, or the page. */
function scroller(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  return window;
}

/** One open row at a time. A row above that closes would pull the pressed one away from the pointer, so it is put back. */
function useOpenRow(value: string | null | undefined, initial: string | null, onChange?: (id: string | null) => void) {
  const [own, setOwn] = useState<string | null>(initial);
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);
  const opened = value !== undefined ? value : own;
  useLayoutEffect(() => {
    if (!held.current) return;
    const { row, top } = held.current;
    held.current = null;
    const moved = row.getBoundingClientRect().top - top;
    if (row.isConnected && Math.abs(moved) > 1) scroller(row).scrollBy({ top: moved, behavior: "instant" });
  }, [opened]);
  const show = (id: string | null) => {
    setOwn(id);
    onChange?.(id);
  };
  const toggle = (id: string, el: HTMLElement) => {
    const row = el.closest("tr");
    if (row) held.current = { row, top: row.getBoundingClientRect().top };
    show(opened === id ? null : id);
  };
  return { opened, show, toggle };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayNumber = (iso: string) => Math.floor(Date.parse(iso) / 864e5);
/** Written out by hand, so the server and the browser agree. */
function dayOf(iso: string, now?: string) {
  const d = new Date(iso);
  if (now && dayNumber(now) === dayNumber(iso)) return "Today";
  if (now && dayNumber(now) - dayNumber(iso) === 1) return "Yesterday";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${now && new Date(now).getUTCFullYear() !== d.getUTCFullYear() ? ` ${d.getUTCFullYear()}` : ""}`;
}

function SearchField({ value, label, disabled, onChange }: { value: string; label: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <label className="fdsa-search">
      <Search aria-hidden />
      <input
        type="text"
        value={value}
        placeholder={label}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <X aria-hidden />
        </button>
      )}
    </label>
  );
}

type Option = { value: string; label: string; disabled?: boolean };

function Options({ value, options, onChange }: { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Content className="fdsa-menu" align="start" sideOffset={4} collisionPadding={8}>
      <DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
        {options.map((o) => (
          <DropdownMenu.RadioItem key={o.value} value={o.value} disabled={o.disabled}>
            <span>{o.label}</span>
            <DropdownMenu.ItemIndicator>
              <Check aria-hidden />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </DropdownMenu.Content>
  );
}

/** A value with a menu to change it. */
function Field({ value, options, label, disabled, onChange }: { value: string; options: Option[]; label: string; disabled?: boolean; onChange: (value: string) => void }) {
  const now = options.find((o) => o.value === value)?.label ?? value;
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="fdsa-field" aria-label={`${label}: ${now}`} disabled={disabled}>
        <span>{now}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <Options value={value} options={options} onChange={onChange} />
    </DropdownMenu.Root>
  );
}

type SortState<K> = { key: K; direction: "asc" | "desc" };
/** Words start from A, numbers and dates from the most. */
const nextSort = <K extends string>(s: SortState<K>, key: K, words: boolean): SortState<K> => (s.key === key ? { key, direction: s.direction === "asc" ? "desc" : "asc" } : { key, direction: words ? "asc" : "desc" });

const asOptions = (list: string[]): Option[] => list.map((value) => ({ value, label: value }));

const COLUMNS: { key: AccessSortKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "role", label: "Role" },
  { key: "sign", label: "Signs in with" },
  { key: "seen", label: "Last here" },
];

function Face({ member }: { member: AccessMember }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (member.avatarUrl) return <img className="fdsa-face" src={member.avatarUrl} alt="" />;
  return (
    <i className="fdsa-face" aria-hidden>
      {member.kind === "key" ? <KeyRound /> : member.name.slice(0, 1).toUpperCase()}
    </i>
  );
}

export function SecurityAccess({
  members,
  rules = [],
  roles,
  levels = ["No access", "Can view", "Can edit"],
  now,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onRuleChange,
  onRoleChange,
  onGrantChange,
  onFix,
  onSignOut,
  onRemove,
  onInvite,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SecurityAccessProps) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState<AccessSortKey>>({ key: "seen", direction: "desc" });
  /** The invitation being written, or null. */
  const [invite, setInvite] = useState<{ email: string; role: string } | null>(null);
  const inviteButton = useRef<HTMLButtonElement>(null);
  const { opened, toggle } = useOpenRow(openId, defaultOpenId, onOpenChange);
  const sizes = useSizes();

  const full = variant === "full";
  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !members.length ? "empty" : null;
  const safe = members.filter((m) => !m.problem).length;

  const words = full ? query.trim().toLowerCase().split(/\s+/).filter(Boolean) : [];
  const compare = (a: AccessMember, b: AccessMember) => {
    if (sort.key === "name") return a.name.localeCompare(b.name, "en");
    if (sort.key === "role") return roles.indexOf(a.role) - roles.indexOf(b.role);
    // What needs fixing first, then by name.
    if (sort.key === "sign") return Number(!a.problem) - Number(!b.problem) || a.signsInWith.localeCompare(b.signsInWith, "en");
    return (a.lastSeen ? Date.parse(a.lastSeen) : 0) - (b.lastSeen ? Date.parse(b.lastSeen) : 0);
  };
  const shown = members
    .filter((m) => {
      const about = `${m.name} ${m.about ?? ""} ${m.role} ${m.signsInWith} ${m.kind} ${(m.grants ?? []).filter((g) => g.level !== levels[0]).map((g) => g.name).join(" ")}`.toLowerCase();
      return words.every((w) => about.includes(w));
    })
    .sort((a, b) => compare(a, b) * (sort.direction === "asc" ? 1 : -1) || a.name.localeCompare(b.name, "en"));

  const closeInvite = () => {
    setInvite(null);
    inviteButton.current?.focus();
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    onInvite?.(invite.email.trim(), invite.role);
    closeInvite();
  };
  const seen = (iso?: string) => (iso ? <time dateTime={iso}>{dayOf(iso, now)}</time> : <span data-quiet>Not yet</span>);

  const insideOf = (m: AccessMember) => (
    <>
      <div className="fdsa-about">
        <p>{m.problem ? <span data-problem>{m.problem}</span> : m.about}</p>
        {m.problem && m.fix && onFix && (
          <button type="button" className="fdsa-btn" onClick={() => onFix(m)}>
            {m.fix}
          </button>
        )}
        {onRemove && !m.locked && (
          <button type="button" className="fdsa-btn" onClick={() => onRemove(m)}>
            Remove access
          </button>
        )}
      </div>
      {Boolean(m.grants?.length) && (
        <ul className="fdsa-list" style={{ "--cols": "minmax(0, 1fr) 11.5em" } as CSSProperties}>
          <li aria-hidden>
            <span>Can open</span>
            <span>Access</span>
          </li>
          {m.grants!.map((g) => (
            <li key={g.id}>
              <span>{g.name}</span>
              {onGrantChange ? <Field value={g.level} label={`${g.name}, access`} options={asOptions(levels)} onChange={(v) => onGrantChange(m, g, v)} /> : <span>{g.level}</span>}
            </li>
          ))}
        </ul>
      )}
      {Boolean(m.devices?.length) && (
        <ul className="fdsa-list" style={{ "--cols": "minmax(0, 1fr) minmax(0, 1fr) 7em 6.8em" } as CSSProperties}>
          <li aria-hidden>
            <span>Signed in on</span>
            <span>Place</span>
            <span>Last used</span>
            <span>Action</span>
          </li>
          {m.devices!.map((d) => (
            <li key={d.id}>
              <span>{d.name}</span>
              <span data-quiet>{d.place}</span>
              {seen(d.lastSeen)}
              {d.current ? (
                <span data-quiet>This one</span>
              ) : (
                onSignOut && (
                  <button type="button" className="fdsa-btn" aria-label={`Sign out ${d.name}`} onClick={() => onSignOut(m, d)}>
                    Sign out
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <section
      className={className ? `fdsa ${className}` : "fdsa"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={securityAccessTokensToStyle(resolveSecurityAccessTokens(size, tokens))}
      aria-label="Security and access"
      aria-busy={status === "loading" || undefined}
    >
      {full && !message && (
        <header className="fdsa-head">
          <p>
            {ready ? (
              <strong>
                {safe} of {members.length} sign in safely
              </strong>
            ) : (
              <span className="fdsa-title-wait" />
            )}
          </p>
          <SearchField value={query} label="Search people" disabled={!ready} onChange={setQuery} />
          {onInvite && (
            <button ref={inviteButton} type="button" className="fdsa-btn" data-kind="primary" disabled={!ready} aria-expanded={Boolean(invite)} onClick={() => setInvite((i) => (i ? null : { email: "", role: roles[roles.length - 1] }))}>
              <Plus aria-hidden />
              Invite someone
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdsa-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "This page didn’t load" : "No one can get in yet"}</strong>
            {message === "error" ? "Nobody’s access has changed. Check your connection and try again." : "People and keys show up here once they have access."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdsa-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {invite && !message && (
        <form
          className="fdsa-invite"
          onSubmit={send}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.defaultPrevented) closeInvite();
          }}
        >
          <input type="email" required autoFocus value={invite.email} placeholder="Email address" aria-label="Email address" onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
          <Field value={invite.role} label="Role" options={asOptions(roles)} onChange={(role) => setInvite({ ...invite, role })} />
          <button type="button" className="fdsa-btn" onClick={closeInvite}>
            Cancel
          </button>
          <button type="submit" className="fdsa-btn" disabled={!invite.email.trim()}>
            Send invite
          </button>
        </form>
      )}

      {full && ready && !message && rules.length > 0 && (
        <ul className="fdsa-rules">
          {rules.map((r) => (
            <li key={r.id}>
              <p id={`${uid}-${r.id}`}>
                <b>{r.name}</b>
                {r.about && <span data-quiet>{r.about}</span>}
              </p>
              {r.options ? (
                <div>
                  <Field value={r.value ?? r.options[0]} label={r.name} options={asOptions(r.options)} disabled={r.locked || !onRuleChange} onChange={(v) => onRuleChange?.(r, v)} />
                </div>
              ) : (
                <Switch.Root className="fdsa-switch" checked={Boolean(r.on)} disabled={r.locked || !onRuleChange} aria-labelledby={`${uid}-${r.id}`} onCheckedChange={(v) => onRuleChange?.(r, v)}>
                  <Switch.Thumb />
                </Switch.Root>
              )}
            </li>
          ))}
        </ul>
      )}

      {!message && (
        <table className="fdsa-table">
          <thead>
            <tr>
              {COLUMNS.map((c, i) => {
                const on = sort.key === c.key;
                const Arrow = on && sort.direction === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)} aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                    <button type="button" data-on={on || undefined} disabled={!ready} onClick={() => setSort((s) => nextSort(s, c.key, c.key !== "seen"))} onKeyDown={sizes.onHeadKey}>
                      <span>{c.label}</span>
                      <Arrow aria-hidden />
                    </button>
                    {i < COLUMNS.length - 1 && sizes.colEdge}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="fdsa-wait">
                  <td colSpan={COLUMNS.length}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              shown.map((m) => {
                const open = opened === m.id;
                return (
                  <Fragment key={m.id}>
                    <tr
                      className="fdsa-row"
                      data-member={m.id}
                      data-open={open || undefined}
                      style={sizes.heightOf(m.id)}
                      onClick={(e) => {
                        if (!(e.target as HTMLElement).closest("button, [role=menu]")) toggle(m.id, e.currentTarget);
                      }}
                    >
                      <td data-col="name">
                        <div>
                          <Face member={m} />
                          <button type="button" className="fdsa-name" aria-expanded={open} aria-controls={open ? `${uid}-in-${m.id}` : undefined} onClick={(e) => toggle(m.id, e.currentTarget)} onKeyDown={(e) => sizes.onRowKey(e, m.id)}>
                            <span title={m.name}>{m.name}</span>
                            <ChevronDown aria-hidden />
                          </button>
                        </div>
                        {sizes.rowEdge(m.id)}
                      </td>
                      <td data-col="role">{onRoleChange ? <Field value={m.role} label={`${m.name}, role`} options={asOptions(roles)} disabled={m.locked} onChange={(v) => onRoleChange(m, v)} /> : <div>{m.role}</div>}</td>
                      <td data-col="sign">
                        <div data-problem={Boolean(m.problem) || undefined}>{m.signsInWith}</div>
                      </td>
                      <td data-col="seen">{seen(m.lastSeen)}</td>
                    </tr>
                    {open && (
                      <tr className="fdsa-inside" id={`${uid}-in-${m.id}`}>
                        <td colSpan={COLUMNS.length}>
                          <div>
                            <div>{insideOf(m)}</div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            {ready && !shown.length && (
              <tr className="fdsa-none">
                <td colSpan={COLUMNS.length}>
                  <p>Nothing matches “{query.trim()}”.</p>
                  <button type="button" className="fdsa-btn" data-kind="link" onClick={() => setQuery("")}>
                    Show everyone
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      <span className="fdsa-hidden" role="status">
        {ready && words.length > 0 ? `${shown.length} found` : ""}
      </span>
    </section>
  );
}
