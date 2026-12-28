/** "panel": provider, domains, rule and the email check. "check": only the email check. "strip": one line for a header. */
export type SignOnPolicyVariant = "panel" | "check" | "strip";
export type SignOnPolicySize = "sm" | "md" | "lg";
export type SignOnPolicyStatus = "ready" | "disconnected" | "loading";

export type SignOnRule = "optional" | "required";

export interface SignOnProvider {
  name: string;
  protocol: "SAML 2.0" | "OpenID Connect";
  /** ISO date the signing certificate ends. A warning shows from 30 days before. */
  certificateEnds?: string;
}

export interface SignOnDomain {
  id: string;
  /** e.g. "calderhealth.org" */
  name: string;
  verified: boolean;
  /** The DNS record that proves ownership; shown while the domain is not verified. */
  record?: { type: string; host: string; value: string };
}

/** A person the email check knows. */
export interface SignOnPerson {
  email: string;
  name: string;
  avatarUrl?: string;
  /** Group in the identity provider. */
  group: string;
  /** Role that group gets here. */
  role: string;
  /** Can still sign in with a hardware key if the provider is down. */
  emergency?: boolean;
}

export interface SignOnPolicyTokens {
  radius: number;
  padding: number;
  fontSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  okColor: string;
  warnColor: string;
  blockedColor: string;
}

export interface SignOnPolicyProps {
  provider: SignOnProvider;
  domains: SignOnDomain[];
  people: SignOnPerson[];
  /** Role for someone on a verified domain who is in no known group. */
  defaultRole?: string;
  title?: string;
  /** Today, as an ISO date. Used for the certificate warning. */
  asOf?: string;
  rule?: SignOnRule;
  defaultRule?: SignOnRule;
  onRuleChange?: (rule: SignOnRule) => void;
  /** Look the DNS record up. Resolve true when it is found. */
  onVerifyDomain?: (domain: SignOnDomain) => boolean | Promise<boolean>;
  /** Called by the button in the disconnected state. */
  onConnect?: () => void;
  /** Email the check starts with. */
  defaultEmail?: string;
  variant?: SignOnPolicyVariant;
  size?: SignOnPolicySize;
  status?: SignOnPolicyStatus;
  tokens?: Partial<SignOnPolicyTokens>;
  className?: string;
}
