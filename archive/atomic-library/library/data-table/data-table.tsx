"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { DropdownMenu } from "radix-ui";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  Columns3,
  Ellipsis,
  Inbox,
  ListFilter,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import type {
  DataTableProps,
  DataTableSize,
  DataTableTokens,
  DataTableVariant,
  SortState,
} from "./types";
import "./data-table.css";

/* -------------------------------------------------------------------------- */
/*                                   Tokens                                   */
/* -------------------------------------------------------------------------- */

export const DATA_TABLE_BASE_TOKENS: DataTableTokens = {
  rowHeight: 52,
  headerHeight: 40,
  cellPaddingX: 16,
  cellPaddingY: 8,
  fontSize: 13.5,
  headerFontSize: 12.5,
  fontWeight: 400,
  headerFontWeight: 500,
  radius: 12,
  borderColor: "#e9e9eb",
  dividerColor: "#f0f0f1",
  headerBackground: "#fafafa",
  headerColor: "#535862",
  rowBackground: "#ffffff",
  stripeBackground: "#fafafa",
  hoverBackground: "#fafafa",
  selectedBackground: "#f5f7fe",
  textColor: "#181d27",
  accentColor: "#2a4bd7",
  fontFamily: "inherit",
  showOuterBorder: true,
  showRowDividers: true,
  showColumnDividers: false,
  striped: false,
  uppercaseHeader: false,
  roundedHeader: false,
};

export const DATA_TABLE_SIZES: Record<DataTableSize, Partial<DataTableTokens>> = {
  dense: { rowHeight: 32, headerHeight: 32, cellPaddingX: 10, cellPaddingY: 2, fontSize: 12.5, headerFontSize: 12 },
  compact: { rowHeight: 40, headerHeight: 36, cellPaddingX: 12, cellPaddingY: 4, fontSize: 13, headerFontSize: 12 },
  default: { rowHeight: 52, headerHeight: 40, cellPaddingX: 16, cellPaddingY: 8, fontSize: 13.5, headerFontSize: 12.5 },
  comfortable: { rowHeight: 64, headerHeight: 44, cellPaddingX: 20, cellPaddingY: 12, fontSize: 14, headerFontSize: 12.5 },
};

/**
 * Variants are deltas on top of the base tokens, so they can be stacked.
 * Pairs that contradict each other are listed in DATA_TABLE_VARIANT_CONFLICTS.
 */
export const DATA_TABLE_VARIANTS: Record<DataTableVariant, Partial<DataTableTokens>> = {
  default: {},
  bordered: { showOuterBorder: true, showColumnDividers: true, radius: 8 },
  borderless: { showOuterBorder: false, showRowDividers: false },
  striped: { striped: true, showRowDividers: false, headerBackground: "#ffffff" },
  minimal: { showOuterBorder: false, headerBackground: "#f5f5f5", roundedHeader: true, radius: 0 },
};

/** Variants that cannot be combined (the later choice replaces the earlier one). */
export const DATA_TABLE_VARIANT_CONFLICTS: [DataTableVariant, DataTableVariant][] = [
  ["bordered", "borderless"],
  ["bordered", "minimal"],
];

const VARIANT_ORDER: DataTableVariant[] = ["default", "bordered", "borderless", "striped", "minimal"];

export function normalizeVariants(variant: DataTableVariant | DataTableVariant[] = "default"): DataTableVariant[] {
  const list = Array.isArray(variant) ? variant : [variant];
  return VARIANT_ORDER.filter((v) => v !== "default" && list.includes(v));
}

export function resolveDataTableTokens(
  size: DataTableSize = "default",
  variant: DataTableVariant | DataTableVariant[] = "default",
  overrides: Partial<DataTableTokens> = {},
): DataTableTokens {
  const variantTokens = normalizeVariants(variant).reduce<Partial<DataTableTokens>>(
    (acc, v) => ({ ...acc, ...DATA_TABLE_VARIANTS[v] }),
    {},
  );
  return {
    ...DATA_TABLE_BASE_TOKENS,
    ...DATA_TABLE_SIZES[size],
    ...variantTokens,
    ...overrides,
  };
}

export function dataTableTokensToStyle(t: DataTableTokens): CSSProperties {
  return {
    "--fdt-row-h": `${t.rowHeight}px`,
    "--fdt-header-h": `${t.headerHeight}px`,
    "--fdt-px": `${t.cellPaddingX}px`,
    "--fdt-py": `${t.cellPaddingY}px`,
    "--fdt-font-size": `${t.fontSize}px`,
    "--fdt-header-font-size": `${t.headerFontSize}px`,
    "--fdt-font-weight": t.fontWeight,
    "--fdt-header-font-weight": t.headerFontWeight,
    "--fdt-radius": `${t.radius}px`,
    "--fdt-border": t.borderColor,
    "--fdt-divider": t.dividerColor,
    "--fdt-header-bg": t.headerBackground,
    "--fdt-header-fg": t.headerColor,
    "--fdt-row-bg": t.rowBackground,
    "--fdt-stripe-bg": t.stripeBackground,
    "--fdt-hover-bg": t.hoverBackground,
    "--fdt-selected-bg": t.selectedBackground,
    "--fdt-fg": t.textColor,
    "--fdt-accent": t.accentColor,
    "--fdt-font-family": t.fontFamily,
  } as CSSProperties;
}

