import { useState, useEffect, useMemo } from "react";
import {
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type ReactTable,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  masterTableFeatures,
  type MasterDateRange,
  type MasterFacetFilter,
  type MasterRecord,
  type MasterServerQuery,
  type MasterTabId,
  type MasterTableFeatures,
} from "./masterDataTypes";
import { filterRecordsByDateRange } from "./masterDataFilters";
import { MasterDataToolbar } from "./MasterDataToolbar";
import { MasterDataPagination } from "./MasterDataPagination";

interface MasterDataTableProps<TData extends RowData> {
  tabId: MasterTabId;
  title: string;
  data: TData[];
  columns: ColumnDef<MasterTableFeatures, TData, unknown>[];
  loading: boolean;
  error: string;
  searchPlaceholder: string;
  facetFilters?: MasterFacetFilter[];
  enableDateFilter?: boolean;
  serverTotal?: number;
  onServerQueryChange?: (query: MasterServerQuery) => void;
  canCreate: boolean;
  onAdd: () => void;
  onRetry: () => void;
}

function TableHeaderRow<TData extends RowData>({
  table,
}: {
  table: ReactTable<MasterTableFeatures, TData>;
}) {
  return (
    <thead className="bg-bgGlass text-xs uppercase tracking-wider text-textSecondary">
      {table.getHeaderGroups().map((headerGroup) => (
        <tr key={headerGroup.id}>
          {headerGroup.headers.map((header) => {
            const canSort = header.column.getCanSort();
            const sorted = header.column.getIsSorted();
            const isRight =
              (header.column.columnDef.meta as { align?: string } | undefined)
                ?.align === "right";

            return (
              <th
                key={header.id}
                className={cn(
                  "whitespace-nowrap border-b border-borderBase px-4 py-3 font-semibold sm:px-6",
                  isRight && "text-right",
                )}
              >
                {header.isPlaceholder ? null : canSort ? (
                  <button
                    type="button"
                    onClick={header.column.getToggleSortingHandler()}
                    className={cn(
                      "inline-flex items-center gap-1.5 transition-colors hover:text-textPrimary",
                      sorted && "text-textPrimary",
                    )}
                  >
                    <table.FlexRender header={header} />
                    {sorted === "asc" ? (
                      <ArrowUp size={13} />
                    ) : sorted === "desc" ? (
                      <ArrowDown size={13} />
                    ) : (
                      <ArrowUpDown size={13} className="opacity-45" />
                    )}
                  </button>
                ) : (
                  <table.FlexRender header={header} />
                )}
              </th>
            );
          })}
        </tr>
      ))}
    </thead>
  );
}

