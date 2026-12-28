"use client";

import { useState, type CSSProperties } from "react";
import { RotateCw, TriangleAlert } from "lucide-react";
import type { CustodyKey, KeyCustodyProps, KeyCustodySize, KeyCustodyTokens, KeyCustodyVariant, KeyHolder } from "./types";
import "./key-custody.css";

export const KEY_CUSTODY_BASE_TOKENS: KeyCustodyTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  keyWidth: 84,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  warnColor: "#96590c",
  dangerColor: "#b83a34",
};

export const KEY_CUSTODY_SIZES: Record<KeyCustodySize, Partial<KeyCustodyTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12, keyWidth: 70 },
  md: { fontSize: 13, padding: 18, radius: 14, keyWidth: 84 },
  lg: { fontSize: 14, padding: 24, radius: 16, keyWidth: 104 },
};

export const KEY_CUSTODY_VARIANTS: Record<KeyCustodyVariant, { label: string; description: string }> = {
  list: { label: "List", description: "One row per key" },
  cards: { label: "Cards", description: "A grid, for a full page" },
  compact: { label: "Compact", description: "Key, name and when it is due" },
};

export function resolveKeyCustodyTokens(size: KeyCustodySize = "md", overrides?: Partial<KeyCustodyTokens>): KeyCustodyTokens {
  return { ...KEY_CUSTODY_BASE_TOKENS, ...KEY_CUSTODY_SIZES[size], ...overrides };
}