/* -------------------------------------------------------------------------- */
/*                                Status badge                                */
/* -------------------------------------------------------------------------- */

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info";

export function StatusBadge({
  tone = "neutral",
  dot = false,
  soft = false,
  icon,
  children,
}: {
  tone?: StatusTone;
  /** Show a leading status dot. */
  dot?: boolean;
  /** Filled pill without a border (for statuses), instead of an outlined chip. */
  soft?: boolean;
  /** Optional leading icon (takes precedence over the dot). */
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className="fdt-badge" data-tone={tone} data-soft={soft || undefined}>
      {icon ?? (dot ? <span className="fdt-badge-dot" aria-hidden /> : null)}
      {children}
    </span>
  );
}

const MIN_COLUMN_WIDTH = 64;

/**
 * Elements that must never be squeezed or clipped when a column narrows:
 * badges, tags, buttons, icons, avatars and other graphics. Text around them
 * truncates with an ellipsis instead. Mark custom ones with `data-fdt-keep`.
 */
const KEEP_SELECTOR = ".fdt-badge, .fdt-tag, .fdt-trend, .fdt-avatars, .fdt-progress, .fdt-rating, .fdt-btn, .fdt-icon-btn, svg, img, [aria-hidden='true'], [data-fdt-keep]";

/**
 * Width limits for a column, measured from what it currently shows:
 * - min: the header label and sort icon, and every badge, tag, button or
 *   graphic in the column stay whole (text truncates);
 * - max: a little room past the widest content, so a column can't be dragged
 *   out endlessly.
 */
const NUMERIC = /^[\s\d$€£¥₹%.,:+\-−–—▲▼]+$/;

function columnLimits(th: HTMLElement, declaredMin = 0): { min: number; max: number } {
  const row = th.parentElement as HTMLTableRowElement;
  const index = Array.prototype.indexOf.call(row.children, th);
  const table = th.closest("table");
  const cells = table
    ? Array.from(table.querySelectorAll<HTMLTableCellElement>("tbody tr.fdt-row")).map((tr) => tr.children[index] as HTMLElement | undefined)
    : [];
  const column = [th, ...cells.filter((c): c is HTMLElement => Boolean(c))];

  // Natural width: what the column takes with no override.
  const saved = column.map((el) => el.getAttribute("style"));
  column.forEach((el) => {
    el.style.removeProperty("width");
    el.style.removeProperty("min-width");
    el.style.removeProperty("max-width");
  });
  const natural = th.getBoundingClientRect().width;

  const padding = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    return parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  };
  // Header: label + sort icon never truncate.
  const label = th.querySelector<HTMLElement>(".fdt-sort") ?? th.firstElementChild;
  let min = Math.max(MIN_COLUMN_WIDTH, (label ? label.getBoundingClientRect().width - 12 : 0) + padding(th));
  // Cells: from the cell's left edge to the right edge of the last element that must stay whole.
  for (const cell of cells) {
    if (!cell) continue;
    const left = cell.getBoundingClientRect().left + parseFloat(getComputedStyle(cell).paddingLeft);
    let right = 0;
    cell.querySelectorAll<HTMLElement>(KEEP_SELECTOR).forEach((el) => {
      right = Math.max(right, el.getBoundingClientRect().right - left);
    });
    if (right > 0) min = Math.max(min, right + padding(cell) + 2);
    // Numbers never truncate: "$12,4…" reads as a different value.
    const text = cell.textContent?.trim() ?? "";
    if (text && NUMERIC.test(text)) {
      const range = document.createRange();
      range.selectNodeContents(cell);
      min = Math.max(min, range.getBoundingClientRect().width + padding(cell) + 2);
    }
  }
  column.forEach((el, i) => (saved[i] === null ? el.removeAttribute("style") : el.setAttribute("style", saved[i]!)));
  min = Math.ceil(Math.max(min, declaredMin));
  return { min, max: Math.max(min, Math.round(Math.max(natural * 2, natural + 200))) };
}

function fixedWidth(w: number) {
  return { width: w, minWidth: w, maxWidth: w };
}

/**
 * Drag handle on a header's right edge. Drag to resize, double-click to reset,
 * or focus it and use the arrow keys (Shift for bigger steps).
 */
