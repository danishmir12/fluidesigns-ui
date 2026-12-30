/** "full": a heading, search and the models. "compact": the models only. */
export type ModelCatalogVariant = "full" | "compact";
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

export interface ModelCatalogTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  logoSize: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
}

export interface ModelCatalogProps {
  models: CatalogModel[];
  /** The picked models, by id. Leave out to let the component keep them. */
  picked?: string[];
  defaultPicked?: string[];
  onPickedChange?: (ids: string[]) => void;
  /** How many can be picked. */
  max?: number;
  /** Adds the main button, for the picked models. */
  onCompare?: (models: CatalogModel[]) => void;
  /** The model your product uses now. */
  usedId?: string | null;
  /** Adds Try again when the models didn't load. */
  onReload?: () => void;
  variant?: ModelCatalogVariant;
  size?: ModelCatalogSize;
  status?: ModelCatalogStatus;
  tokens?: Partial<ModelCatalogTokens>;
  className?: string;
}
