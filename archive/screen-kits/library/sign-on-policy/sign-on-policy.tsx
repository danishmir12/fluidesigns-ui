"use client";

import { useId, useState, type CSSProperties } from "react";
import { ArrowRight, Check, Clock, Copy, Globe, KeyRound, Mail, ShieldCheck, TriangleAlert, UserRound, X } from "lucide-react";
import type { SignOnDomain, SignOnPerson, SignOnPolicyProps, SignOnPolicySize, SignOnPolicyTokens, SignOnPolicyVariant, SignOnRule } from "./types";
import "./sign-on-policy.css";

export const SIGN_ON_POLICY_BASE_TOKENS: SignOnPolicyTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  okColor: "#1c7a56",
  warnColor: "#96590c",
  blockedColor: "#b83a34",
};

export const SIGN_ON_POLICY_SIZES: Record<SignOnPolicySize, Partial<SignOnPolicyTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const SIGN_ON_POLICY_VARIANTS: Record<SignOnPolicyVariant, { label: string; description: string }> = {
  panel: { label: "Panel", description: "Provider, domains, rule and the email check" },
  check: { label: "Email check", description: "Only the check: type an email, see what happens" },
  strip: { label: "Strip", description: "One line for the top of a page" },
};

export function resolveSignOnPolicyTokens(size: SignOnPolicySize = "md", overrides?: Partial<SignOnPolicyTokens>): SignOnPolicyTokens {
  return { ...SIGN_ON_POLICY_BASE_TOKENS, ...SIGN_ON_POLICY_SIZES[size], ...overrides };
}