function ColumnResizer({
  label,
  width,
  minWidth,
  onResize,
  onReset,
}: {
  label: string;
  width: number | undefined;
  /** The column's declared minimum width, if any. */
  minWidth?: number;
  onResize: (width: number) => void;
  onReset: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const lastDown = useRef(0);
  const current = () => width ?? ref.current?.parentElement?.getBoundingClientRect().width ?? 120;
  const clampFor = () => {
    const th = ref.current?.parentElement;
    const { min, max } = th ? columnLimits(th, minWidth) : { min: MIN_COLUMN_WIDTH, max: Infinity };
    return (w: number) => Math.round(Math.min(max, Math.max(min, w)));
  };
  return (
    <span
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label={`Resize ${label} column`}
      aria-valuenow={Math.round(width ?? 0) || undefined}
      tabIndex={0}
      className="fdt-resize"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        // A second press within 350ms is a double-click: reset the width.
        if (e.timeStamp - lastDown.current < 350) {
          lastDown.current = 0;
          onReset();
          return;
        }
        lastDown.current = e.timeStamp;
        const startX = e.clientX;
        const start = current();
        const target = e.currentTarget;
        target.setPointerCapture(e.pointerId);
        target.dataset.dragging = "";
        // No text selection while dragging across headers.
        const userSelect = document.body.style.userSelect;
        document.body.style.userSelect = "none";
        const clamp = clampFor();
        const move = (ev: PointerEvent) => onResize(clamp(start + ev.clientX - startX));
        const up = () => {
          delete target.dataset.dragging;
          document.body.style.userSelect = userSelect;
          window.getSelection()?.removeAllRanges();
          target.removeEventListener("pointermove", move);
          target.removeEventListener("pointerup", up);
          target.removeEventListener("pointercancel", up);
        };
        target.addEventListener("pointermove", move);
        target.addEventListener("pointerup", up);
        target.addEventListener("pointercancel", up);
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 48 : 16;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          onResize(clampFor()(current() + (e.key === "ArrowRight" ? step : -step)));
        } else if (e.key === "Enter" || e.key === "Escape") {
          if (e.key === "Enter") onReset();
        }
      }}
    />
  );
}

export type TagHue = "slate" | "blue" | "violet" | "teal" | "amber" | "rose";

/** Pastel, borderless label for categories such as plans or tags. */
export function Tag({ hue = "slate", children }: { hue?: TagHue; children: ReactNode }) {
  return (
    <span className="fdt-tag" data-hue={hue}>
      {children}
    </span>
  );
}

export interface AvatarPerson {
  name: string;
  /** Photo URL. Without one the avatar shows the person's first initial. */
  src?: string;
}

/**
 * Overlapping avatars for the people on a record (a team, assignees, watchers).
 * Photos and letter avatars mix freely; past `max` the rest collapse into "+N".
 */
export function AvatarStack({ people, max = 4 }: { people: AvatarPerson[]; max?: number }) {
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  const rest = people.length - shown.length;
  const label =
    people.length <= 2
      ? people.map((p) => p.name).join(" and ")
      : `${people.slice(0, 2).map((p) => p.name).join(", ")} and ${people.length - 2} more`;
  return (
    <span className="fdt-avatars" role="img" aria-label={label} title={people.map((p) => p.name).join(", ")}>
      {shown.map((p) => (
        <span key={p.name} className="fdt-avatar" data-photo={p.src ? "" : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element -- plain <img> keeps the component framework-agnostic */}
          {p.src ? <img src={p.src} alt="" loading="lazy" decoding="async" /> : p.name.trim()[0]?.toUpperCase()}
        </span>
      ))}
      {rest > 0 && <span className="fdt-avatar fdt-avatar--more">+{rest}</span>}
    </span>
  );
}

