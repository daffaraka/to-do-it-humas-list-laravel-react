import type { ReactTable, RowData } from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import type { MasterTableFeatures } from "./masterDataTypes";

interface MasterDataPaginationProps<TData extends RowData> {
  table: ReactTable<MasterTableFeatures, TData>;
  totalRawCount: number;
  isServerMode?: boolean;
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function MasterDataPagination<TData extends RowData>({
  table,
  totalRawCount,
  isServerMode = false,
}: MasterDataPaginationProps<TData>) {
  const { pageIndex, pageSize } = table.state.pagination;
  const filteredCount = table.getRowCount();
  const pageCount = Math.max(table.getPageCount(), 1);
  const startItem = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const endItem = Math.min((pageIndex + 1) * pageSize, filteredCount);

  return (
    <div className="flex flex-col gap-3 border-t border-borderBase px-4 py-3 text-xs text-textSecondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span>Baris:</span>
          <select
            value={pageSize}
            onChange={(event) => table.setPageSize(Number(event.target.value))}
            aria-label="Jumlah baris per halaman"
            className="rounded-lg border border-borderBase bg-bgPrimary px-2.5 py-1.5 text-xs font-medium text-textPrimary focus:border-indigo-500 focus:outline-none"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <span>
          Menampilkan <strong className="text-textPrimary">{startItem}</strong>
          –<strong className="text-textPrimary">{endItem}</strong> dari{" "}
          <strong className="text-textPrimary">{filteredCount}</strong> data
          {!isServerMode &&
            filteredCount !== totalRawCount &&
            ` (total ${totalRawCount})`}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <span>
          Halaman <strong className="text-textPrimary">{pageIndex + 1}</strong>{" "}
          dari <strong className="text-textPrimary">{pageCount}</strong>
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            aria-label="Halaman pertama"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borderBase bg-bgPrimary text-textPrimary transition-colors hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronsLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Halaman sebelumnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borderBase bg-bgPrimary text-textPrimary transition-colors hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Halaman berikutnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borderBase bg-bgPrimary text-textPrimary transition-colors hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => table.setPageIndex(pageCount - 1)}
            disabled={!table.getCanNextPage()}
            aria-label="Halaman terakhir"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-borderBase bg-bgPrimary text-textPrimary transition-colors hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronsRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
