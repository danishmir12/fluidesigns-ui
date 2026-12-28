/** "plan": a floor plan of your walls and what sits in each room. "list": rows with a location filter. "panel": grouped by place, for a side panel. */
export type ModelPlacementVariant = "plan" | "list" | "panel";
export type ModelPlacementSize = "sm" | "md" | "lg";
export type ModelPlacementStatus = "ready" | "loading";

export type SiteKind = "on-premises" | "your-cloud" | "region";
export type ModelHealth = "healthy" | "slow" | "down";

export interface PlacementSite {
  id: string;
  name: string;
  /** City, account or region code. */
  place: string;
  /** "region" is run by a provider, so it is drawn outside your walls. */
  kind: SiteKind;
  /** How an outside site is reached, e.g. "Private link". */
  link?: string;
}

export interface PlacedModel {
  id: string;
  name: string;
  siteId: string;
  health: ModelHealth;
  version: string;
  /** What it runs on, e.g. "4 × H100". */
  hardware: string;
  copies: { ready: number; total: number };
  /** Slowest 5% of answers, in milliseconds. */
  p95Ms: number;
  /** Recent p95 readings, oldest first, for the small chart. */
  trend?: number[];
  /** One sentence on what is going on. */
  note?: string;
}

export interface ModelPlacementTokens {
  radius: number;
  padding: number;
  fontSize: number;
  wallWidth: number;
  background: string;
  surface: string;
  borderColor: string;
  wallColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  healthyColor: string;
  slowColor: string;
  downColor: string;
}

export interface ModelPlacementProps {
  sites: PlacementSite[];
  models: PlacedModel[];
  title?: string;
  /** Label on the wall around the sites you control. */
  wallLabel?: string;
  /** Control which model is picked. */
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** The line of facts under the plan for the picked model. */
  showDetail?: boolean;
  variant?: ModelPlacementVariant;
  size?: ModelPlacementSize;
  status?: ModelPlacementStatus;
  tokens?: Partial<ModelPlacementTokens>;
  className?: string;
}