/** "3/5" with a thin bar, for steps completed, tasks done or quota used. */
export function Progress({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="fdt-progress" data-complete={value >= max || undefined}>
      <span className="fdt-progress-value">
        {value}/{max}
      </span>
      <span
        className="fdt-progress-track"
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <span className="fdt-progress-fill" style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}

/** Read-only star rating, e.g. a satisfaction score. Rounds to whole stars. */
export function Rating({ value, max = 5 }: { value: number; max?: number }) {
  const filled = Math.round(value);
  return (
    <span className="fdt-rating" role="img" aria-label={`${value} out of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} size={14} aria-hidden data-on={i < filled || undefined} />
      ))}
    </span>
  );
}

/** Page numbers with ellipses, e.g. [1, 2, 3, "…", 12]. */
function pageItems(current: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const set = new Set([0, count - 1, current - 1, current, current + 1]);
  if (current <= 2) [1, 2, 3].forEach((n) => set.add(n));
  if (current >= count - 3) [count - 4, count - 3, count - 2].forEach((n) => set.add(n));
  const pages = [...set].filter((n) => n >= 0 && n < count).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  pages.forEach((n, i) => {
    if (i > 0 && n - pages[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

/* -------------------------------------------------------------------------- */
/*                                  Checkbox                                  */
/* -------------------------------------------------------------------------- */

function Checkbox({
  checked,
  indeterminate = false,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="fdt-checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Data table                                 */
/* -------------------------------------------------------------------------- */

export function DataTable<T>({
  data,
  columns,
  getRowId,
  size = "default",
  variant = "default",
  status = "ready",
  tokens: tokenOverrides,
  align = "left",
  title,
  count,
  resizableColumns = false,
  description,
  searchable = true,
  searchPlaceholder = "Search…",
  filters = [],
  filterLayout = "separate",
  primaryAction,
  toolbarMenu,
  selectable = true,
  defaultSelectedIds = [],
  selectedIds: controlledSelected,
  onSelectedIdsChange,
  isRowDisabled,
  bulkActions = [],
  rowActions,
  rowButton,
  showRowNumbers = false,
  stickyActions = true,
  renderExpanded,
  columnVisibility = true,
  defaultSort,
  pagination = true,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  stickyHeader = true,
  maxHeight,
  emptyTitle = "No records yet",
  emptyDescription = "When records are created they will appear here.",
  errorTitle = "Couldn’t load data",
  errorDescription = "Something went wrong while fetching records. Check your connection and try again.",
  onRetry,
  previewHoverRowId,
  previewFocusRowId,
  className,
}: DataTableProps<T>) {
  const variantKey = normalizeVariants(variant).join(" ");
  const tokens = useMemo(
    () => resolveDataTableTokens(size, variantKey ? (variantKey.split(" ") as DataTableVariant[]) : "default", tokenOverrides),
    [size, variantKey, tokenOverrides],
  );

  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<SortState | null>(defaultSort ?? null);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [activeRow, setActiveRow] = useState(0);
  const [internalSelected, setInternalSelected] = useState<string[]>(defaultSelectedIds);
  const selected = controlledSelected ?? internalSelected;
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const bodyRef = useRef<HTMLTableSectionElement>(null);

  // Follow the pageSize prop when it changes (adjusting state during render).
  const [prevInitialPageSize, setPrevInitialPageSize] = useState(initialPageSize);
  if (prevInitialPageSize !== initialPageSize) {
    setPrevInitialPageSize(initialPageSize);
    setPageSize(initialPageSize);
    setPage(0);
  }

  const setSelected = useCallback(
    (ids: string[]) => {
      if (controlledSelected === undefined) setInternalSelected(ids);
      onSelectedIdsChange?.(ids);
    },
    [controlledSelected, onSelectedIdsChange],
  );

  const visibleColumns = columns.filter((c) => !hidden.has(c.id));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.filter((row) => {
      for (const f of filters) {
        const v = filterValues[f.id];
        if (v && !f.predicate(row, v)) return false;
      }
      if (!q) return true;
      return columns.some((c) => {
        if (c.searchable === false) return false;
        const v = c.accessor(row);
        return v != null && String(v).toLowerCase().includes(q);
      });
    });
  }, [data, columns, filters, filterValues, query]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const col = columns.find((c) => c.id === sort.columnId);
    if (!col) return filtered;
    const dir = sort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * dir;
    });
  }, [filtered, sort, columns]);

  const pageCount = pagination ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const safePage = Math.min(page, pageCount - 1);
  const rows = pagination ? sorted.slice(safePage * pageSize, safePage * pageSize + pageSize) : sorted;


  const selectableRows = rows.filter((r) => !isRowDisabled?.(r));
  const pageSelectedCount = selectableRows.filter((r) => selectedSet.has(getRowId(r))).length;
  const allOnPageSelected = selectableRows.length > 0 && pageSelectedCount === selectableRows.length;

  const toggleRow = (id: string, on: boolean) => {
    setSelected(on ? [...selected, id] : selected.filter((s) => s !== id));
  };
  const togglePage = (on: boolean) => {
    const ids = selectableRows.map(getRowId);
    if (on) setSelected(Array.from(new Set([...selected, ...ids])));
    else setSelected(selected.filter((s) => !ids.includes(s)));
  };
  const toggleExpanded = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const cycleSort = (columnId: string) => {
    setSort((prev) => {
      if (!prev || prev.columnId !== columnId) return { columnId, direction: "asc" };
      if (prev.direction === "asc") return { columnId, direction: "desc" };
      return null;
    });
  };

  const focusRow = (index: number) => {
    const el = bodyRef.current?.querySelector<HTMLTableRowElement>(`tr[data-row-index="${index}"]`);
    if (el) {
      setActiveRow(index);
      el.focus();
    }
  };

  const onRowKeyDown = (e: KeyboardEvent<HTMLTableRowElement>, index: number, row: T) => {
    if (e.target !== e.currentTarget) return;
    const id = getRowId(row);
    const disabled = isRowDisabled?.(row) ?? false;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusRow(Math.min(rows.length - 1, index + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        focusRow(Math.max(0, index - 1));
        break;
      case "Home":
        e.preventDefault();
        focusRow(0);
        break;
      case "End":
        e.preventDefault();
        focusRow(rows.length - 1);
        break;
      case " ":
        if (selectable && !disabled) {
          e.preventDefault();
          toggleRow(id, !selectedSet.has(id));
        }
        break;
      case "Enter":
        if (renderExpanded && !disabled) {
          e.preventDefault();
          toggleExpanded(id);
        }
        break;
    }
  };

  // Mark the scroll container when content is hidden to the left or right, so
  // sticky columns can show an edge shadow only while something is under them.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.toggleAttribute("data-overflow-start", el.scrollLeft > 1);
      el.toggleAttribute("data-overflow-end", el.scrollLeft < max - 1);
      // One shadow for the whole pinned actions panel sits on its left edge.
      const pinned = el.querySelector<HTMLElement>(".fdt-th--actions");
      el.parentElement?.style.setProperty("--fdt-actions-w", pinned ? `${pinned.offsetWidth}px` : "0px");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const [widths, setWidths] = useState<Record<string, number>>({});

  const hasActions = Boolean(rowActions || rowButton);
  const colCount =
    visibleColumns.length +
    (selectable ? 1 : 0) +
    (renderExpanded ? 1 : 0) +
    (showRowNumbers ? 1 : 0) +
    (hasActions ? 1 : 0);
  const showToolbar = Boolean(
    title || description || searchable || filters.length || columnVisibility || toolbarMenu || primaryAction,
  );
  const activeFilters = filters.filter((f) => filterValues[f.id]).length;
  const hasSelection = selectable && selected.length > 0;

  const rootClass = [
    "fdt",
    tokens.showOuterBorder && "fdt--outer",
    tokens.showRowDividers && "fdt--rows",
    tokens.showColumnDividers && "fdt--cols",
    tokens.striped && "fdt--striped",
    tokens.uppercaseHeader && "fdt--upper",
    tokens.roundedHeader && "fdt--pill-header",
    stickyHeader && "fdt--sticky",
    stickyActions && "fdt--sticky-actions",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} style={dataTableTokensToStyle(tokens)} data-size={size} data-variant={variantKey || "default"}>
      <div className="fdt-frame">
      {showToolbar && (
        <div className="fdt-toolbar" data-stacked={(title || description) && primaryAction ? "" : undefined}>
          {(title || description) && (
            <div className="fdt-heading">
              {title && (
                <div className="fdt-title">
                  {title}
                  {count !== undefined && <span className="fdt-count">{count}</span>}
                </div>
              )}
              {description && <div className="fdt-description">{description}</div>}
              {primaryAction && (
                <button type="button" className="fdt-btn fdt-btn--primary fdt-heading-action" onClick={primaryAction.onSelect}>
                  {primaryAction.icon}
                  {primaryAction.label}
                </button>
              )}
            </div>
          )}
          <div className="fdt-tools">
            {searchable && (
              <label className="fdt-search">
                <Search size={14} aria-hidden />
                <input
                  type="search"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-label="Search rows"
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => {
                    setQuery("");
                    setPage(0);
                  }}>
                    <X size={13} />
                  </button>
                )}
              </label>
            )}
            {filterLayout === "combined" && filters.length > 0 && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className="fdt-btn" data-active={activeFilters > 0 || undefined}>
                    <SlidersHorizontal size={14} aria-hidden />
                    Filter
                    {activeFilters > 0 && (
                      <span className="fdt-btn-count" aria-label={`${activeFilters} active`}>
                        {activeFilters}
                      </span>
                    )}
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="fdt-menu" align="end" sideOffset={6}>
                    {filters.map((f, i) => (
                      <Fragment key={f.id}>
                        {i > 0 && <DropdownMenu.Separator className="fdt-menu-sep" />}
                        <DropdownMenu.Label className="fdt-menu-label">{f.label}</DropdownMenu.Label>
                        <DropdownMenu.RadioGroup
                          value={filterValues[f.id] ?? ""}
                          onValueChange={(v) => {
                            setFilterValues((p) => ({ ...p, [f.id]: v }));
                            setPage(0);
                          }}
                        >
                          <DropdownMenu.RadioItem className="fdt-menu-item" value="">
                            <DropdownMenu.ItemIndicator className="fdt-menu-indicator">●</DropdownMenu.ItemIndicator>
                            All
                          </DropdownMenu.RadioItem>
                          {f.options.map((o) => (
                            <DropdownMenu.RadioItem key={o.value} className="fdt-menu-item" value={o.value}>
                              <DropdownMenu.ItemIndicator className="fdt-menu-indicator">●</DropdownMenu.ItemIndicator>
                              {o.label}
                            </DropdownMenu.RadioItem>
                          ))}
                        </DropdownMenu.RadioGroup>
                      </Fragment>
                    ))}
                    {activeFilters > 0 && (
                      <>
                        <DropdownMenu.Separator className="fdt-menu-sep" />
                        <DropdownMenu.Item
                          className="fdt-menu-item"
                          onSelect={() => {
                            setFilterValues({});
                            setPage(0);
                          }}
                        >
                          <X size={14} aria-hidden />
                          Clear filters
                        </DropdownMenu.Item>
                      </>
                    )}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
            {filterLayout === "separate" && filters.map((f) => (
              <DropdownMenu.Root key={f.id}>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className="fdt-btn" data-active={Boolean(filterValues[f.id]) || undefined}>
                    <ListFilter size={14} aria-hidden />
                    {f.label}
                    {filterValues[f.id] && (
                      <span className="fdt-btn-value">
                        {f.options.find((o) => o.value === filterValues[f.id])?.label}
                      </span>
                    )}
                    <ChevronDown size={13} aria-hidden className="fdt-btn-caret" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="fdt-menu" align="end" sideOffset={6}>
                    <DropdownMenu.Label className="fdt-menu-label">{f.label}</DropdownMenu.Label>
                    <DropdownMenu.RadioGroup
                      value={filterValues[f.id] ?? ""}
                      onValueChange={(v) => {
                        setFilterValues((p) => ({ ...p, [f.id]: v }));
                        setPage(0);
                      }}
                    >
                      <DropdownMenu.RadioItem className="fdt-menu-item" value="">
                        <DropdownMenu.ItemIndicator className="fdt-menu-indicator">●</DropdownMenu.ItemIndicator>
                        All
                      </DropdownMenu.RadioItem>
                      {f.options.map((o) => (
                        <DropdownMenu.RadioItem key={o.value} className="fdt-menu-item" value={o.value}>
                          <DropdownMenu.ItemIndicator className="fdt-menu-indicator">●</DropdownMenu.ItemIndicator>
                          {o.label}
                        </DropdownMenu.RadioItem>
                      ))}
                    </DropdownMenu.RadioGroup>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ))}
            {columnVisibility && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className="fdt-btn">
                    <Columns3 size={14} aria-hidden />
                    Columns
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="fdt-menu" align="end" sideOffset={6}>
                    <DropdownMenu.Label className="fdt-menu-label">Toggle columns</DropdownMenu.Label>
                    {columns
                      .filter((c) => c.hideable !== false)
                      .map((c) => (
                        <DropdownMenu.CheckboxItem
                          key={c.id}
                          className="fdt-menu-item"
                          checked={!hidden.has(c.id)}
                          onSelect={(e) => e.preventDefault()}
                          onCheckedChange={(on) =>
                            setHidden((prev) => {
                              const next = new Set(prev);
                              if (on) next.delete(c.id);
                              else next.add(c.id);
                              return next;
                            })
                          }
                        >
                          <DropdownMenu.ItemIndicator className="fdt-menu-indicator">✓</DropdownMenu.ItemIndicator>
                          {c.header}
                        </DropdownMenu.CheckboxItem>
                      ))}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
            {toolbarMenu && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button type="button" className="fdt-btn" data-toolbar-menu>
                    {toolbarMenu.icon}
                    {toolbarMenu.label}
                    <ChevronDown size={13} aria-hidden className="fdt-btn-caret" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="fdt-menu" align="end" sideOffset={6}>
                    {toolbarMenu.items.map((item) => (
                      <DropdownMenu.Item key={item.label} className="fdt-menu-item" onSelect={item.onSelect}>
                        {item.icon}
                        {item.label}
                      </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
            {primaryAction && !(title || description) && (
              <button type="button" className="fdt-btn fdt-btn--primary" onClick={primaryAction.onSelect}>
                {primaryAction.icon}
                {primaryAction.label}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="fdt-scroll-wrap">
      <div
        ref={scrollRef}
        className="fdt-scroll"
        style={maxHeight !== undefined ? { maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } : undefined}
        tabIndex={-1}
      >
        <table className="fdt-table" aria-busy={status === "loading" || undefined}>
          <colgroup>
            {renderExpanded && <col />}
            {selectable && <col />}
            {showRowNumbers && <col />}
            {visibleColumns.map((c) => (
              <col
                key={c.id}
                style={{
                  width: typeof c.width === "number" ? `${c.width}px` : c.width,
                  minWidth: c.minWidth,
                }}
              />
            ))}
            {hasActions && <col />}
          </colgroup>
          <thead>
            <tr>
              {renderExpanded && (
                <th className="fdt-th fdt-th--icon">
                  <span className="fdt-sr">Expand</span>
                </th>
              )}
              {selectable && (
                <th className="fdt-th fdt-th--icon">
                  <Checkbox
                    label="Select all rows on this page"
                    checked={allOnPageSelected}
                    indeterminate={pageSelectedCount > 0 && !allOnPageSelected}
                    disabled={status !== "ready" || selectableRows.length === 0}
                    onChange={togglePage}
                  />
                </th>
              )}
              {showRowNumbers && (
                <th className="fdt-th fdt-th--num" scope="col">
                  #
                </th>
              )}
              {visibleColumns.map((c) => {
                const active = sort?.columnId === c.id;
                const a = c.align ?? align;
                return (
                  <th
                    key={c.id}
                    className="fdt-th"
                    data-align={a}
                    data-resized={widths[c.id] !== undefined || undefined}
                    style={widths[c.id] !== undefined ? fixedWidth(widths[c.id]) : { minWidth: c.minWidth }}
                    aria-sort={active ? (sort!.direction === "asc" ? "ascending" : "descending") : c.sortable ? "none" : undefined}
                  >
                    {c.sortable ? (
                      <button type="button" className="fdt-sort" data-active={active || undefined} onClick={() => cycleSort(c.id)}>
                        {c.header}
                        {active ? (
                          sort!.direction === "asc" ? <ArrowUp size={13} aria-hidden /> : <ArrowDown size={13} aria-hidden />
                        ) : (
                          <ChevronsUpDown size={13} aria-hidden className="fdt-sort-idle" />
                        )}
                      </button>
                    ) : (
                      c.header
                    )}
                    {resizableColumns && (
                      <ColumnResizer
                        label={typeof c.header === "string" ? c.header : c.id}
                        width={widths[c.id]}
                        minWidth={typeof c.minWidth === "number" ? c.minWidth : undefined}
                        onResize={(w) => setWidths((prev) => ({ ...prev, [c.id]: w }))}
                        onReset={() =>
                          setWidths((prev) => {
                            const next = { ...prev };
                            delete next[c.id];
                            return next;
                          })
                        }
                      />
                    )}
                  </th>
                );
              })}
              {hasActions && (
                <th className="fdt-th fdt-th--actions" scope="col">
                  {rowButton ? "Actions" : <span className="fdt-sr">Actions</span>}
                </th>
              )}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {status === "loading" &&
              Array.from({ length: Math.min(pageSize, 6) }).map((_, i) => (
                <tr key={`sk-${i}`} className="fdt-row fdt-row--skeleton">
                  {Array.from({ length: colCount }).map((__, j) => (
                    <td key={j} className="fdt-td">
                      <span className="fdt-skeleton" style={{ width: `${45 + ((i * 7 + j * 13) % 45)}%` }} />
                    </td>
                  ))}
                </tr>
              ))}

            {status === "error" && (
              <tr>
                <td colSpan={colCount} className="fdt-td fdt-message">
                  <div className="fdt-message-inner" role="alert">
                    <span className="fdt-message-icon" data-tone="danger">
                      <CircleAlert size={18} aria-hidden />
                    </span>
                    <div className="fdt-message-title">{errorTitle}</div>
                    <div className="fdt-message-text">{errorDescription}</div>
                    <button type="button" className="fdt-btn" onClick={onRetry}>
                      <RefreshCw size={13} aria-hidden />
                      Try again
                    </button>
                  </div>
                </td>
              </tr>
            )}

            {(status === "empty" || (status === "ready" && rows.length === 0)) && (
              <tr>
                <td colSpan={colCount} className="fdt-td fdt-message">
                  <div className="fdt-message-inner">
                    <span className="fdt-message-icon">
                      <Inbox size={18} aria-hidden />
                    </span>
                    {status === "ready" && (query || Object.values(filterValues).some(Boolean)) ? (
                      <>
                        <div className="fdt-message-title">No matching results</div>
                        <div className="fdt-message-text">Try a different search term or clear the active filters.</div>
                        <button
                          type="button"
                          className="fdt-btn"
                          onClick={() => {
                            setQuery("");
                            setFilterValues({});
                          }}
                        >
                          Clear search and filters
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="fdt-message-title">{emptyTitle}</div>
                        <div className="fdt-message-text">{emptyDescription}</div>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )}

            {status === "ready" &&
              rows.map((row, index) => {
                const id = getRowId(row);
                const disabled = isRowDisabled?.(row) ?? false;
                const isSelected = selectedSet.has(id);
                const isExpanded = expanded.has(id);
                const actions = rowActions?.(row) ?? [];
                return (
                  <Fragment key={id}>
                    <tr
                      className="fdt-row"
                      data-row-index={index}
                      data-selected={isSelected || undefined}
                      data-disabled={disabled || undefined}
                      data-hover={previewHoverRowId === id || undefined}
                      data-focus={previewFocusRowId === id || undefined}
                      data-expanded={isExpanded || undefined}
                      aria-selected={selectable ? isSelected : undefined}
                      aria-disabled={disabled || undefined}
                      tabIndex={index === Math.min(activeRow, rows.length - 1) ? 0 : -1}
                      onFocus={() => setActiveRow(index)}
                      onKeyDown={(e) => onRowKeyDown(e, index, row)}
                    >
                      {renderExpanded && (
                        <td className="fdt-td fdt-td--icon">
                          <button
                            type="button"
                            className="fdt-icon-btn fdt-expand"
                            aria-label={isExpanded ? "Collapse row" : "Expand row"}
                            aria-expanded={isExpanded}
                            disabled={disabled}
                            tabIndex={-1}
                            onClick={() => toggleExpanded(id)}
                          >
                            <ChevronRight size={14} aria-hidden />
                          </button>
                        </td>
                      )}
                      {selectable && (
                        <td className="fdt-td fdt-td--icon">
                          <Checkbox
                            label={`Select row ${id}`}
                            checked={isSelected}
                            disabled={disabled}
                            onChange={(on) => toggleRow(id, on)}
                          />
                        </td>
                      )}
                      {showRowNumbers && (
                        <td className="fdt-td fdt-td--num">{safePage * (pagination ? pageSize : 0) + index + 1}</td>
                      )}
                      {visibleColumns.map((c) => (
                        <td
                          key={c.id}
                          className="fdt-td"
                          data-align={c.align ?? align}
                          data-resized={widths[c.id] !== undefined || undefined}
                          style={widths[c.id] !== undefined ? fixedWidth(widths[c.id]) : undefined}
                        >
                          {c.cell ? c.cell(row) : (c.accessor(row) ?? "—")}
                        </td>
                      ))}
                      {hasActions && (
                        <td className="fdt-td fdt-td--actions">
                          <div className="fdt-actions">
                          {rowButton && (
                            <button
                              type="button"
                              className="fdt-btn fdt-row-btn"
                              disabled={disabled}
                              tabIndex={-1}
                              onClick={(e) => {
                                e.stopPropagation();
                                rowButton.onSelect(row);
                              }}
                            >
                              {rowButton.icon}
                              {rowButton.label}
                            </button>
                          )}
                          {rowActions && (
                          <DropdownMenu.Root>
                            <DropdownMenu.Trigger asChild>
                              <button type="button" className="fdt-icon-btn" aria-label="Row actions" disabled={disabled}>
                                <Ellipsis size={16} aria-hidden />
                              </button>
                            </DropdownMenu.Trigger>
                            <DropdownMenu.Portal>
                              <DropdownMenu.Content className="fdt-menu" align="end" sideOffset={4}>
                                {actions.map((a, i) => (
                                  <Fragment key={a.label}>
                                    {a.destructive && i > 0 && <DropdownMenu.Separator className="fdt-menu-sep" />}
                                    <DropdownMenu.Item
                                      className="fdt-menu-item"
                                      data-destructive={a.destructive || undefined}
                                      disabled={a.disabled}
                                      onSelect={() => a.onSelect(row)}
                                    >
                                      {a.icon}
                                      {a.label}
                                    </DropdownMenu.Item>
                                  </Fragment>
                                ))}
                              </DropdownMenu.Content>
                            </DropdownMenu.Portal>
                          </DropdownMenu.Root>
                          )}
                          </div>
                        </td>
                      )}
                    </tr>
                    {renderExpanded && isExpanded && (
                      <tr className="fdt-expanded-row">
                        {/* Leading utility cells stay as real cells so the details start on the
                            first data column's edge and the pinned actions panel stays unbroken. */}
                        <td className="fdt-td fdt-td--icon" />
                        {selectable && <td className="fdt-td fdt-td--icon" />}
                        {showRowNumbers && <td className="fdt-td fdt-td--num" />}
                        <td colSpan={visibleColumns.length} className="fdt-td fdt-td--expanded">
                          <div className="fdt-expanded">{renderExpanded(row)}</div>
                        </td>
                        {hasActions && <td className="fdt-td fdt-td--actions" />}
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>
      {hasActions && stickyActions && <div className="fdt-pin-shadow" aria-hidden />}
      </div>

      {pagination && (
        <div className="fdt-footer">
          <div className="fdt-footer-meta">
            <span className="fdt-range">
              {sorted.length === 0 || status !== "ready"
                ? "0 of 0"
                : `${safePage * pageSize + 1}–${Math.min(sorted.length, safePage * pageSize + pageSize)} of ${sorted.length}`}
            </span>
            <label className="fdt-page-size">
              Show
              <select
                value={pageSize}
                aria-label="Rows per page"
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {Array.from(new Set([...pageSizeOptions, pageSize]))
                  .sort((x, y) => x - y)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <nav className="fdt-pager" aria-label="Pagination">
            <button
              type="button"
              className="fdt-page-btn fdt-page-btn--step"
              aria-label="Previous page"
              disabled={safePage === 0 || status !== "ready"}
              onClick={() => setPage(safePage - 1)}
            >
              <ChevronLeft size={15} aria-hidden />
            </button>
            {pageItems(safePage, status === "ready" ? pageCount : 1).map((item, i) =>
              item === "…" ? (
                <span key={`gap-${i}`} className="fdt-page-gap" aria-hidden>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className="fdt-page-btn"
                  aria-label={`Page ${item + 1}`}
                  aria-current={item === safePage ? "page" : undefined}
                  disabled={status !== "ready"}
                  onClick={() => setPage(item)}
                >
                  {item + 1}
                </button>
              ),
            )}
            <button
              type="button"
              className="fdt-page-btn fdt-page-btn--step"
              aria-label="Next page"
              disabled={safePage >= pageCount - 1 || status !== "ready"}
              onClick={() => setPage(safePage + 1)}
            >
              <ChevronRight size={15} aria-hidden />
            </button>
          </nav>
        </div>
      )}

      {hasSelection && (
      <div className="fdt-bulk" role="region" aria-label="Bulk actions">
        <span className="fdt-bulk-count">
          <strong>{selected.length}</strong> selected
        </span>
        <button type="button" className="fdt-btn fdt-btn--ghost" onClick={() => setSelected([])}>
          Clear
        </button>
        <span className="fdt-bulk-sep" aria-hidden />
        {bulkActions.map((a) => (
          <button
            key={a.label}
            type="button"
            className={a.destructive ? "fdt-btn fdt-btn--danger" : "fdt-btn"}
            onClick={() => a.onSelect(selected)}
          >
            {a.icon}
            {a.label}
          </button>
        ))}
      </div>
      )}
      </div>
    </div>
  );
}
