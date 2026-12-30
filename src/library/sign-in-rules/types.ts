/** "full": every rule, and who doesn't follow it yet. "compact": the rules and their settings only. */
export type SignInRulesVariant = "full" | "compact";
export type SignInRulesSize = "sm" | "md" | "lg";
export type SignInRulesStatus = "ready" | "loading" | "error";

/** A switch is true or false, a menu is one of its options. */
export type RuleValue = boolean | string;

/** Someone, or a key, that doesn't follow a rule yet. */
export interface SignInException {
  id: string;
  name: string;
  kind?: "person" | "key";
  avatarUrl?: string;
  /** In a few words, e.g. "Password only". */
  why: string;
  /** Written on the button that fixes it, e.g. "Send reminder". */
  fix?: string;
  /** Takes the button's place once that is done, e.g. "Reminded". */
  done?: string;
}

export interface SignInRule {
  id: string;
  name: string;
  about?: string;
  value: RuleValue;
  /** Gives the rule a menu in place of a switch. */
  options?: string[];
  /** The option that means the rule is off, e.g. "Never". */
  off?: string;
  /** How many the rule is for. */
  count?: number;
  /** What is counted. Leave out for "people". */
  unit?: string;
  missing?: SignInException[];
  /** What a new setting does, shown before it is saved. By option, or "on" and "off" for a switch. */
  effects?: Record<string, string>;
  /** It can't be changed, for example because the plan sets it. */
  locked?: boolean;
}

export interface SignInRulesTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, switches that are on, and what is open. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  problemColor: string;
  /** What a change does, before it is saved. */
  attentionColor: string;
}

export interface SignInRulesProps {
  rules: SignInRule[];
  /** Changes that aren't saved yet to start with, by rule id. */
  defaultDraft?: Record<string, RuleValue>;
  /** The open row. Leave out to let the component keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Gets the changed rules only. Without it the rules can be read, not changed. */
  onSave?: (changes: Record<string, RuleValue>) => void;
  /** Adds the button that fixes it beside everyone who doesn't follow a rule. */
  onFix?: (rule: SignInRule, who: SignInException) => void;
  /** Adds Try again when the rules didn't load. */
  onReload?: () => void;
  variant?: SignInRulesVariant;
  size?: SignInRulesSize;
  status?: SignInRulesStatus;
  tokens?: Partial<SignInRulesTokens>;
  className?: string;
}
