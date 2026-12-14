import { useMemo, useState } from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
} from "lucide-react";
import { AccuracyStars } from "./AssessmentSharedUi";
import {
  formatPoints,
  getBoardAccuracyPoints,
  getBoardAccuracyStars,
  type BoardAccuracyRatings,
  type DepartmentTaskDetail,
} from "./assessmentTypes";

export type ReportTaskTabKey =
  | "wig-completed"
  | "program-completed"
  | "wig-unfinished"
  | "program-unfinished";

export interface ReportTaskSectionConfig {
  key: ReportTaskTabKey;
  title: string;
  shortLabel: string;
  items: DepartmentTaskDetail[];
  isUnfinished: boolean;
}

const reportTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns,
  sortFns,
});

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function CompletedBoardAccuracyBar({
  items,
  boardAccuracyRatings,
  canEdit,
  onBoardAccuracyChange,
}: {
  items: DepartmentTaskDetail[];
  boardAccuracyRatings: BoardAccuracyRatings;
  canEdit: boolean;
  onBoardAccuracyChange: (boardId: string, stars: number) => void;
}) {
  const uniqueBoards = useMemo(() => {
    const map = new Map<string, { boardId: string; boardTitle: string }>();
    items.forEach((task) => {
      if (task.boardId && !map.has(task.boardId)) {
        map.set(task.boardId, {
          boardId: task.boardId,
          boardTitle: task.boardTitle,
        });
      }
    });
    return Array.from(map.values());
  }, [items]);

  if (uniqueBoards.length === 0) return null;

  return (
    <div className="mb-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-3">
      <div className="mb-2 text-[11px] font-semibold text-textSecondary">
        Penilaian Ketelitian per Board Selesai ({uniqueBoards.length} board)
      </div>
      <div className="flex flex-wrap gap-2">
        {uniqueBoards.map((board) => (
          <div
            key={board.boardId}
            className="flex items-center gap-2 rounded-lg border border-borderBase bg-bgSecondary px-2.5 py-1.5 text-xs"
          >
            <span
              className="max-w-[200px] truncate font-medium text-textPrimary"
              title={board.boardTitle}
            >
              {board.boardTitle}
            </span>
            <AccuracyStars
              value={getBoardAccuracyStars(board.boardId, boardAccuracyRatings)}
              disabled={!canEdit}
              onChange={
                canEdit
                  ? (stars) => onBoardAccuracyChange(board.boardId, stars)
                  : undefined
              }
            />
            <span className="text-[11px] text-textSecondary">
              {getBoardAccuracyPoints(board.boardId, boardAccuracyRatings)} pt
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportTaskReactTable({
  section,
  boardAccuracyRatings,
  canEdit,
  onBoardAccuracyChange,
}: {
  section: ReportTaskSectionConfig;
  boardAccuracyRatings: BoardAccuracyRatings;
  canEdit: boolean;
  onBoardAccuracyChange: (boardId: string, stars: number) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const boardOptions = useMemo(
    () =>
      Array.from(new Set(section.items.map((item) => item.boardTitle))).sort(
        (a, b) => a.localeCompare(b),
      ),
    [section.items],
  );

  const columns = useMemo<
    ColumnDef<typeof reportTableFeatures, DepartmentTaskDetail, unknown>[]
  >(
    () => [
      {
        accessorKey: "boardTitle",
        id: "boardTitle",
        header: "WIG / Lead Measure / Board",
        filterFn: "equalsString",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-0">
              {item.category === "WIG" && (
                <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {item.wigTitle}
                </div>
              )}
              <div className="text-textSecondary">{item.boardTitle}</div>
            </div>
          );
        },
      },
      {
        accessorKey: "title",
        id: "title",
        header: "Task",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div>
              <div className="font-medium text-textPrimary">{item.title}</div>
              <div className="text-[10px] text-textSecondary">
                {item.occurrenceCount} occurrence · {item.doneOccurrences}{" "}
                selesai
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "weight",
        id: "weight",
        header: "Bobot",
        cell: ({ row }) => (
          <span className="text-textSecondary">
            {formatPoints(row.original.weight)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <span
            className={
              row.original.status === "Selesai"
                ? "font-medium text-emerald-600"
                : "font-medium text-amber-600"
            }
          >
            {row.original.status}
          </span>
        ),
      },
      {
        accessorKey: "duration",
        id: "duration",
        header: "Waktu",
        cell: ({ row }) => (
          <span className="text-textSecondary">{row.original.duration}</span>
        ),
      },
    ],
    [],
  );

  const table = useTable({
    features: reportTableFeatures,
    data: section.items,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
      );
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater);
      setPagination((prev) =>
        prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
      );
    },
    onPaginationChange: setPagination,
    globalFilterFn: "includesString",
  });

  const selectedBoard =
    (columnFilters.find((item) => item.id === "boardTitle")?.value as string) ||
    "";
  const rows = table.getRowModel().rows;
  const filteredCount = table.getRowCount();
  const pageCount = Math.max(table.getPageCount(), 1);
  const { pageIndex, pageSize } = table.state.pagination;
  const startItem = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, filteredCount);

  return (
    <div className="mt-4">
      {!section.isUnfinished && (
        <CompletedBoardAccuracyBar
          items={section.items}
          boardAccuracyRatings={boardAccuracyRatings}
          canEdit={canEdit}
          onBoardAccuracyChange={onBoardAccuracyChange}
        />
      )}

      <div className="overflow-hidden rounded-xl border border-borderBase bg-bgSecondary/30">
        <div className="flex flex-col gap-3 border-b border-borderBase bg-bgGlass/50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-textPrimary">
            {section.isUnfinished ? (
              <AlertCircle size={17} className="shrink-0 text-red-600" />
            ) : (
              <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
            )}
            <span>{section.title}</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-textSecondary"
              />
              <input
                value={globalFilter}
                onChange={(event) => table.setGlobalFilter(event.target.value)}
                placeholder="Cari task atau board..."
                className="w-full rounded-lg border border-borderBase bg-bgPrimary py-1.5 pl-8 pr-3 text-xs text-textPrimary outline-none focus:border-indigo-500 sm:w-52"
              />
            </div>
            <select
              value={selectedBoard}
              onChange={(event) => {
                const value = event.target.value;
                table.setColumnFilters(
                  value ? [{ id: "boardTitle", value }] : [],
                );
              }}
              aria-label="Filter Board"
              className="rounded-lg border border-borderBase bg-bgPrimary px-2.5 py-1.5 text-xs text-textPrimary outline-none focus:border-indigo-500 sm:max-w-[220px]"
            >
              <option value="">Semua Board ({boardOptions.length})</option>
              {boardOptions.map((board) => (
                <option key={board} value={board}>
                  {board}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[820px] w-full table-fixed text-left text-xs">
            <colgroup>
              <col className="w-[26%]" />
              <col className="w-[34%]" />
              <col className="w-[9%]" />
              <col className="w-[11%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead className="bg-bgGlass text-textSecondary">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th key={header.id} className="px-4 py-2.5 font-semibold">
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 hover:text-textPrimary"
                          >
                            <table.FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUp size={12} />
                            ) : sorted === "desc" ? (
                              <ArrowDown size={12} />
                            ) : (
                              <ArrowUpDown size={12} className="opacity-45" />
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
            <tbody className="divide-y divide-borderBase">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-textSecondary"
                  >
                    {section.items.length === 0
                      ? "Tidak ada pekerjaan pada kategori ini."
                      : "Tidak ada pekerjaan yang cocok dengan filter."}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-bgGlass/40">
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="break-words px-4 py-2.5">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-borderBase bg-bgGlass/30 px-4 py-2.5 text-xs text-textSecondary sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span>Baris:</span>
              <select
                value={pageSize}
                onChange={(event) =>
                  table.setPageSize(Number(event.target.value))
                }
                aria-label="Baris per halaman"
                className="rounded-md border border-borderBase bg-bgPrimary px-2 py-1 text-xs font-medium text-textPrimary outline-none focus:border-indigo-500"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <span>
              Menampilkan <strong className="text-textPrimary">{startItem}</strong>
              –<strong className="text-textPrimary">{endItem}</strong> dari{" "}
              <strong className="text-textPrimary">{filteredCount}</strong> task
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span>
              Hal <strong className="text-textPrimary">{pageIndex + 1}</strong> /{" "}
              <strong className="text-textPrimary">{pageCount}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
                aria-label="Halaman pertama"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Halaman sebelumnya"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Halaman berikutnya"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => table.setPageIndex(pageCount - 1)}
                disabled={!table.getCanNextPage()}
                aria-label="Halaman terakhir"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReportTaskPillsTable({
  sections,
  activeKey,
  onSelectKey,
  boardAccuracyRatings,
  canEdit,
  onBoardAccuracyChange,
}: {
  sections: ReportTaskSectionConfig[];
  activeKey: ReportTaskTabKey | null;
  onSelectKey: (key: ReportTaskTabKey | null) => void;
  boardAccuracyRatings: BoardAccuracyRatings;
  canEdit: boolean;
  onBoardAccuracyChange: (boardId: string, stars: number) => void;
}) {
  const activeSection = sections.find((section) => section.key === activeKey);
  const totalItems = sections.reduce(
    (sum, section) => sum + section.items.length,
    0,
  );

  return (
    <section className="report-no-print mt-6 rounded-xl border border-borderBase bg-bgSecondary/50 p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderBase pb-3">
        <div>
          <h3 className="text-base font-bold text-textPrimary">
            Rincian Pekerjaan (WIG &amp; Non WIG (Program Kerja))
          </h3>
          <p className="mt-0.5 text-xs text-textSecondary">
            Klik salah satu pill kategori untuk menampilkan tabel pekerjaan.
          </p>
        </div>
        <span className="rounded-md border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          {totalItems} total task
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {sections.map((section) => {
          const isActive = section.key === activeKey;
          const activeClass = section.isUnfinished
            ? "border-red-600 bg-red-600 text-white shadow-sm"
            : "border-indigo-600 bg-indigo-600 text-white shadow-sm";
          const idleClass = section.isUnfinished
            ? "border-red-500/25 bg-red-500/[0.05] text-red-700 hover:bg-red-500/10 dark:text-red-400"
            : "border-indigo-500/25 bg-indigo-500/[0.05] text-indigo-700 hover:bg-indigo-500/10 dark:text-indigo-300";

          return (
            <button
              key={section.key}
              type="button"
              onClick={() => onSelectKey(isActive ? null : section.key)}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${isActive ? activeClass : idleClass}`}
            >
              <span>{section.title}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${isActive ? "bg-white/20 text-white" : "bg-bgPrimary/80 text-textPrimary"}`}
              >
                {section.items.length}
              </span>
            </button>
          );
        })}
      </div>

      {!activeSection ? (
        <div className="mt-4 rounded-xl border border-dashed border-borderBase bg-bgPrimary/50 px-4 py-5 text-center text-xs text-textSecondary">
          Belum ada kategori yang dipilih. Klik pill di atas untuk melihat daftar
          pekerjaan.
        </div>
      ) : (
        <ReportTaskReactTable
          key={activeSection.key}
          section={activeSection}
          boardAccuracyRatings={boardAccuracyRatings}
          canEdit={canEdit}
          onBoardAccuracyChange={onBoardAccuracyChange}
        />
      )}
    </section>
  );
}
