"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { DOMAINS, PEOPLE, PROVIDER, PROVIDER_ENDING, TODAY } from "@/lib/security-samples";
import { SIGN_ON_POLICY_BASE_TOKENS, SIGN_ON_POLICY_SIZES, SIGN_ON_POLICY_VARIANTS, SignOnPolicy, signOnPolicyTokensToStyle, resolveSignOnPolicyTokens } from "./sign-on-policy";
import type { SignOnPolicyStatus, SignOnPolicyVariant } from "./types";

const toProp = (status: string) => (status === "ending" ? "ready" : status) as SignOnPolicyStatus;

export const signOnPolicyDefinition = kitDefinition({
  slug: "sign-on-policy",
  name: "Sign-on policy",
  description:
    "Which identity provider lets people in, for which domains, and whether everyone must use it. Type any email to see how that person signs in and the role they land in; change the rule and the answer changes with it.",
  file: "sign-on-policy",
  component: "SignOnPolicy",
  selector: ".fdsp",
  resolve: resolveSignOnPolicyTokens,
  toStyle: signOnPolicyTokensToStyle,
  baseTokens: SIGN_ON_POLICY_BASE_TOKENS,
  sizes: SIGN_ON_POLICY_SIZES,
  variants: SIGN_ON_POLICY_VARIANTS,
  defaultVariant: "panel",
  readyLabel: "Connected",
  states: [
    { value: "ending", label: "Certificate ending", description: "17 days before the provider's certificate ends" },
    { value: "disconnected", label: "Not connected", description: "No identity provider yet" },
    { value: "loading", label: "Loading", description: "Skeleton while settings are fetched" },
  ],
  stateToProp: toProp,
  options: { tryEmail: PEOPLE[0].email },
  contentControls: [
    {
      type: "select",
      key: "tryEmail",
      label: "Email in the check",
      options: [...PEOPLE.map((p) => ({ label: p.name, value: p.email })), { label: "Someone outside", value: "sam@gmail.com" }],
      when: (c) => c.variant !== "strip",
    },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },

        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#181d2e"] },
        { type: "color", key: "okColor", label: "Allowed", swatches: ["#1c7a56", "#0f766e", "#3450d8"] },
        { type: "color", key: "warnColor", label: "Warning", swatches: ["#96590c", "#a16207", "#7048e8"] },
        { type: "color", key: "blockedColor", label: "Turned away", swatches: ["#b83a34", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Tinted areas", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "strip" ? 620 : 430 }}>
        <SignOnPolicy
          key={c.tryEmail}
          provider={status === "ending" ? PROVIDER_ENDING : PROVIDER}
          domains={DOMAINS}
          people={PEOPLE}
          asOf={TODAY}
          defaultEmail={c.tryEmail}
          onVerifyDomain={async () => {
            await new Promise((r) => setTimeout(r, 700));
            return true;
          }}
          onConnect={() => {}}
          variant={c.variant as SignOnPolicyVariant}
          size={c.size}
          status={toProp(status)}
          tokens={tokens}
        />
      </div>
      {info(<p>Try an address on another domain, or switch between can and must. Verify the second domain and Jonas gets a different door.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["SignOnDomain", "SignOnPerson", "SignOnProvider"],
    data: `const provider: SignOnProvider = ${ts(status === "ending" ? PROVIDER_ENDING : PROVIDER)};
const domains: SignOnDomain[] = ${ts(DOMAINS)};
const people: SignOnPerson[] = ${ts(PEOPLE)};`,
    props: {
      provider: raw("provider"),
      domains: raw("domains"),
      people: raw("people"),
      asOf: TODAY,
      defaultEmail: c.tryEmail,
      onVerifyDomain: raw('async (domain) => (await fetch(`/api/domains/${domain.id}/verify`, { method: "POST" })).ok'),
    },
  }),
  reactNote: "Client component. Your data goes in as props; the callbacks can be async.",
  props: [
    { name: "provider", type: "SignOnProvider", description: "Name, protocol and the date its certificate ends." },
    { name: "domains", type: "SignOnDomain[]", description: "Your email domains, verified or not, with the DNS record that proves them." },
    { name: "people", type: "SignOnPerson[]", description: "People the check knows: group, role, emergency access." },
    { name: "defaultRole", type: "string", default: '"Viewer"', description: "Role for someone on a verified domain in no known group." },
    { name: "rule / defaultRule", type: '"optional" | "required"', default: '"required"', description: "Controlled or initial rule." },
    { name: "onRuleChange", type: "(rule) => void", description: "Called when the rule is switched." },
    { name: "onVerifyDomain", type: "(domain) => boolean | Promise<boolean>", description: "Look the DNS record up; true when found." },
    { name: "asOf", type: "string", description: "Today. Turns on the certificate warning, from 30 days before." },
    { name: "status", type: '"ready" | "disconnected" | "loading"', default: '"ready"', description: "Connected, no provider yet, or loading." },
    { name: "variant", type: '"panel" | "check" | "strip"', default: '"panel"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<SignOnPolicyTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Keep one or two emergency accounts, and mark them, so an outage can't lock everyone out.", "Show the check beside the rule. It answers the question behind most sign-in tickets."],
    avoid: ["Turning the rule on before the admin's own domain is verified.", "Protocol jargon in the main text. Keep it to the provider line."],
    accessibility: ["The result of the check is announced as you type.", "Turned away, warning and allowed differ in words and icon, not only colour.", "The rule is a radio group."],
  },
  features: [{ title: "See the rule work", items: ["Type an email, see the door and the role", "DNS record to copy, and a live lookup", "A warning before the certificate ends"] }],
  demo: {
    steps: [
      { action: "wait", label: "A clinical lead signs in", hold: 1300 },
      { action: "click", target: byText(".fdsp-rule label", "Can use it"), label: "Make it optional: a password works too", hold: 1700 },
      { action: "click", target: byText(".fdsp-rule label", "Must use it"), label: "Make it required again", hold: 1200 },
      { action: "click", target: nth(".fdsp-try button", 3), label: "A partner on an unverified domain", hold: 1700 },
      { action: "click", target: byText(".fdsp-btn", "Verify"), label: "Open the DNS record", hold: 1400 },
      { action: "click", target: byText(".fdsp-btn", "Check record"), label: "Found, and the partner uses the front door", hold: 2200 },
    ],
  },
});
