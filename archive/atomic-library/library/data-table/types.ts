import type { ReactNode } from "react";

/** Row density. Controls row height, header height, padding and type size. */
export type DataTableSize = "dense" | "compact" | "default" | "comfortable";

/**
 * Visual treatment. Independent of size and state.
 * Variants stack: pass several (e.g. ["borderless", "striped"]) and they are
 * applied in order on top of the default look.
 */
export type DataTableVariant =
  | "default"
  | "bordered"
  | "borderless"
  | "striped"
  | "minimal";

/** System state of the whole table. */
export type DataTableStatus = "ready" | "loading" | "empty" | "error";

export type DataTableAlign = "left" | "center" | "right";

export type SortDirection = "asc" | "desc";

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  /** Unique id, also used as the sort key. */
  id: string;
  header: string;
  /** Value used for sorting, searching and the default cell. */
  accessor: (row: T) => string | number | null | undefined;
  /** Custom cell renderer. Falls back to the accessor value. */
  cell?: (row: T) => ReactNode;
  /** Fixed width in px (or any CSS length). */
  width?: number | string;
  minWidth?: number;
  align?: DataTableAlign;
  sortable?: boolean;
  /** Whether the column can be hidden from the column menu. Default true. */
  hideable?: boolean;
  /** Include this column in the global search. Default true. */
  searchable?: boolean;
}

export interface DataTableFilter<T> {
  id: string;
  label: string;
  options: { label: string; value: string }[];
  /** Return true when the row matches the chosen value. */
  predicate: (row: T, value: string) => boolean;
}

export interface DataTableRowAction<T> {
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: (row: T) => void;
}

/** A visible button in the actions column, shown before the overflow menu. */
export interface DataTableRowButton<T> {
  label: string;
  icon?: ReactNode;
  onSelect: (row: T) => void;
}

export interface DataTableToolbarAction {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
}

export interface DataTableBulkAction {
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  onSelect: (selectedIds: string[]) => void;
}

/**
 * Fine-grained visual tokens. Every value maps to a CSS custom property on the
 * table root, so any of them can be overridden without touching the component.
 */
export interface DataTableTokens {
  rowHeight: number;
  headerHeight: number;
  cellPaddingX: number;
  cellPaddingY: number;
  fontSize: number;
  headerFontSize: number;
  fontWeight: number;
  headerFontWeight: number;
  radius: number;
  /** Outer frame border. */
  borderColor: string;
  /** Row and column divider lines (usually lighter than the frame). */
  dividerColor: string;
  headerBackground: string;
  headerColor: string;
  rowBackground: string;
  stripeBackground: string;
  hoverBackground: string;
  selectedBackground: string;
  textColor: string;
  accentColor: string;
  fontFamily: string;
  showOuterBorder: boolean;
  showRowDividers: boolean;
  showColumnDividers: boolean;
  striped: boolean;
  uppercaseHeader: boolean;
  /** Draw the header as an inset, rounded bar instead of a full-width band. */
  roundedHeader: boolean;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;

  size?: DataTableSize;
  /** One variant or a stack of variants, applied in order. */
  variant?: DataTableVariant | DataTableVariant[];
  status?: DataTableStatus;
  /** Partial token overrides applied on top of size + variant. */
  tokens?: Partial<DataTableTokens>;

  /** Default alignment for columns that do not set one. */
  align?: DataTableAlign;

  /** Drag the right edge of a header to resize its column (double-click resets). */
  resizableColumns?: boolean;
  title?: string;
  /** Small count pill next to the title, e.g. the number of records. */
  count?: number | string;
  description?: string;

  searchable?: boolean;
  searchPlaceholder?: string;
  filters?: DataTableFilter<T>[];
  /** "separate": one dropdown per filter. "combined": a single Filter button with an active-count badge. Default "separate". */
  filterLayout?: "separate" | "combined";
  /** Primary button at the end of the toolbar, e.g. "Add customer". */
  primaryAction?: DataTableToolbarAction;
  /** A toolbar dropdown for secondary actions, e.g. "Import / Export". */
  toolbarMenu?: { label: string; icon?: ReactNode; items: DataTableToolbarAction[] };
  selectable?: boolean;
  /** Initially selected row ids (uncontrolled). */
  defaultSelectedIds?: string[];
  /** Controlled selection. */
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  isRowDisabled?: (row: T) => boolean;
  bulkActions?: DataTableBulkAction[];
  rowActions?: (row: T) => DataTableRowAction<T>[];
  /** Inline button in the actions column (e.g. "View"). */
  rowButton?: DataTableRowButton<T>;
  /** Show a muted "#" column with the row's position. */
  showRowNumbers?: boolean;
  /** Pin the actions column to the right edge while the table scrolls sideways. Default true. */
  stickyActions?: boolean;
  renderExpanded?: (row: T) => ReactNode;
  columnVisibility?: boolean;
  defaultSort?: SortState;

  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];

  stickyHeader?: boolean;
  /** Max height of the scroll body (enables sticky header scrolling). */
  maxHeight?: number | string;

  emptyTitle?: string;
  emptyDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  onRetry?: () => void;

  /** Playground helpers: force an interaction state on a row for previewing. */
  previewHoverRowId?: string;
  previewFocusRowId?: string;

  className?: string;
}