function TableBodyRows<TData extends RowData>({
  table,
  loading,
  totalCount,
}: {
  table: ReactTable<MasterTableFeatures, TData>;
  loading: boolean;
  totalCount: number;
}) {
  const rows = table.getRowModel().rows;
  const visibleColumnCount = Math.max(table.getVisibleLeafColumns().length, 1);

  if (loading) {
    return (
      <tbody className="divide-y divide-borderBase">
        {Array.from({ length: 5 }).map((_, rowIndex) => (
          <tr key={`skeleton-${rowIndex}`}>
            {Array.from({ length: Math.max(visibleColumnCount, 3) }).map(
              (__, cellIndex) => (
                <td
                  key={`skeleton-${rowIndex}-${cellIndex}`}
                  className="px-4 py-3.5 sm:px-6"
                >
                  <div className="h-4 w-full max-w-[180px] animate-pulse rounded bg-bgGlass" />
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    );
  }

  if (rows.length === 0) {
    return (
      <tbody>
        <tr>
          <td
            colSpan={visibleColumnCount}
            className="px-6 py-12 text-center text-sm text-textSecondary"
          >
            {totalCount === 0
              ? "Belum ada data tersedia."
              : "Tidak ada data yang cocok dengan pencarian atau filter."}
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody className="divide-y divide-borderBase">
      {rows.map((row) => (
        <tr key={row.id} className="transition-colors hover:bg-bgGlass/60">
          {row.getVisibleCells().map((cell) => {
            const isRight =
              (
                cell.column.columnDef.meta as
                  | { align?: string }
                  | undefined
              )?.align === "right";
            return (
              <td
                key={cell.id}
                className={cn(
                  "px-4 py-3.5 align-middle sm:px-6",
                  isRight && "text-right",
                )}
              >
                <table.FlexRender cell={cell} />
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
}

export function MasterDataTable<TData extends RowData>({
  tabId,
  title,
  data,
  columns,
  loading,
  error,
  searchPlaceholder,
  facetFilters,
  enableDateFilter = false,
  serverTotal,
  onServerQueryChange,
  canCreate,
  onAdd,
  onRetry,
}: MasterDataTableProps<TData>) {
  const isServerMode = serverTotal !== undefined && Boolean(onServerQueryChange);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateRange, setDateRange] = useState<MasterDateRange>({
    from: "",
    to: "",
  });
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = globalFilter.trim();
      setDebouncedSearch((prev) => {
        if (prev === trimmed) return prev;
        setPagination((p) => (p.pageIndex === 0 ? p : { ...p, pageIndex: 0 }));
        return trimmed;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [globalFilter]);

  const handleColumnFiltersChange: typeof setColumnFilters = (updater) => {
    setColumnFilters(updater);
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
  };

  const handleDateRangeChange = (next: MasterDateRange) => {
    setDateRange(next);
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
  };

  useEffect(() => {
    if (!isServerMode || !onServerQueryChange) return;
    const picFilter = columnFilters.find((f) => f.id === "pic")?.value;
    const deptFilter = columnFilters.find((f) => f.id === "department")?.value;
    const activeSort = sorting[0];

    onServerQueryChange({
      page: pagination.pageIndex + 1,
      perPage: pagination.pageSize,
      search: debouncedSearch,
      picId: typeof picFilter === "string" ? picFilter : "",
      departmentId: typeof deptFilter === "string" ? deptFilter : "",
      dateFrom: dateRange.from,
      dateTo: dateRange.to,
      sortBy: activeSort?.id || "",
      sortDir: activeSort?.desc ? "desc" : "asc",
    });
  }, [
    columnFilters,
    dateRange.from,
    dateRange.to,
    debouncedSearch,
    isServerMode,
    onServerQueryChange,
    pagination.pageIndex,
    pagination.pageSize,
    sorting,
  ]);

  const tableData = useMemo(() => {
    if (isServerMode || !enableDateFilter) return data;
    return filterRecordsByDateRange(
      tabId,
      data as unknown as MasterRecord[],
      dateRange,
    ) as unknown as TData[];
  }, [data, dateRange, enableDateFilter, isServerMode, tabId]);

  const table = useTable({
    features: masterTableFeatures,
    data: tableData,
    columns,
    manualPagination: isServerMode,
    manualSorting: isServerMode,
    manualFiltering: isServerMode,
    rowCount: isServerMode ? serverTotal : undefined,
    state: {
      sorting,
      columnFilters,
      globalFilter: isServerMode ? "" : globalFilter,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: handleColumnFiltersChange,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    globalFilterFn: "includesString",
  });

  const displayCount = isServerMode ? (serverTotal ?? 0) : data.length;

  return (
    <div className="overflow-hidden rounded-xl border border-borderBase bg-bgSecondary shadow-sm">
      <div className="flex flex-col gap-3 border-b border-borderBase px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-textPrimary sm:text-lg">
            {title}
          </h2>
          <span className="rounded-md bg-bgGlass px-2 py-0.5 text-xs font-medium text-textSecondary">
            {displayCount}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            <Plus size={16} />
            Tambah Data
          </button>
        )}
      </div>

      <MasterDataToolbar
        table={table}
        globalFilter={globalFilter}
        onGlobalFilterChange={setGlobalFilter}
        searchPlaceholder={searchPlaceholder}
        facetFilters={facetFilters}
        enableDateFilter={enableDateFilter}
        dateRange={dateRange}
        onDateRangeChange={handleDateRangeChange}
      />

      {error ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <p className="text-sm text-red-500">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-borderBase px-4 py-2 text-xs font-medium text-textPrimary hover:bg-bgGlass"
          >
            Coba Lagi
          </button>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm text-textSecondary">
            <TableHeaderRow table={table} />
            <TableBodyRows
              table={table}
              loading={loading}
              totalCount={displayCount}
            />
          </table>
        </div>
      )}

      {!loading && !error && (
        <MasterDataPagination
          table={table}
          totalRawCount={displayCount}
          isServerMode={isServerMode}
        />
      )}
    </div>
  );
}
