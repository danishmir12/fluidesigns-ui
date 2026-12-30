/** "columns": the answers side by side. "rows": one under another. */
export type ModelPlaygroundVariant = "columns" | "rows";
export type ModelPlaygroundSize = "sm" | "md" | "lg";
export type ModelPlaygroundStatus = "ready" | "loading" | "error";

export interface PlaygroundModel {
  id: string;
  name: string;
  /** Who makes it. */
  maker: string;
  logoUrl?: string;
}

export interface ModelAnswer {
  status: "writing" | "done" | "error";
  /** What it wrote so far, or what went wrong. */
  text: string;
  seconds?: number;
  /** Dollars for this one answer. */
  cost?: number;
}

export interface ModelQuestion {
  /** In the Examples menu. */
  name: string;
  text: string;
}

export interface ModelSetting {
  id: string;
  label: string;
  options: string[];
  /** Starts on this one. Leave out for the first. */
  defaultValue?: string;
}

export interface ModelRun {
  question: string;
  models: PlaygroundModel[];
  settings: Record<string, string>;
}

export interface ModelPlaygroundTokens {
  radius: number;
  padding: number;
  fontSize: number;
  panelRadius: number;
  logoSize: number;
  /** The least room for an answer. */
  answerHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, and behind the picked models. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  problemColor: string;
}

export interface ModelPlaygroundProps {
  models: PlaygroundModel[];
  /** The models to ask, by id. Leave out to let the component keep them. */
  picked?: string[];
  defaultPicked?: string[];
  onPickedChange?: (ids: string[]) => void;
  /** How many can be asked at once. */
  max?: number;
  defaultQuestion?: string;
  /** Adds an Examples menu to the question. */
  examples?: ModelQuestion[];
  /** Menus beside the question, such as how long an answer may be. */
  settings?: ModelSetting[];
  /** Answers by model id. Change them while they are being written. */
  answers?: Record<string, ModelAnswer>;
  /** Asks the picked models. */
  onRun?: (run: ModelRun) => void;
  /** Turns the main button into Stop while answers are being written. */
  onStop?: () => void;
  /** The model your product uses now. */
  usedId?: string | null;
  /** Adds Use this model under each answer. */
  onUse?: (model: PlaygroundModel) => void;
  /** Adds Try again when the models didn't load. */
  onReload?: () => void;
  variant?: ModelPlaygroundVariant;
  size?: ModelPlaygroundSize;
  status?: ModelPlaygroundStatus;
  tokens?: Partial<ModelPlaygroundTokens>;
  className?: string;
}