export function signOnPolicyTokensToStyle(t: Partial<SignOnPolicyTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdsp-radius": px(t.radius),
    "--fdsp-pad": px(t.padding),
    "--fdsp-font": px(t.fontSize),
    "--fdsp-bg": t.background,
    "--fdsp-surface": t.surface,
    "--fdsp-border": t.borderColor,
    "--fdsp-text": t.textColor,
    "--fdsp-muted": t.mutedColor,
    "--fdsp-accent": t.accent,
    "--fdsp-ok": t.okColor,
    "--fdsp-warn": t.warnColor,
    "--fdsp-blocked": t.blockedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateText = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

type Outcome = {
  tone: "ok" | "warn" | "blocked" | "idle";
  /** The door in the middle of the path. */
  door: string;
  /** Where they end up. */
  end: string;
  text: string;
  person?: SignOnPerson;
};

/** What happens when `email` tries to sign in under the current rule. */
function trySignIn(email: string, rule: SignOnRule, provider: string, domains: SignOnDomain[], people: SignOnPerson[], defaultRole: string): Outcome {
  const value = email.trim().toLowerCase();
  const at = value.lastIndexOf("@");
  if (at < 1 || !value.slice(at + 1).includes(".")) return { tone: "idle", door: provider, end: "Role", text: "Type a full email address to see how that person gets in." };
  const host = value.slice(at + 1);
  const domain = domains.find((d) => d.name.toLowerCase() === host);
  const person = people.find((p) => p.email.toLowerCase() === value);
  if (!domain) return { tone: "blocked", door: "Turned away", end: "No access", text: `${host} is not one of your domains, so this person needs an invitation.` };
  if (!domain.verified) return { tone: "warn", door: "Email link", end: person?.role ?? defaultRole, person, text: `${host} is not verified yet, so they sign in with a link sent by email.` };
  if (person?.emergency) return { tone: "ok", door: `${provider} or hardware key`, end: person.role, person, text: `Emergency account. The hardware key still works if ${provider} is down.` };
  const role = person?.role ?? defaultRole;
  const why = person ? `The group ${person.group} gives them the ${role} role.` : `Not in a known group, so they start as ${role}.`;
  return rule === "required" ? { tone: "ok", door: provider, end: role, person, text: why } : { tone: "warn", door: `${provider} or password`, end: role, person, text: `${why} A password also works while single sign-on is optional.` };
}

export function SignOnPolicy({
  provider,
  domains,
  people,
  defaultRole = "Viewer",
  title = "Single sign-on",
  asOf,
  rule: ruleProp,
  defaultRule = "required",
  onRuleChange,
  onVerifyDomain,
  onConnect,
  defaultEmail = "",
  variant = "panel",
  size = "md",
  status = "ready",
  tokens,
  className,
}: SignOnPolicyProps) {
  const uid = useId();
  const [ownRule, setOwnRule] = useState<SignOnRule>(defaultRule);
  const rule = ruleProp ?? ownRule;
  const [email, setEmail] = useState(defaultEmail);
  const [openId, setOpenId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, "checking" | "found" | "missing">>({});
  const [copied, setCopied] = useState(false);

  const root = {
    className: className ? `fdsp ${className}` : "fdsp",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: signOnPolicyTokensToStyle(resolveSignOnPolicyTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdsp-skeleton">
          <span />
          {variant !== "strip" && <span />}
          {variant !== "strip" && <span />}
        </div>
      </div>
    );
  }
  if (status === "disconnected") {
    return (
      <section {...root} aria-label={title}>
        <div className="fdsp-empty">
          <span className="fdsp-mark" data-off aria-hidden>
            <KeyRound />
          </span>
          <div>
            <h3>{title}</h3>
            <p>Everyone signs in with a password. Connect your identity provider to let your own directory decide who gets in.</p>
          </div>
          {onConnect && (
            <button type="button" className="fdsp-btn" data-primary onClick={onConnect}>
              Connect provider
            </button>
          )}
        </div>
      </section>
    );
  }

  const live = domains.map((d) => (checked[d.id] === "found" ? { ...d, verified: true } : d));
  const outcome = trySignIn(email, rule, provider.name, live, people, defaultRole);
  const daysLeft = provider.certificateEnds && asOf ? Math.round((Date.parse(provider.certificateEnds) - Date.parse(asOf)) / DAY) : null;
  const ending = daysLeft !== null && daysLeft <= 30;
  const verified = live.filter((d) => d.verified).length;

  const setRule = (next: SignOnRule) => {
    if (next === rule) return;
    if (ruleProp === undefined) setOwnRule(next);
    onRuleChange?.(next);
  };
  const verify = async (d: SignOnDomain) => {
    setChecked((c) => ({ ...c, [d.id]: "checking" }));
    let found = false;
    try {
      found = !!(await onVerifyDomain?.(d));
    } catch {
      found = false;
    }
    setChecked((c) => ({ ...c, [d.id]: found ? "found" : "missing" }));
    if (found) setOpenId(null);
  };
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const mark = (
    <span className="fdsp-mark" aria-hidden>
      {provider.name.slice(0, 1)}
    </span>
  );

  if (variant === "strip") {
    return (
      <section {...root} aria-label={title}>
        {mark}
        <strong>{provider.name}</strong>
        <span className="fdsp-soft">{rule === "required" ? "required for everyone" : "optional"}</span>
        <span className="fdsp-end">
          {ending ? (
            <span className="fdsp-flag" data-tone="warn">
              <TriangleAlert aria-hidden />
              Certificate ends in {daysLeft} days
            </span>
          ) : (
            <span className="fdsp-soft">
              {verified} of {live.length} domains verified
            </span>
          )}
        </span>
      </section>
    );
  }

  const check = (
    <div className="fdsp-check" data-tone={outcome.tone}>
      <label htmlFor={`${uid}-email`}>Try an email</label>
      <div className="fdsp-try" role="group" aria-label="Examples">
        {people.slice(0, 4).map((p) => (
          <button key={p.email} type="button" aria-pressed={email.toLowerCase() === p.email.toLowerCase()} aria-label={p.name} title={p.email} onClick={() => setEmail(p.email)}>
            {/* Plain <img>: the library stays framework-free. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.avatarUrl ? <img src={p.avatarUrl} alt="" /> : initials(p.name)}
          </button>
        ))}
      </div>
      <div className="fdsp-field">
        <Mail aria-hidden />
        <input id={`${uid}-email`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={`name@${live[0]?.name ?? "company.com"}`} autoComplete="off" spellCheck={false} />
        {email && (
          <button type="button" aria-label="Clear email" onClick={() => setEmail("")}>
            <X aria-hidden />
          </button>
        )}
      </div>
      <ol className="fdsp-path">
        <li>
          <span className="fdsp-stop" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {outcome.person?.avatarUrl ? <img src={outcome.person.avatarUrl} alt="" /> : outcome.person ? initials(outcome.person.name) : <UserRound />}
          </span>
          <span>{outcome.person?.name ?? (outcome.tone === "idle" ? "Someone" : "New person")}</span>
        </li>
        <li data-door>
          <span className="fdsp-stop" aria-hidden>
            {outcome.tone === "blocked" ? <X /> : outcome.door === "Email link" ? <Mail /> : <KeyRound />}
          </span>
          <span>{outcome.door}</span>
        </li>
        <li data-last>
          <span className="fdsp-stop" aria-hidden>
            {outcome.tone === "blocked" ? <X /> : <ShieldCheck />}
          </span>
          <span>{outcome.end}</span>
        </li>
      </ol>
      <p role="status">{outcome.text}</p>
    </div>
  );

  if (variant === "check") {
    return (
      <section {...root} aria-label="Check how someone signs in">
        {check}
      </section>
    );
  }

  return (
    <section {...root} aria-label={title}>
      <header className="fdsp-head">
        {mark}
        <div>
          <h3>{title}</h3>
          <p>
            {provider.name}, {provider.protocol}
          </p>
        </div>
        {ending ? (
          <span className="fdsp-flag" data-tone="warn">
            <TriangleAlert aria-hidden />
            Certificate ends {dateText(provider.certificateEnds!)}
          </span>
        ) : (
          <span className="fdsp-flag" data-tone="ok">
            Connected
          </span>
        )}
      </header>

      <div className="fdsp-rule">
        <span id={`${uid}-rule`}>Everyone on your domains</span>
        <div role="radiogroup" aria-labelledby={`${uid}-rule`}>
          {(["optional", "required"] as const).map((r) => (
            <label key={r}>
              <input type="radio" name={`${uid}-rule`} checked={rule === r} onChange={() => setRule(r)} />
              <span>{r === "required" ? "Must use it" : "Can use it"}</span>
            </label>
          ))}
        </div>
      </div>

      <ul className="fdsp-domains">
        {live.map((d) => {
          const state = checked[d.id];
          const open = openId === d.id && !d.verified;
          return (
            <li key={d.id} data-open={open || undefined}>
              <div>
                <Globe aria-hidden />
                <span className="fdsp-domain">{d.name}</span>
                {d.verified ? (
                  <span className="fdsp-state" data-tone="ok">
                    <Check aria-hidden />
                    Verified
                  </span>
                ) : (
                  <button type="button" className="fdsp-btn" aria-expanded={open} aria-controls={`${uid}-${d.id}`} onClick={() => setOpenId(open ? null : d.id)}>
                    Verify
                  </button>
                )}
              </div>
              {open && d.record && (
                <div className="fdsp-record" id={`${uid}-${d.id}`}>
                  <p>Add this {d.record.type} record where {d.name} is managed.</p>
                  <div className="fdsp-code">
                    <code>
                      <span>{d.record.host}</span>
                      {d.record.value}
                    </code>
                    <button type="button" aria-label="Copy record" onClick={() => copy(d.record!.value)}>
                      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                    </button>
                  </div>
                  <div className="fdsp-record-foot">
                    <button type="button" className="fdsp-btn" data-primary disabled={state === "checking"} onClick={() => verify(d)}>
                      {state === "checking" ? "Looking it up" : "Check record"}
                      {state !== "checking" && <ArrowRight aria-hidden />}
                    </button>
                    <span role="status">
                      {state === "missing" && (
                        <span className="fdsp-state" data-tone="warn">
                          <Clock aria-hidden />
                          Not found yet. It can take an hour to show up.
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {check}
    </section>
  );
}
