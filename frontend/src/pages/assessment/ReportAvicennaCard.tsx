import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import {
  formatMonthLabel,
  formatReportDate,
  getAvicennaFavoritePoints,
  getAvicennaStats,
  type AvicennaMemberSummary,
} from "./assessmentTypes";

export type AvicennaDetailTabKey = "favorites" | "missing" | null;

export interface AvicennaFavoriteLogItem {
  category: string;
  date?: string;
  behavior?: string;
}

export interface AvicennaMissingDateItem {
  category: string;
  date: string;
}

const AW_PAGE_SIZE = 10;

function AvicennaDetailPager({
  page,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / AW_PAGE_SIZE));
  if (totalItems <= AW_PAGE_SIZE) return null;

  const startItem = page * AW_PAGE_SIZE + 1;
  const endItem = Math.min((page + 1) * AW_PAGE_SIZE, totalItems);

  return (
    <div className="flex items-center justify-between border-t border-borderBase bg-bgGlass/30 px-3 py-2 text-xs text-textSecondary">
      <span>
        Menampilkan <strong className="text-textPrimary">{startItem}</strong>–
        <strong className="text-textPrimary">{endItem}</strong> dari{" "}
        <strong className="text-textPrimary">{totalItems}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <span>
          Hal <strong className="text-textPrimary">{page + 1}</strong> /{" "}
          <strong className="text-textPrimary">{totalPages}</strong>
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, page - 1))}
          disabled={page === 0}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
          disabled={page >= totalPages - 1}
          aria-label="Halaman berikutnya"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-borderBase bg-bgPrimary text-textPrimary hover:bg-bgGlass disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function ReportAvicennaCard({
  categories,
  member,
  favoriteLogs,
  missingDates,
  selectedMonth,
  availableMonths,
  isLoading,
  activeDetailTab,
  onSelectDetailTab,
  onMonthChange,
}: {
  categories: string[];
  member?: AvicennaMemberSummary;
  favoriteLogs: AvicennaFavoriteLogItem[];
  missingDates: AvicennaMissingDateItem[];
  selectedMonth: string;
  availableMonths: string[];
  isLoading: boolean;
  activeDetailTab: AvicennaDetailTabKey;
  onSelectDetailTab: (tab: AvicennaDetailTabKey) => void;
  onMonthChange: (month: string) => void;
}) {
  const [page, setPage] = useState(0);

  const handleToggleTab = (tab: Exclude<AvicennaDetailTabKey, null>) => {
    setPage(0);
    onSelectDetailTab(activeDetailTab === tab ? null : tab);
  };

  const pagedFavorites = favoriteLogs.slice(
    page * AW_PAGE_SIZE,
    (page + 1) * AW_PAGE_SIZE,
  );
  const pagedMissing = missingDates.slice(
    page * AW_PAGE_SIZE,
    (page + 1) * AW_PAGE_SIZE,
  );

  return (
    <section className="mt-5 rounded-xl border border-borderBase bg-bgSecondary/50 p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderBase pb-3">
        <div>
          <h3 className="text-base font-bold text-textPrimary">
            Rincian Avicenna Way
          </h3>
          <p className="mt-0.5 text-xs text-textSecondary">
            Periode: {formatMonthLabel(selectedMonth)} · Klik pill untuk melihat
            log favorit atau tanggal belum diisi.
          </p>
        </div>
        <label className="report-no-print inline-flex items-center gap-2 text-xs text-textSecondary">
          <span>Filter Bulan:</span>
          <select
            value={selectedMonth}
            onChange={(event) => {
              setPage(0);
              onMonthChange(event.target.value);
            }}
            className="rounded-lg border border-borderBase bg-bgPrimary px-2.5 py-1.5 text-xs font-semibold text-textPrimary outline-none focus:border-indigo-500"
          >
            {availableMonths.map((month) => (
              <option key={month} value={month}>
                {formatMonthLabel(month)}
              </option>
            ))}
            <option value="all">Semua Bulan</option>
          </select>
          {isLoading && (
            <Loader2 size={14} className="animate-spin text-indigo-500" />
          )}
        </label>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-5">
        {categories.map((category) => {
          const stats = member
            ? getAvicennaStats(member.categories, category)
            : { entries: 0, favoritePoints: 0 };
          return (
            <div
              key={category}
              className="rounded-xl border border-borderBase bg-bgPrimary/60 p-3"
            >
              <div className="text-xs text-textSecondary">{category}</div>
              <div className="mt-1 text-lg font-bold">{stats.entries} log</div>
              <div className="text-xs text-purple-500">
                {getAvicennaFavoritePoints(stats)} favorit
              </div>
            </div>
          );
        })}
      </div>

      <div className="report-no-print mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleToggleTab("favorites")}
          aria-pressed={activeDetailTab === "favorites"}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
            activeDetailTab === "favorites"
              ? "border-purple-600 bg-purple-600 text-white shadow-sm"
              : "border-purple-500/25 bg-purple-500/[0.05] text-purple-700 hover:bg-purple-500/10 dark:text-purple-300"
          }`}
        >
          <span>Log yang Mendapat Favorit</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
              activeDetailTab === "favorites"
                ? "bg-white/20 text-white"
                : "bg-bgPrimary/80 text-textPrimary"
            }`}
          >
            {favoriteLogs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleToggleTab("missing")}
          aria-pressed={activeDetailTab === "missing"}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
            activeDetailTab === "missing"
              ? "border-red-600 bg-red-600 text-white shadow-sm"
              : "border-red-500/25 bg-red-500/[0.05] text-red-700 hover:bg-red-500/10 dark:text-red-400"
          }`}
        >
          <span>Tanggal Avicenna Way Belum Diisi</span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
              activeDetailTab === "missing"
                ? "bg-white/20 text-white"
                : "bg-bgPrimary/80 text-textPrimary"
            }`}
          >
            {missingDates.length}
          </span>
        </button>
      </div>

      {activeDetailTab === null ? (
        <div className="report-no-print mt-4 rounded-xl border border-dashed border-borderBase bg-bgPrimary/50 px-4 py-5 text-center text-xs text-textSecondary">
          Klik salah satu pill di atas untuk menampilkan log favorit atau
          tanggal yang belum diisi.
        </div>
      ) : activeDetailTab === "favorites" ? (
        <div className="report-no-print mt-4 overflow-hidden rounded-xl border border-borderBase bg-bgPrimary/60">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-bgGlass text-textSecondary">
                <tr>
                  <th className="px-3 py-2">Nilai</th>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Log yang mendapat favorit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {pagedFavorites.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-4 text-center text-textSecondary"
                    >
                      Belum ada log yang mendapat favorit.
                    </td>
                  </tr>
                ) : (
                  pagedFavorites.map((log, index) => (
                    <tr key={`${log.category}-${log.date}-${index}`}>
                      <td className="px-3 py-2 font-semibold">{log.category}</td>
                      <td className="px-3 py-2 text-textSecondary">
                        {formatReportDate(log.date)}
                      </td>
                      <td className="px-3 py-2">
                        {log.behavior || "Log favorit"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <AvicennaDetailPager
            page={page}
            totalItems={favoriteLogs.length}
            onPageChange={setPage}
          />
        </div>
      ) : (
        <div className="report-no-print mt-4 overflow-hidden rounded-xl border border-borderBase bg-bgPrimary/60">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-bgGlass text-textSecondary">
                <tr>
                  <th className="px-3 py-2">Nilai</th>
                  <th className="px-3 py-2">Tanggal belum diisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {pagedMissing.length === 0 ? (
                  <tr>
                    <td
                      colSpan={2}
                      className="px-3 py-4 text-center text-textSecondary"
                    >
                      Tidak ada tanggal yang belum diisi.
                    </td>
                  </tr>
                ) : (
                  pagedMissing.map((item, index) => (
                    <tr key={`${item.category}-${item.date}-${index}`}>
                      <td className="px-3 py-2 font-semibold">
                        {item.category}
                      </td>
                      <td className="px-3 py-2 text-red-500">
                        {formatReportDate(item.date)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <AvicennaDetailPager
            page={page}
            totalItems={missingDates.length}
            onPageChange={setPage}
          />
        </div>
      )}

      <div className="print-avicenna-slot" />
    </section>
  );
}
