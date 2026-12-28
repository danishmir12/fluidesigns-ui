/** "map": dotted map beside the list. "ledger": the list only, as columns. "mini": the map with one line under it. */
export type ResidencyMapVariant = "map" | "ledger" | "mini";
export type ResidencyMapSize = "sm" | "md" | "lg";
export type ResidencyMapStatus = "ready" | "loading";

/** Areas the map can tint. "eu" is the European Economic Area; "world" tints nothing. */
export type ResidencyZone = "eu" | "us" | "in" | "world";

export interface ResidencySite {
  id: string;
  /** e.g. "Frankfurt" */
  name: string;
  /** Who runs it, e.g. "Your cloud, eu-central-1". */
  operator: string;
  lon: number;
  lat: number;
  /** false: nothing may be stored or sent here. */
  open: boolean;
  /** Attempts to send data here that were stopped. */
  blocked?: number;
  /** Which side of the pin the name sits on. Default "right". */
  labelSide?: "left" | "right" | "top" | "bottom";
}

export interface ResidencyData {
  id: string;
  /** e.g. "Prompts and answers" */
  label: string;
  /** Site id where it lives. */
  home: string;
  /** Site id of the backup. */
  copy?: string;
  /** e.g. "30 days" or "Until deleted" */
  kept: string;
}

export interface ResidencyMapTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** Map dot size, as a share of the grid step (0 to 1). */
  dotSize: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  landColor: string;
  blockedColor: string;
}

export interface ResidencyMapProps {
  zone: ResidencyZone;
  /** How the boundary is named, e.g. "the EU". */
  zoneLabel: string;
  sites: ResidencySite[];
  data: ResidencyData[];
  title?: string;
  /** [west, south, east, north] in degrees. Defaults to the zone. */
  bounds?: [number, number, number, number];
  /** Data picked at first. */
  defaultDataId?: string;
  onSelect?: (selection: { dataId: string | null; siteId: string | null }) => void;
  variant?: ResidencyMapVariant;
  size?: ResidencyMapSize;
  status?: ResidencyMapStatus;
  tokens?: Partial<ResidencyMapTokens>;
  className?: string;
}
