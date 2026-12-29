/** "full": search, filters and a look inside each dataset. "compact": the rows alone, for a page that has its own search. */
export type DatasetTableVariant = "full" | "compact";
export type DatasetTableSize = "sm" | "md" | "lg";
export type DatasetTableStatus = "ready" | "loading" | "error";
export type DatasetSortKey = "name" | "count" | "labelled" | "updatedAt";

export interface DatasetSort {
  key: DatasetSortKey;
  direction: "asc" | "desc";
}

/** A few real items from the dataset. The first one is also the small picture in the row. */
export type DatasetSample =
  | { type: "pictures"; items: { src: string; alt: string; label?: string }[] }
  /** Peaks run from 0 to 1. */
  | { type: "sound"; items: { name: string; seconds: number; peaks: number[]; label?: string }[] }
  | { type: "rows"; columns: string[]; rows: string[][] };

export interface Dataset {
  id: string;
  name: string;
  /** What it holds, e.g. "Video". The filters are made from these. */
  kind: string;
  /** How many items, and what one and many of them are called. */
  count: number;
  unit?: [one: string, many: string];
  /** How many of them have a label. */
  labelled: number;
  /** 0 to 1 while it is still being copied in. */
  importing?: number;
  /** What went wrong, if it couldn't be copied in. */
  problem?: string;
  /** ISO date and time. Shown as a date in UTC. */
  updatedAt: string;
  updatedBy?: { name: string; avatarUrl?: string };
  description?: string;
  sample?: DatasetSample;
}

export interface DatasetAction {
  id: string;
  label: string;
  /** Written in red, after a line. */
  danger?: boolean;
}

export interface DatasetTableTokens {
  radius: number;
  padding: number;
  fontSize: number;
  rowHeight: number;
  rowRadius: number;
  /** Width of the small picture in each row. */
  thumbWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** How far the labelling is. */
  labelledColor: string;
  /** Behind the waveform of a call. */
  soundColor: string;
  problemColor: string;
}

export interface DatasetTableProps {
  datasets: Dataset[];
  /** The open row. Leave out to let the table keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Newest first unless you say otherwise. */
  defaultSort?: DatasetSort;
  /** Adds an Open dataset button to the open row. */
  onOpenDataset?: (dataset: Dataset) => void;
  /** Adds a New dataset button. */
  onCreate?: () => void;
  /** Adds Try again to a dataset with a problem. */
  onRetry?: (dataset: Dataset) => void;
  /** Adds Try again when the list itself didn't load. */
  onReload?: () => void;
  /** The menu at the end of each row. */
  actions?: DatasetAction[];
  onAction?: (actionId: string, dataset: Dataset) => void;
  variant?: DatasetTableVariant;
  size?: DatasetTableSize;
  status?: DatasetTableStatus;
  tokens?: Partial<DatasetTableTokens>;
  className?: string;
}
