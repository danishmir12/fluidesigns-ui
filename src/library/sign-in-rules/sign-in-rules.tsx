"use client";

import { Fragment, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { DropdownMenu, Switch } from "radix-ui";
import { Check, ChevronDown, KeyRound } from "lucide-react";
import type { RuleValue, SignInException, SignInRule, SignInRulesProps, SignInRulesSize, SignInRulesTokens, SignInRulesVariant } from "./types";
import "./sign-in-rules.css";

export const SIGN_IN_RULES_BASE_TOKENS: SignInRulesTokens = {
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
  attentionColor: "#a94a14",
};

export const SIGN_IN_RULES_SIZES: Record<SignInRulesSize, Partial<SignInRulesTokens>> = {
  sm: { padding: 14, fontSize: 12, rowHeight: 42 },
  md: { padding: 18, fontSize: 13, rowHeight: 48 },
  lg: { padding: 22, fontSize: 14.5, rowHeight: 54 },
};

export const SIGN_IN_RULES_VARIANTS: Record<SignInRulesVariant, { label: string; description: string }> = {
  full: { label: "Full", description: "Every rule, and who doesn't follow it yet" },
  compact: { label: "Compact", description: "The rules and their settings only" },
};

export function resolveSignInRulesTokens(size: SignInRulesSize = "md", overrides?: Partial<SignInRulesTokens>): SignInRulesTokens {
  return { ...SIGN_IN_RULES_BASE_TOKENS, ...SIGN_IN_RULES_SIZES[size], ...overrides };
}

export function signInRulesTokensToStyle(t: Partial<SignInRulesTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdsr-radius": px(t.radius),
    "--fdsr-pad": px(t.padding),
    "--fdsr-font": px(t.fontSize),
    "--fdsr-row": px(t.rowHeight),
    "--fdsr-panel": px(t.panelRadius),
    "--fdsr-bg": t.background,
    "--fdsr-border": t.borderColor,
    "--fdsr-text": t.textColor,
    "--fdsr-muted": t.mutedColor,
    "--fdsr-primary": t.primaryColor,
    "--fdsr-on-primary": t.primaryTextColor,
    "--fdsr-problem": t.problemColor,
    "--fdsr-attention": t.attentionColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/** Wider than their heading: a name, a count, a field. */
const ROOM: Record<string, number> = { name: 170, who: 110, set: 130 };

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

/** The edge people drag. A row's is done from the keyboard with Shift and the arrows, on the name beside it. */
function Edge({ along, onStart, onReset, column }: { along: "x" | "y"; onStart: (el: HTMLElement) => (by: number) => void; onReset: () => void; column?: { label: string; width?: number } }) {
  return (
    <span
      className="fdsr-edge"
      data-along={along}
      {...(column
        ? {
            role: "separator",
            tabIndex: 0,
            "aria-orientation": "vertical" as const,
            "aria-label": `Width of ${column.label}`,
            "aria-valuenow": column.width && Math.round(column.width),
            onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              onStart(e.currentTarget)(e.key === "ArrowRight" ? 16 : -16);
            },
          }
        : { "aria-hidden": true })}
      onPointerDown={(e) => follow(e, along, onStart(e.currentTarget))}
      onDoubleClick={onReset}
      onClick={(e) => e.stopPropagation()}
    />
  );
}

/** The narrowest a column goes: the first four letters of its heading stay readable, and a short one stays whole. */
function leastOf(th: HTMLElement) {
  const text = th.querySelector("span")?.firstChild;
  if (!text) return 64;
  const long = text.textContent!.length > 5;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, long ? 4 : text.textContent!.length);
  const { paddingLeft, paddingRight, fontSize } = getComputedStyle(th);
  // Beside the letters: the dots, and a little room.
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
    heightOf: (id: string) => (heights[id] ? ({ "--fdsr-row": `${heights[id]}px` } as CSSProperties) : undefined),
    colEdge: (col: string, label: string) => <Edge along="x" column={{ label, width: widths[col] }} onStart={(el) => shareWidths(el, setWidths)} onReset={() => setWidths({})} />,
    rowEdge: (id: string) => <Edge along="y" onStart={(el) => pull(el, id)} onReset={() => setHeights((h) => ({ ...h, [id]: 0 }))} />,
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

type Option = { value: string; label: string; disabled?: boolean };

function Options({ value, options, onChange }: { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu.Content className="fdsr-menu" align="start" sideOffset={4} collisionPadding={8}>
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
      <DropdownMenu.Trigger className="fdsr-field" aria-label={`${label}: ${now}`} disabled={disabled}>
        <span>{now}</span>
        <ChevronDown aria-hidden />
      </DropdownMenu.Trigger>
      <Options value={value} options={options} onChange={onChange} />
    </DropdownMenu.Root>
  );
}

const asOptions = (list: string[]): Option[] => list.map((value) => ({ value, label: value }));
const isOn = (r: SignInRule, v: RuleValue) => (typeof v === "boolean" ? v : v !== r.off);
const effectOf = (r: SignInRule, v: RuleValue) => r.effects?.[typeof v === "boolean" ? (v ? "on" : "off") : v];

function Face({ who }: { who: SignInException }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (who.avatarUrl) return <img className="fdsr-face" src={who.avatarUrl} alt="" />;
  return (
    <i className="fdsr-face" aria-hidden>
      {who.kind === "key" ? <KeyRound /> : who.name.slice(0, 1).toUpperCase()}
    </i>
  );
}

export function SignInRules({
  rules,
  defaultDraft = {},
  openId,
  defaultOpenId = null,
  onOpenChange,
  onSave,
  onFix,
  onReload,
  variant = "full",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SignInRulesProps) {
  const uid = useId();
  /** What was changed and isn't saved yet, by rule. */
  const [draft, setDraft] = useState<Record<string, RuleValue>>(defaultDraft);
  const { opened, toggle } = useOpenRow(openId, defaultOpenId, onOpenChange);
  const sizes = useSizes();

  const full = variant === "full";
  const ready = status === "ready";
  const message = status === "error" ? "error" : ready && !rules.length ? "empty" : null;
  const valueOf = (r: SignInRule) => draft[r.id] ?? r.value;
  const changed = rules.filter((r) => valueOf(r) !== r.value);
  const on = rules.filter((r) => isOn(r, r.value)).length;
  const columns = [{ key: "name", label: "Rule" }, ...(full ? [{ key: "who", label: "Follow it" }] : []), { key: "set", label: "Setting" }];

  const save = () => {
    onSave?.(Object.fromEntries(changed.map((r) => [r.id, valueOf(r)])));
    setDraft({});
  };

  return (
    <section
      className={className ? `fdsr ${className}` : "fdsr"}
      data-variant={variant}
      data-size={size}
      data-status={status}
      style={signInRulesTokensToStyle(resolveSignInRulesTokens(size, tokens))}
      aria-label="Sign-in rules"
      aria-busy={status === "loading" || undefined}
    >
      {!message && (
        <header className="fdsr-head">
          <p aria-live="polite">
            {!ready ? (
              <span className="fdsr-title-wait" />
            ) : (
              <strong>{changed.length ? `${changed.length} ${changed.length === 1 ? "change" : "changes"} to save` : `${on} of ${rules.length} rules on`}</strong>
            )}
          </p>
          {ready && changed.length > 0 && (
            <button type="button" className="fdsr-btn" onClick={() => setDraft({})}>
              Cancel
            </button>
          )}
          {onSave && (
            <button type="button" className="fdsr-btn" data-kind="primary" disabled={!ready || !changed.length} onClick={save}>
              Save changes
            </button>
          )}
        </header>
      )}

      {message && (
        <div className="fdsr-message" role={message === "error" ? "alert" : undefined}>
          <p>
            <strong>{message === "error" ? "The rules didn’t load" : "No rules yet"}</strong>
            {message === "error" ? "They still apply. Check your connection and try again." : "Anyone with a password can sign in."}
          </p>
          {message === "error" && onReload && (
            <button type="button" className="fdsr-btn" data-kind="primary" onClick={onReload}>
              Try again
            </button>
          )}
        </div>
      )}

      {!message && (
        <table className="fdsr-table">
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th key={c.key} scope="col" data-col={c.key} style={sizes.widthOf(c.key)}>
                  <span>{c.label}</span>
                  {i < columns.length - 1 && sizes.colEdge(c.key, c.label)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {status === "loading" &&
              [0, 1, 2, 3, 4].map((i) => (
                <tr key={i} className="fdsr-wait">
                  <td colSpan={columns.length}>
                    <span />
                  </td>
                </tr>
              ))}
            {ready &&
              rules.map((r) => {
                const value = valueOf(r);
                const missing = r.missing ?? [];
                // Who follows a rule is known once it is saved and on.
                const known = isOn(r, r.value) && value === r.value;
                const opens = full && known && missing.length > 0;
                const open = opens && opened === r.id;
                const effect = value !== r.value ? effectOf(r, value) : undefined;
                const unit = r.unit ?? "people";
                return (
                  <Fragment key={r.id}>
                    <tr
                      className="fdsr-row"
                      data-rule={r.id}
                      data-open={open || undefined}
                      data-opens={opens || undefined}
                      style={sizes.heightOf(r.id)}
                      onClick={(e) => {
                        if (opens && !(e.target as HTMLElement).closest("button, [role=menu]")) toggle(r.id, e.currentTarget);
                      }}
                    >
                      <td data-col="name">
                        <div>
                          {opens ? (
                            <button type="button" className="fdsr-name" aria-expanded={open} aria-controls={open ? `${uid}-in-${r.id}` : undefined} onClick={(e) => toggle(r.id, e.currentTarget)} onKeyDown={(e) => sizes.onRowKey(e, r.id)}>
                              <span id={`${uid}-${r.id}`}>{r.name}</span>
                              <ChevronDown aria-hidden />
                            </button>
                          ) : (
                            <span className="fdsr-name">
                              <span id={`${uid}-${r.id}`}>{r.name}</span>
                            </span>
                          )}
                          {(effect ?? r.about) && (
                            <span className="fdsr-note" data-attention={Boolean(effect) || undefined} title={effect ?? r.about}>
                              {effect ?? r.about}
                            </span>
                          )}
                        </div>
                        {sizes.rowEdge(r.id)}
                      </td>
                      {full && (
                        <td data-col="who">
                          {known && r.count !== undefined && (
                            <div data-problem={missing.length > 0 || undefined}>
                              {missing.length ? `${r.count - missing.length} of ${r.count}` : `All ${r.count}`} {unit}
                            </div>
                          )}
                        </td>
                      )}
                      <td data-col="set">
                        {typeof value === "string" ? (
                          <Field value={value} label={r.name} options={asOptions(r.options ?? [value])} disabled={r.locked || !onSave} onChange={(v) => setDraft((d) => ({ ...d, [r.id]: v }))} />
                        ) : (
                          <Switch.Root className="fdsr-switch" checked={value} disabled={r.locked || !onSave} aria-labelledby={`${uid}-${r.id}`} onCheckedChange={(v) => setDraft((d) => ({ ...d, [r.id]: v }))}>
                            <Switch.Thumb />
                          </Switch.Root>
                        )}
                      </td>
                    </tr>
                    {open && (
                      <tr className="fdsr-inside" id={`${uid}-in-${r.id}`}>
                        <td colSpan={columns.length}>
                          <div>
                            <div>
                              <ul className="fdsr-list" style={{ "--cols": "minmax(0, 1fr) minmax(0, 1fr) 9.4em" } as CSSProperties}>
                                <li aria-hidden>
                                  <span>Not yet</span>
                                  <span>Why</span>
                                  <span>{onFix && "Action"}</span>
                                </li>
                                {missing.map((m) => (
                                  <li key={m.id}>
                                    <span className="fdsr-who">
                                      <Face who={m} />
                                      <span title={m.name}>{m.name}</span>
                                    </span>
                                    <span data-quiet>{m.why}</span>
                                    {m.done ? (
                                      <span className="fdsr-done">
                                        <Check aria-hidden />
                                        {m.done}
                                      </span>
                                    ) : (
                                      m.fix &&
                                      onFix && (
                                        <button type="button" className="fdsr-btn" aria-label={`${m.fix}, ${m.name}`} onClick={() => onFix(r, m)}>
                                          {m.fix}
                                        </button>
                                      )
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      )}
    </section>
  );
}
