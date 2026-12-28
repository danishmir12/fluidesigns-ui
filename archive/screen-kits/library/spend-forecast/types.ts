/** "chart": the full chart with a readout. "tile": a number and a small line, for a row of figures. "inline": one line, for a list or a table cell. */
export type SpendForecastVariant = "chart" | "tile" | "inline";
export type SpendForecastSize = "sm" | "md" | "lg";
export type SpendForecastStatus = "ready" | "loading";
export type SpendForecastView = "total" | "daily";

export interface SpendDay {
  /** ISO date. */
  date: string;
  amount: number;
  /** Why the day stands out. Marks the day; shown when it is picked. */
  note?: string;
}

export interface ForecastDay {
  date: string;
  /** Expected spend on the day. */
  amount: number;
  /** Expected running total, with the range it should fall in. */
  total: number;
  low: number;
  high: number;
}

export interface SpendForecastTokens {
  radius: number;
  padding: number;
  fontSize: number;
  chartHeight: number;
  background: string;
  surface: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  overColor: string;
}

export interface SpendForecastProps {
  /** One entry per day, in order, from the first day of the period to today. */
  days: SpendDay[];
  /** Last day of the period, as an ISO date. */
  end: string;
  /** Your own forecast. Left out, one is worked out from the last two weeks. */
  forecast?: ForecastDay[];
  /** Spend per day last period, drawn as a thin line. */
  previous?: number[];
  previousLabel?: string;
  limit?: number | null;
  title?: string;
  defaultView?: SpendForecastView;
  /** Called when a day is picked, or null when it is let go. */
  onPickDay?: (date: string | null) => void;
  /** ISO currency code. */
  currency?: string;
  variant?: SpendForecastVariant;
  size?: SpendForecastSize;
  status?: SpendForecastStatus;
  tokens?: Partial<SpendForecastTokens>;
  className?: string;
}