export function keyCustodyTokensToStyle(t: Partial<KeyCustodyTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdkc-radius": px(t.radius),
    "--fdkc-pad": px(t.padding),
    "--fdkc-font": px(t.fontSize),
    "--fdkc-key-w": px(t.keyWidth),
    "--fdkc-bg": t.background,
    "--fdkc-surface": t.surface,
    "--fdkc-border": t.borderColor,
    "--fdkc-text": t.textColor,
    "--fdkc-muted": t.mutedColor,
    "--fdkc-accent": t.accent,
    "--fdkc-warn": t.warnColor,
    "--fdkc-danger": t.dangerColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const DAY = 86_400_000;
const HOLDERS: Record<KeyHolder, string> = { you: "Held by you", hardware: "Held by you", vendor: "Held by the vendor" };

/** A key whose teeth are cut from its fingerprint, so a rotated key looks different. The head tells who holds it. */
function KeyShape({ holder, fingerprint }: { holder: KeyHolder; fingerprint: string }) {
  const cuts = [
    ...fingerprint
      .replace(/[^0-9a-f]/gi, "")
      .padEnd(7, "0")
      .slice(0, 7),
  ].map((c) => 3 + (parseInt(c, 16) % 6) * 1.5);
  return (
    <svg className="fdkc-key" viewBox="0 0 84 34" aria-hidden>
      {holder === "hardware" ? (
        <path fillRule="evenodd" d="M9 2h14a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Zm1.5 8.500v9h9v-9Z" />
      ) : holder === "vendor" ? (
        <path fillRule="evenodd" d="M16 1 30 9v12L16 29 2 21V9Zm0 9.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9Z" />
      ) : (
        <path fillRule="evenodd" d="M16 1a14 14 0 1 1 0 28 14 14 0 0 1 0-28Zm-3.500 9.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9Z" />
      )}
      <path d="M27 11.500h52l4 3.500-4 3.500H27Z" />
      {cuts.map((h, i) => (
        <rect key={i} x={37 + i * 6} y={18} width={i % 2 ? 4.5 : 6} height={h} rx={0.8} />
      ))}
    </svg>
  );
}

export function KeyCustody({ keys, asOf, title = "Encryption keys", onRotate, onSuspend, variant = "list", size = "md", status = "ready", tokens, className }: KeyCustodyProps) {
  // Changes made here, on top of the props.
  const [edits, setEdits] = useState<Record<string, Partial<CustodyKey>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [said, setSaid] = useState<{ id: string; text: string; failed?: boolean } | null>(null);

  const root = {
    className: className ? `fdkc ${className}` : "fdkc",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: keyCustodyTokensToStyle(resolveKeyCustodyTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <header className="fdkc-head">
          <h3>{title}</h3>
        </header>
        <div className="fdkc-skeleton">
          {[0, 1, 2].map((i) => (
            <span key={i} />
          ))}
        </div>
      </div>
    );
  }

  const live = keys.map((k) => ({ ...k, ...edits[k.id] }));
  const mine = live.filter((k) => k.holder !== "vendor").length;
  const edit = (id: string, patch: Partial<CustodyKey>) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } }));

  const rotate = async (k: CustodyKey) => {
    setBusy(k.id);
    setConfirm(null);
    setSaid(null);
    try {
      const fingerprint = await onRotate!(k);
      edit(k.id, { fingerprint, rotatedAt: asOf });
      setSaid({ id: k.id, text: "New key cut. The old one still opens older data." });
    } catch {
      setSaid({ id: k.id, text: "Could not rotate. The current key still works.", failed: true });
    }
    setBusy(null);
  };
  const suspend = async (k: CustodyKey, suspended: boolean) => {
    setBusy(k.id);
    setConfirm(null);
    setSaid(null);
    try {
      await onSuspend!(k, suspended);
      edit(k.id, { suspended });
    } catch {
      setSaid({ id: k.id, text: suspended ? "Could not cut access. The key is still in use." : "Could not restore access.", failed: true });
    }
    setBusy(null);
  };

  return (
    <section {...root} aria-label={title}>
      <header className="fdkc-head">
        <h3>{title}</h3>
        <p>{mine === live.length ? "You hold every key" : `You hold ${mine} of ${live.length}`}</p>
      </header>
      <ul className="fdkc-keys">
        {live.map((k) => {
          const age = Math.max(0, Math.round((Date.parse(asOf) - Date.parse(k.rotatedAt)) / DAY));
          const left = k.rotateEvery - age;
          const late = left < 0;
          const soon = !late && left <= 14;
          const due = late ? `${-left} ${left === -1 ? "day" : "days"} overdue` : left === 0 ? "Due today" : `New key in ${left} ${left === 1 ? "day" : "days"}`;
          const working = busy === k.id;
          const note = said?.id === k.id ? said : null;
          return (
            <li key={k.id} data-suspended={k.suspended || undefined} data-due={late ? "late" : soon ? "soon" : undefined}>
              <div className="fdkc-ring" data-holder={k.holder} title={`Fingerprint ${k.fingerprint}`}>
                <KeyShape holder={k.holder} fingerprint={k.fingerprint} />
                {variant !== "compact" && (
                  <code>
                    {k.fingerprint.slice(0, 4)} {k.fingerprint.slice(4, 8)}
                  </code>
                )}
              </div>
              <div className="fdkc-what">
                <strong>{k.name}</strong>
                {variant !== "compact" && (
                  <>
                    <span>{k.suspended ? `${k.protects} can't be read` : `Locks ${k.protects.toLowerCase()}`}</span>
                    <span className="fdkc-kept">
                      <b>{HOLDERS[k.holder]}</b>, {k.keptIn}
                    </span>
                  </>
                )}
              </div>
              <div className="fdkc-age">
                <span>{k.suspended ? "Access cut" : due}</span>
                {!k.suspended && variant !== "compact" && (
                  <span className="fdkc-bar" role="img" aria-label={`Day ${age} of ${k.rotateEvery}`}>
                    <i style={{ width: `${Math.min(100, (age / k.rotateEvery) * 100)}%` }} />
                  </span>
                )}
              </div>
              {variant !== "compact" && (onRotate || onSuspend) && (
                <div className="fdkc-acts">
                  {onRotate && !k.suspended && (
                    <button type="button" disabled={working} aria-label={`Rotate ${k.name}`} onClick={() => rotate(k)}>
                      <RotateCw aria-hidden />
                      {working ? "Working" : "Rotate"}
                    </button>
                  )}
                  {onSuspend &&
                    (k.suspended ? (
                      <button type="button" disabled={working} aria-label={`Restore ${k.name}`} onClick={() => suspend(k, false)}>
                        Restore access
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-quiet
                        disabled={working}
                        aria-expanded={confirm === k.id}
                        aria-label={`Cut access to ${k.name}`}
                        onClick={() => setConfirm(confirm === k.id ? null : k.id)}
                      >
                        Cut access
                      </button>
                    ))}
                </div>
              )}
              {confirm === k.id && (
                <div className="fdkc-confirm">
                  <TriangleAlert aria-hidden />
                  <p>{k.protects} can&apos;t be read by anyone, the models included, until you restore access.</p>
                  <div>
                    <button type="button" onClick={() => setConfirm(null)}>
                      Keep
                    </button>
                    <button type="button" data-danger onClick={() => suspend(k, true)}>
                      Cut access
                    </button>
                  </div>
                </div>
              )}
              {note && (
                <p className="fdkc-note" role="status" data-failed={note.failed || undefined}>
                  {note.text}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
