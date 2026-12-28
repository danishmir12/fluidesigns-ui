/** "ribbon": share of requests flowing into share of cost. "bars": a ranked list. "receipt": an itemised bill. */
export type CostBreakdownVariant = "ribbon" | "bars" | "receipt";
export type CostBreakdownSize = "sm" | "md" | "lg";
export type CostBreakdownStatus = "ready" | "loading";

export interface CostPart {
  label: string;
  cost: number;
}

export interface CostItem {
  id: string;
  name: string;
  /** A few words under the name, e.g. what the model is used for. */
  hint?: string;
  cost: number;
  requests: number;
  /** Cost over the same days last period. */
  previous?: number;
  /** What the cost is made of, shown when the item is opened. */
  parts?: CostPart[];
  /** Overrides the series colour. */
  color?: string;
}

/** One way to split the same total, e.g. by model, team or feature. */
export interface CostGroup {
  id: string;
  label: string;
  items: CostItem[];
}

export interface CostBreakdownTokens {
  radius: number;
  padding: number;
  fontSize: number;
  ribbonHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  series1: string;
  series2: string;
  series3: string;
  series4: string;
  series5: string;
}

export interface CostBreakdownProps {
  groups: CostGroup[];
  /** The split shown first. */
  defaultGroupId?: string;
  /** The item open at the start. */
  defaultOpenId?: string;
  onGroupChange?: (id: string) => void;
  /** Called with the opened item, or null when it is closed. */
  onSelect?: (item: CostItem | null, group: CostGroup) => void;
  title?: string;
  /** e.g. "1 to 22 December". */
  period?: string;
  /** What `previous` refers to, e.g. "November". */
  previousLabel?: string;
  /** ISO currency code. */
  currency?: string;
  /** One sentence naming the item whose cost is most out of step with its requests. */
  showTakeaway?: boolean;
  variant?: CostBreakdownVariant;
  size?: CostBreakdownSize;
  status?: CostBreakdownStatus;
  tokens?: Partial<CostBreakdownTokens>;
  className?: string;
}
