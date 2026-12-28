/** "ribbon": a band that narrows as items are removed. "rail": a plain line of steps. "strip": steps side by side, detail below. */
export type TransformationTrailVariant = "ribbon" | "rail" | "strip";
export type TransformationTrailSize = "sm" | "md" | "lg";
export type TransformationTrailStatus = "ready" | "loading";

/** Picks the step's icon. */
export type TrailStepKind = "capture" | "ingest" | "consent" | "deidentify" | "annotate" | "check" | "package";

export interface TrailActor {
  name: string;
  avatarUrl?: string;
  /** A job or model rather than a person. */
  system?: boolean;
}

/** A frame shown before and after the step, with a handle to compare them. */
export interface TrailCompare {
  imageUrl: string;
  alt: string;
  /** Areas the step hid, as fractions of the frame (0 to 1). */
  masks: { x: number; y: number; w: number; h: number; label: string }[];
}

export interface TrailStep {
  id: string;
  kind: TrailStepKind;
  title: string;
  /** What happened, in a sentence. */
  summary: string;
  actor: TrailActor;
  /** Tool and version, e.g. "facemask 2.4". */
  tool?: string;
  /** ISO date and time (shown in UTC). */
  at: string;
  /** Items coming in and going out. */
  in: number;
  out: number;
  /** Why items were left out. */
  removed?: { reason: string; count: number }[];
  /** Other figures for this step. */
  facts?: { label: string; value: string }[];
  compare?: TrailCompare;
  /** Consent version this step was checked against. */
  consent?: string;
  /** Fingerprint of this step, and of the one before it as this step recorded it. */
  hash: string;
  previousHash?: string;
}

export interface TransformationTrailTokens {
  radius: number;
  padding: number;
  fontSize: number;
  bandWidth: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  bandColor: string;
  removedColor: string;
  brokenColor: string;
}

export interface TransformationTrailProps {
  /** In the order they happened. */
  steps: TrailStep[];
  title?: string;
  /** What is being counted. */
  unit?: string;
  /** Controlled open step. Null closes them all; undefined lets the component keep its own. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Checks one link of the chain. By default a step passes when its previousHash equals the hash of the step before. */
  verifyStep?: (step: TrailStep, previous: TrailStep | undefined) => boolean | Promise<boolean>;
  onVerified?: (result: { ok: boolean; brokenId?: string }) => void;
  /** Called with a step's consent version when its chip is clicked. */
  onOpenConsent?: (consent: string) => void;
  variant?: TransformationTrailVariant;
  size?: TransformationTrailSize;
  status?: TransformationTrailStatus;
  tokens?: Partial<TransformationTrailTokens>;
  className?: string;
}
