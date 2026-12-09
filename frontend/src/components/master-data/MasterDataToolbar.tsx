import { useState, useRef, useEffect } from "react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type {
  MasterDateRange,
  MasterFacetFilter,
  MasterTableFeatures,
} from "./masterDataTypes";

interface MasterDataToolbarProps<TData extends RowData> {
  table: ReactTable<MasterTableFeatures, TData>;
  globalFilter: string;
  onGlobalFilterChange: (value: string) => void;
  searchPlaceholder: string;
  facetFilters?: MasterFacetFilter[];
  enableDateFilter?: boolean;
  dateRange: MasterDateRange;
  onDateRangeChange: (next: MasterDateRange) => void;
}

function DateRangeFilterInputs({
  dateRange,
  onChange,
}: {
  dateRange: MasterDateRange;
  onChange: (next: MasterDateRange) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-textSecondary">Dari</span>
        <input
          type="date"
          value={dateRange.from}
          onChange={(event) =>
            onChange({ ...dateRange, from: event.target.value })
          }
          aria-label="Filter tanggal mulai"
          className="rounded-lg border border-borderBase bg-bgPrimary px-2.5 py-2 text-xs text-textPrimary focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-textSecondary">Sampai</span>
        <input
          type="date"
          value={dateRange.to}
          min={dateRange.from || undefined}
          onChange={(event) =>
            onChange({ ...dateRange, to: event.target.value })
          }
          aria-label="Filter tanggal akhir"
          className="rounded-lg border border-borderBase bg-bgPrimary px-2.5 py-2 text-xs text-textPrimary focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>
    </div>
  );
}

export function MasterDataToolbar<TData extends RowData>({
  table,
  globalFilter,
  onGlobalFilterChange,
  searchPlaceholder,
  facetFilters = [],
  enableDateFilter = false,
  dateRange,
  onDateRangeChange,
}: MasterDataToolbarProps<TData>) {
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showColumnMenu) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowColumnMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showColumnMenu]);

  const hasDateFilter = Boolean(dateRange.from || dateRange.to);
  const activeFiltersCount =
    (globalFilter.trim() ? 1 : 0) +
    table.state.columnFilters.length +
    (hasDateFilter ? 1 : 0);

  const toggleableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide());

  const handleResetAll = () => {
    onGlobalFilterChange("");
    table.resetColumnFilters();
    onDateRangeChange({ from: "", to: "" });
  };

  return (
    <div className="flex flex-col gap-3 border-b border-borderBase px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-xs lg:max-w-sm">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
          />
          <input
            type="text"
            value={globalFilter}
            onChange={(event) => onGlobalFilterChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Cari data tabel"
            className="w-full rounded-lg border border-borderBase bg-bgPrimary py-2 pl-9 pr-8 text-sm text-textPrimary placeholder:text-textSecondary focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {globalFilter && (
            <button
              type="button"
              onClick={() => onGlobalFilterChange("")}
              aria-label="Bersihkan pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-textSecondary hover:bg-bgGlass hover:text-textPrimary"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {facetFilters.map((facet) => {
          const column = table.getColumn(facet.columnId);
          if (!column || facet.options.length === 0) return null;
          const currentValue = (column.getFilterValue() as string) || "";

          return (
            <select
              key={facet.columnId}
              value={currentValue}
              onChange={(event) =>
                column.setFilterValue(event.target.value || undefined)
              }
              aria-label={`Filter ${facet.label}`}
              className="w-full rounded-lg border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-auto sm:min-w-[160px]"
            >
              <option value="">Semua {facet.label}</option>
              {facet.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          );
        })}

        {enableDateFilter && (
          <DateRangeFilterInputs
            dateRange={dateRange}
            onChange={onDateRangeChange}
          />
        )}

        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-borderBase px-3 py-2 text-xs font-medium text-textSecondary transition-colors hover:bg-bgGlass hover:text-textPrimary"
          >
            Reset Filter
          </button>
        )}
      </div>

      {toggleableColumns.length > 0 && (
        <div className="relative self-end lg:self-auto" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowColumnMenu((open) => !open)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border border-borderBase px-3 py-2 text-xs font-medium transition-colors",
              showColumnMenu
                ? "bg-bgGlass text-textPrimary"
                : "bg-bgPrimary text-textSecondary hover:bg-bgGlass hover:text-textPrimary",
            )}
          >
            <SlidersHorizontal size={14} />
            Kolom
          </button>

          {showColumnMenu && (
            <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-borderBase bg-bgSecondary p-2 shadow-xl">
              <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-textSecondary">
                Tampilkan Kolom
              </div>
              <div className="space-y-0.5">
                {toggleableColumns.map((column) => {
                  const headerLabel =
                    typeof column.columnDef.header === "string"
                      ? column.columnDef.header
                      : column.id;
                  return (
                    <label
                      key={column.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-textPrimary hover:bg-bgGlass"
                    >
                      <input
                        type="checkbox"
                        checked={column.getIsVisible()}
                        onChange={column.getToggleVisibilityHandler()}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span className="truncate">{headerLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
