/** "full": the models, and a place to ask the picked ones something. "catalog": the models only. "playground": the picked ones only. */
export type ModelCatalogVariant = "full" | "catalog" | "playground";
export type ModelCatalogSize = "sm" | "md" | "lg";
export type ModelCatalogStatus = "ready" | "loading" | "error";
export type ModelSortKey = "name" | "good" | "context" | "input" | "output" | "speed";

export interface CatalogModel {
  id: string;
  name: string;
  /** Who makes it. */
  maker: string;
  logoUrl?: string;
  /** What to use it for, in a few words. */
  goodAt: string;
  /** How many tokens it can read at once. */
  context: number;
  /** Dollars per million tokens it reads. */
  input: number;
  /** Dollars per million tokens it writes. */
  output: number;
  /** Tokens it writes in a second. */
  speed: number;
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
  models: CatalogModel[];
  settings: Record<string, string>;
}

export interface ModelCatalogTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  panelRadius: number;
  logoSize: number;
  /** The least room for an answer. */
  answerHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  problemColor: string;
}

export interface ModelCatalogProps {
  models: CatalogModel[];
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
  onUse?: (model: CatalogModel) => void;
  /** Adds Try again when the models didn't load. */
  onReload?: () => void;
  variant?: ModelCatalogVariant;
  size?: ModelCatalogSize;
  status?: ModelCatalogStatus;
  tokens?: Partial<ModelCatalogTokens>;
  className?: string;
}
