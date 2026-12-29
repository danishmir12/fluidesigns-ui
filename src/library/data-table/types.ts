/** "full": every dataset, and the one you open shows its rows in place. "rows": the rows of one dataset, for a page that is already about it. */
export type DataTableVariant = "full" | "rows";
export type DataTableSize = "sm" | "md" | "lg";
export type DataTableStatus = "ready" | "loading" | "error";
export type DataTableSortKey = "name" | "format" | "count" | "bytes" | "addedAt";

/** What a cell can hold. Null is written as "Empty", never left blank. */
export type DataValue = string | number | boolean | null | { [key: string]: string | number | boolean | null };
export type DataRow = Record<string, DataValue>;

export interface DataColumn {
  key: string;
  name: string;
  /** Dates are ISO, shown in UTC. An object is written out as "Size 42, Colour Red". */
  type: "text" | "number" | "date" | "boolean" | "object";
  /** What the whole column holds, in a few words, e.g. "$4 to $310". Shown when you point at its heading. */
  summary?: string;
  /** Before a number, e.g. "$". */
  prefix?: string;
  decimals?: number;
  /** In pixels. Each type has its own default. */
  width?: number;
}

export interface DataSet {
  id: string;
  name: string;
  /** Where it came from, in a word, e.g. "CSV". */
  format: string;
  columns: DataColumn[];
  /** All of its rows, or the first of them: see onLoadMore. */
  rows: DataRow[];
  /** How many rows it has altogether. */
  count: number;
  bytes: number;
  /** ISO date and time. Shown as a date in UTC. */
  addedAt: string;
  addedBy?: { name: string; avatarUrl?: string };
  /** What went wrong, if it couldn't be read. It can't be opened then. */
  problem?: string;
}

export interface DataTableTokens {
  radius: number;
  padding: number;
  fontSize: number;
  /** One dataset in the list. */
  rowHeight: number;
  /** One row of data. */
  cellHeight: number;
  rowRadius: number;
  /** The data scrolls once it is taller than this. */
  gridHeight: number;
  /** Width of the picked row's details. */
  detailWidth: number;
  background: string;
  borderColor: string;
  textColor: string;
  mutedColor: string;
  /** The main button, links, and what is picked. */
  primaryColor: string;
  /** On the main button. */
  primaryTextColor: string;
  pickedColor: string;
  /** Behind words that match the search. */
  matchColor: string;
  problemColor: string;
}

export interface DataTableProps {
  datasets: DataSet[];
  /** The dataset that is open in the list. One at a time. Leave out to let the table keep it. */
  openId?: string | null;
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Adds Show more rows while there are more than you passed. Add them to `rows`. */
  onLoadMore?: (dataset: DataSet) => void;
  /** Adds a Download link above the rows. */
  onDownload?: (dataset: DataSet) => void;
  /** Adds an Add dataset button. */
  onAdd?: () => void;
  /** Adds Try again to a dataset that couldn't be read. */
  onRetry?: (dataset: DataSet) => void;
  /** Adds Try again when the datasets themselves didn't load. */
  onReload?: () => void;
  variant?: DataTableVariant;
  size?: DataTableSize;
  status?: DataTableStatus;
  tokens?: Partial<DataTableTokens>;
  className?: string;
}
