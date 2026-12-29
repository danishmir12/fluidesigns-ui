/** "full": the steps, with the picked one beside them. "compact": the steps alone, only to read unless onStepChange is given. */
export type TransformationTrailVariant = "full" | "compact";
export type TransformationTrailSize = "sm" | "md" | "lg";
export type TransformationTrailStatus = "ready" | "loading";

/** Part of a picture, as 0–1 of its width and height. */
export interface TrailArea {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

/** What one item looked like after a step. Use the same item in every step, so people can follow it. */
export interface TrailPicture {
  src: string;
  alt: string;
  /** Areas to blur. Drawn in the browser, so the file itself still shows them: use an already blurred file where that matters. */
  hidden?: TrailArea[];
  /** Areas drawn round, with their label. */
  marks?: TrailArea[];
  /** Adds a handle to compare it with the picture before the blur. */
  compare?: boolean;
}

export interface TrailStep {
  id: string;
  title: string;
  /** What happened, in a sentence or two. */
  summary: string;
  /** Who or what did it. */
  by: { name: string; avatarUrl?: string };
  /** Tool and version, e.g. "facemask 2.4". Shown when pointing at who did it. */
  tool?: string;
  /** ISO date and time. Shown as a date in UTC. */
  at: string;
  /** Items coming in and going out. */
  in: number;
  out: number;
  /** Why items were taken out. */
  removed?: { reason: string; count: number }[];
  /** Other figures for this step. */
  facts?: { label: string; value: string }[];
  picture?: TrailPicture;
  /** Fingerprint of this step, and of the one before it as this step recorded it. */
  hash: string;
  previousHash?: string;
}

export interface TransformationTrailTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Width of the list of steps, when there is a picture beside it. */
  listWidth: number;
  /** Height of one step. */
  rowHeight: number;
  rowRadius: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** What was taken out. */
  removedColor: string;
  /** A step that was edited later. */
  editedColor: string;
}

export interface TransformationTrailProps {
  /** In the order they happened. */
  steps: TrailStep[];
  /** What is being counted. Default "items". */
  unit?: string;
  /** The picked step. Leave out to let the trail keep it; it starts on the last one. */
  stepId?: string;
  defaultStepId?: string;
  onStepChange?: (id: string) => void;
  /** Checks one link of the chain. By default a step passes when its previousHash equals the hash of the step before. */
  verifyStep?: (step: TrailStep, previous: TrailStep | undefined) => boolean | Promise<boolean>;
  /** Called when the check ends. `editedId` is the step that no longer matches what came after it. */
  onVerified?: (result: { ok: boolean; editedId?: string }) => void;
  /** Adds a Download record button. */
  onDownload?: () => void;
  /** Adds a link to the items as they were after the picked step. */
  onOpenStep?: (step: TrailStep) => void;
  variant?: TransformationTrailVariant;
  size?: TransformationTrailSize;
  status?: TransformationTrailStatus;
  tokens?: Partial<TransformationTrailTokens>;
  className?: string;
}
