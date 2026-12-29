/** "full": a heading, search and a small picture of each dataset. "compact": the rows alone, for a page that has its own search. */
export type DatasetTableVariant = "full" | "compact";
export type DatasetTableSize = "sm" | "md" | "lg";
export type DatasetTableStatus = "ready" | "loading" | "error";
export type DatasetSortKey = "name" | "count" | "labelled" | "left" | "updatedAt";

export interface DatasetSort {
  key: DatasetSortKey;
  direction: "asc" | "desc";
}

/** The small picture in the row: a bit of the data itself. */
export type DatasetPreview =
  | { type: "picture"; src: string }
  /** Peaks run from 0 to 1. */
  | { type: "sound"; peaks: number[] }
  | { type: "text"; text: string }
  | { type: "rows"; rows: string[][] };

export interface DatasetPerson {
  id: string;
  name: string;
  avatarUrl?: string;
}

/** One thing left to do before the dataset can be used. */
export interface DatasetTask {
  id: string;
  /** How many items it is about. At 0 the task is done and goes away. */
  count: number;
  /** Follows the count: "1,875 clips" + "without a label". */
  about: string;
  /** On the button, e.g. "Label". */
  action: string;
  /** Who is doing it: the id of one of the `people`. */
  assigneeId?: string;
}

export interface DatasetLabel {
  name: string;
  count: number;
  /** Behind its name. Leave out and it gets one of the soft colours the label timelines use. */
  color?: string;
}

export interface Dataset {
  id: string;
  name: string;
  /** What it holds, e.g. "Video". Found by the search. */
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
  updatedBy?: { id?: string; name: string; avatarUrl?: string };
  description?: string;
  preview?: DatasetPreview;
  /** What is left to do. Leave out and it is the items without a label. */
  tasks?: DatasetTask[];
  /** The labels used so far, and how many items have each. */
  labels?: DatasetLabel[];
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
  /** Height of the label blocks in the open row. */
  barHeight: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  /** How far the labelling is. */
  labelledColor: string;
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
  /** Who a task can be given to. */
  people?: DatasetPerson[];
  /** Lets you give a task to one of the `people`, or to nobody (null). */
  onAssign?: (task: DatasetTask, personId: string | null, dataset: Dataset) => void;
  /** Adds a button to each task, to go and do it. */
  onStart?: (task: DatasetTask, dataset: Dataset) => void;
  /** Adds Download labels to a dataset that has some. */
  onDownload?: (dataset: Dataset) => void;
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
