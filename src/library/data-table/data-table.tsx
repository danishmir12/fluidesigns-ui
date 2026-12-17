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
  rowHeight: 48,
  headerHeight: 40,
  cellPaddingX: 16,
  cellPaddingY: 6,
  fontSize: 13.5,
  headerFontSize: 12,
  fontWeight: 400,
  headerFontWeight: 500,
  radius: 8,
  borderColor: "#e5e5e1",
  headerBackground: "#f7f7f5",
  headerColor: "#5b606b",
  rowBackground: "#ffffff",
  stripeBackground: "#fafaf8",
  hoverBackground: "#f5f5f2",
  selectedBackground: "#eef1fd",
  textColor: "#111318",
  accentColor: "#2a4bd7",
  fontFamily: "inherit",
  showOuterBorder: true,
  showRowDividers: true,
  showColumnDividers: false,
  striped: false,
  uppercaseHeader: false,
};

export const DATA_TABLE_SIZES: Record<DataTableSize, Partial<DataTableTokens>> = {
  dense: { rowHeight: 32, headerHeight: 32, cellPaddingX: 10, cellPaddingY: 2, fontSize: 12.5, headerFontSize: 11.5 },
  compact: { rowHeight: 36, headerHeight: 36, cellPaddingX: 12, cellPaddingY: 4, fontSize: 13, headerFontSize: 12 },
  default: { rowHeight: 48, headerHeight: 40, cellPaddingX: 16, cellPaddingY: 6, fontSize: 13.5, headerFontSize: 12 },
  comfortable: { rowHeight: 56, headerHeight: 44, cellPaddingX: 20, cellPaddingY: 10, fontSize: 14, headerFontSize: 12.5 },
};

/**
 * Variants are deltas on top of the base tokens, so they can be stacked.
 * Pairs that contradict each other are listed in DATA_TABLE_VARIANT_CONFLICTS.
 */
export const DATA_TABLE_VARIANTS: Record<DataTableVariant, Partial<DataTableTokens>> = {
  default: {},
  bordered: { showOuterBorder: true, showColumnDividers: true, radius: 6 },
  borderless: { showOuterBorder: false, showRowDividers: false },
  striped: { striped: true, showRowDividers: false, headerBackground: "#ffffff" },
  minimal: { showOuterBorder: false, headerBackground: "transparent", radius: 0, uppercaseHeader: true },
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

export function StatusBadge({ tone = "neutral", children }: { tone?: StatusTone; children: ReactNode }) {
  return (
    <span className="fdt-badge" data-tone={tone}>
      <span className="fdt-badge-dot" aria-hidden />
      {children}
    </span>
  );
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
  description,
  searchable = true,
  searchPlaceholder = "Search…",
  filters = [],
  selectable = true,
  defaultSelectedIds = [],
  selectedIds: controlledSelected,
  onSelectedIdsChange,
  isRowDisabled,
  bulkActions = [],
  rowActions,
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

  const colCount =
    visibleColumns.length + (selectable ? 1 : 0) + (renderExpanded ? 1 : 0) + (rowActions ? 1 : 0);
  const showToolbar = Boolean(title || description || searchable || filters.length || columnVisibility);
  const hasSelection = selectable && selected.length > 0;

  const rootClass = [
    "fdt",
    tokens.showOuterBorder && "fdt--outer",
    tokens.showRowDividers && "fdt--rows",
    tokens.showColumnDividers && "fdt--cols",
    tokens.striped && "fdt--striped",
    tokens.uppercaseHeader && "fdt--upper",
    stickyHeader && "fdt--sticky",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} style={dataTableTokensToStyle(tokens)} data-size={size} data-variant={variantKey || "default"}>
      {showToolbar && (
        <div className="fdt-toolbar">
          {hasSelection ? (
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
          ) : (
            (title || description) && (
              <div className="fdt-heading">
                {title && <div className="fdt-title">{title}</div>}
                {description && <div className="fdt-description">{description}</div>}
              </div>
            )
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
            {filters.map((f) => (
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
          </div>
        </div>
      )}

      <div className="fdt-frame">
      <div
        className="fdt-scroll"
        style={maxHeight !== undefined ? { maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } : undefined}
        tabIndex={-1}
      >
        <table className="fdt-table" aria-busy={status === "loading" || undefined}>
          <colgroup>
            {renderExpanded && <col style={{ width: 36 }} />}
            {selectable && <col style={{ width: 40 }} />}
            {visibleColumns.map((c) => (
              <col
                key={c.id}
                style={{
                  width: typeof c.width === "number" ? `${c.width}px` : c.width,
                  minWidth: c.minWidth,
                }}
              />
            ))}
            {rowActions && <col style={{ width: 52 }} />}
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
              {visibleColumns.map((c) => {
                const active = sort?.columnId === c.id;
                const a = c.align ?? align;
                return (
                  <th
                    key={c.id}
                    className="fdt-th"
                    data-align={a}
                    style={{ minWidth: c.minWidth }}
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
                  </th>
                );
              })}
              {rowActions && (
                <th className="fdt-th fdt-th--icon">
                  <span className="fdt-sr">Actions</span>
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
                      {visibleColumns.map((c) => (
                        <td key={c.id} className="fdt-td" data-align={c.align ?? align}>
                          {c.cell ? c.cell(row) : (c.accessor(row) ?? "—")}
                        </td>
                      ))}
                      {rowActions && (
                        <td className="fdt-td fdt-td--icon">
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
                        </td>
                      )}
                    </tr>
                    {renderExpanded && isExpanded && (
                      <tr className="fdt-expanded-row">
                        <td colSpan={colCount} className="fdt-td">
                          <div className="fdt-expanded">{renderExpanded(row)}</div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="fdt-footer">
          <div className="fdt-footer-meta">
            {selectable && status === "ready" ? (
              <span>
                {selected.length} of {sorted.length} selected
              </span>
            ) : (
              <span>{status === "ready" ? `${sorted.length} results` : "\u00a0"}</span>
            )}
          </div>
          <div className="fdt-pager">
            <label className="fdt-page-size">
              Rows per page
              <select value={pageSize} onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}>
                {Array.from(new Set([...pageSizeOptions, pageSize]))
                  .sort((x, y) => x - y)
                  .map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <span className="fdt-range">
              {sorted.length === 0 || status !== "ready"
                ? "0 of 0"
                : `${safePage * pageSize + 1}–${Math.min(sorted.length, safePage * pageSize + pageSize)} of ${sorted.length}`}
            </span>
            <div className="fdt-pager-buttons">
              <button
                type="button"
                className="fdt-icon-btn fdt-icon-btn--bordered"
                aria-label="Previous page"
                disabled={safePage === 0 || status !== "ready"}
                onClick={() => setPage(safePage - 1)}
              >
                <ChevronLeft size={15} aria-hidden />
              </button>
              <button
                type="button"
                className="fdt-icon-btn fdt-icon-btn--bordered"
                aria-label="Next page"
                disabled={safePage >= pageCount - 1 || status !== "ready"}
                onClick={() => setPage(safePage + 1)}
              >
                <ChevronRight size={15} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
