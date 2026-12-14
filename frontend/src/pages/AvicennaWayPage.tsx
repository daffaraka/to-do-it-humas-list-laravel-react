import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import ExcelJS from "exceljs";
import {
  AlertCircle,
  Building2,
  Check,
  Download,
  Loader2,
  Plus,
  Save,
  Search,
  X,
} from "lucide-react";
import { cachedGet } from "@/lib/api";
import {
  AVICENNA_CATEGORIES,
  getTodayIsoDate,
  type AvicennaWayDateGroup,
  type AvicennaWaySheet,
} from "@/lib/avicennaWay";
import { AvicennaWayTable } from "@/components/avicenna-way/AvicennaWayTable";
import { AvicennaWayFavoriteSummary } from "@/components/avicenna-way/AvicennaWayFavoriteSummary";
import {
  useAvicennaWaySheets,
  type SaveState,
} from "@/hooks/useAvicennaWaySheets";

const DEFAULT_OPEN_DATE_GROUPS = 3;

type DepartmentOption = {
  id: string;
  name: string;
  totalLogs?: number;
  totalFavorites?: number;
  discipline?: number;
  categoryStats?: Record<string, { logs: number; favorites: number }>;
  sheetCounts?: { category: string; logs: number; favorites: number }[];
};

function DepartmentChooser({
  departments,
  isLoading,
  onSelect,
}: {
  departments: DepartmentOption[];
  isLoading: boolean;
  onSelect: (departmentId: string) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto bg-bgPrimary p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <AvicennaWayBanner />
        <section className="rounded-2xl border border-borderBase bg-bgSecondary p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-500">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-textPrimary">
                Pilih Departemen
              </h2>
              <p className="mt-1 text-sm text-textSecondary">
                Pilih departemen terlebih dahulu untuk membuka pengisian Log
                Avicenna Way.
              </p>
            </div>
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-sm text-textSecondary">
              <Loader2 size={18} className="mr-2 animate-spin" /> Memuat departemen...
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {departments.map((department) => (
                <button
                  key={department.id}
                  type="button"
                  onClick={() => onSelect(department.id)}
                  className="group rounded-2xl border border-borderBase bg-gradient-to-br from-bgPrimary to-bgGlass/40 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-500/10"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-textPrimary">
                        {department.name}
                      </span>
                      <span className="text-xs font-bold text-indigo-500">
                        {(department.discipline ?? 0).toFixed(1)}% disiplin
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-5 gap-1.5">
                      {AVICENNA_CATEGORIES.map((category) => {
                        const stats = department.sheetCounts?.find(
                          (item) => item.category === category,
                        ) || department.categoryStats?.[category] || {
                          logs: 0,
                          favorites: 0,
                        };
                        return (
                          <div
                            key={category}
                            className="rounded-lg border border-borderBase bg-bgSecondary px-1.5 py-1.5 text-center"
                            title={`${category}: ${stats.logs} log, ${stats.favorites} favorit`}
                          >
                            <div className="truncate text-[9px] font-semibold text-textSecondary">
                              {category}
                            </div>
                            <div className="mt-1 text-xs font-bold text-textPrimary">
                              {stats.logs}
                            </div>
                            <div className="text-[9px] text-purple-500">
                              {stats.favorites} fav
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 flex gap-4 text-[11px] text-textSecondary">
                      <span>{department.totalLogs ?? 0} total log</span>
                      <span>{department.totalFavorites ?? 0} total favorit</span>
                    </div>
                  </div>
                </button>
              ))}
              {departments.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-textSecondary">
                  Belum ada departemen yang dapat dipilih.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

async function downloadAvicennaWorkbook(
  sheets: Record<string, AvicennaWaySheet>,
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TimePro";
  workbook.created = new Date();

  AVICENNA_CATEGORIES.forEach((category) => {
    const source = sheets[category];
    const columns = source?.columns || [];
    const worksheet = workbook.addWorksheet(category);
    worksheet.views = [{ state: "frozen", ySplit: 3 }];
    worksheet.mergeCells(1, 1, 1, columns.length);
    const title = worksheet.getCell(1, 1);
    title.value = `Avicenna Way - ${category}`;
    title.font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
    title.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" },
    };
    title.alignment = { vertical: "middle", horizontal: "left" };
    worksheet.getRow(1).height = 28;
    worksheet.mergeCells(2, 1, 2, columns.length);
    worksheet.getCell(2, 1).value = "Data penilaian perilaku Avicenna Way";
    worksheet.getCell(2, 1).font = {
      italic: true,
      color: { argb: "FF64748B" },
    };

    const header = worksheet.addRow(columns);
    header.height = 32;
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF6366F1" },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
    });

    (source?.rows || []).forEach((row) => {
      const exportCells = row.cells.map((value, index) => {
        if (columns[index] !== "Fasilitator") return value;
        const normalized = String(value || "").trim().toLowerCase();
        return ["true", "1", "ya", "yes", "✓", "✔"].includes(normalized)
          ? "✓"
          : normalized === "false" ||
              normalized === "0" ||
              normalized === "tidak" ||
              normalized === "no"
            ? ""
            : value;
      });
      const excelRow = worksheet.addRow(exportCells);
      excelRow.alignment = { vertical: "top", wrapText: true };
      excelRow.eachCell((cell) => {
        cell.border = {
          bottom: { style: "hair", color: { argb: "FFE2E8F0" } },
        };
      });
      if (excelRow.number % 2 === 0) {
        excelRow.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF8FAFC" },
          };
        });
      }
    });

    worksheet.autoFilter = {
      from: { row: 3, column: 1 },
      to: { row: Math.max(3, worksheet.rowCount), column: columns.length },
    };
    worksheet.columns.forEach((column, index) => {
      const longest = Math.max(
        columns[index]?.length || 0,
        ...(source?.rows || [])
          .map((row) => String(row.cells[index] || "").length)
          .slice(0, 100),
      );
      column.width = Math.min(45, Math.max(14, longest + 2));
    });
    const dateIndex = columns.indexOf("Tanggal");
    if (dateIndex >= 0) worksheet.getColumn(dateIndex + 1).width = 15;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Avicenna_Way_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}

function getSaveStatusMeta(saveState: SaveState) {
  if (saveState === "saving") {
    return {
      label: "Menyimpan...",
      tone: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300",
    };
  }
  if (saveState === "error") {
    return {
      label: "Gagal menyimpan",
      tone: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300",
    };
  }
  if (saveState === "saved") {
    return {
      label: "Tersimpan otomatis",
      tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    };
  }
  return {
    label: "Siap diedit",
    tone: "border-borderBase bg-bgPrimary text-textSecondary",
  };
}

function SaveStatusBadge({ saveState }: { saveState: SaveState }) {
  const { label, tone } = getSaveStatusMeta(saveState);
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${tone}`}
    >
      {saveState === "saving" ? (
        <Save size={14} className="animate-pulse" />
      ) : saveState === "error" ? (
        <AlertCircle size={14} />
      ) : (
        <Check size={14} />
      )}
      <span>{label}</span>
    </div>
  );
}

function AvicennaWayBanner() {
  return (
    <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 p-6 text-white shadow-xl sm:p-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-white/70">
            Dashboard Project
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">Avicenna Ways</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">
            Dokumentasikan perilaku, indikator, dan bukti penerapan nilai
            Avicenna secara kolaboratif.
          </p>
        </div>
      </div>
    </section>
  );
}

function useCollapsedDateGroups(
  category: string,
  groups: AvicennaWayDateGroup[],
  forceExpandAll: boolean,
) {
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>(
    {},
  );

  const isGroupCollapsed = (dateKey: string, groupIndex: number) => {
    if (forceExpandAll) return false;
    const key = `${category}:${dateKey}`;
    if (key in collapsedDates) {
      return Boolean(collapsedDates[key]);
    }
    return groupIndex >= DEFAULT_OPEN_DATE_GROUPS;
  };

  const toggleGroup = (dateKey: string, groupIndex: number) => {
    const key = `${category}:${dateKey}`;
    const currentlyCollapsed = isGroupCollapsed(dateKey, groupIndex);
    setCollapsedDates((current) => ({
      ...current,
      [key]: !currentlyCollapsed,
    }));
  };

  const expandGroup = (dateKey: string) => {
    const key = `${category}:${dateKey}`;
    setCollapsedDates((current) => ({ ...current, [key]: false }));
  };

  const expandAllGroups = () => {
    setCollapsedDates((current) => {
      const next = { ...current };
      groups.forEach((group) => {
        next[`${category}:${group.dateKey}`] = false;
      });
      return next;
    });
  };

  const resetGroupCollapse = () => {
    setCollapsedDates((current) => {
      const next = { ...current };
      const prefix = `${category}:`;
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) {
          delete next[key];
        }
      });
      return next;
    });
  };

  return {
    isGroupCollapsed,
    toggleGroup,
    expandGroup,
    expandAllGroups,
    resetGroupCollapse,
  };
}

function AvicennaWayCategoryTabs({
  activeCategory,
  onSelectCategory,
  action,
  withTopBorder = true,
}: {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  action?: ReactNode;
  withTopBorder?: boolean;
}) {
  return (
    <div
      className={`${withTopBorder ? "border-t border-borderBase" : ""} bg-bgGlass/50 px-3 pt-3`}
    >
      <div className="flex flex-col-reverse gap-2.5 md:flex-row md:items-end md:justify-between">
        <div
          className="flex gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Kategori Avicenna Way"
        >
          {AVICENNA_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              onClick={() => onSelectCategory(category)}
              className={`whitespace-nowrap rounded-t-xl border border-b-0 px-4 py-3 text-sm font-semibold transition ${
                activeCategory === category
                  ? "border-borderBase bg-bgSecondary text-indigo-500"
                  : "border-transparent text-textSecondary hover:bg-bgSecondary/60 hover:text-textPrimary"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        {action && (
          <div className="flex shrink-0 justify-end pb-1 md:pb-2">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}

function AvicennaWayFilterBar({
  searchQuery,
  onSearchChange,
  dateFilter,
  onDateFilterChange,
  isFiltered,
  onResetFilters,
  visibleRowCount,
  totalRowCount,
  groupCount,
  onExpandAll,
  onResetCollapse,
}: {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  isFiltered: boolean;
  onResetFilters: () => void;
  visibleRowCount: number;
  totalRowCount: number;
  groupCount: number;
  onExpandAll: () => void;
  onResetCollapse: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-borderBase bg-bgSecondary px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari nama, perilaku, atau catatan..."
            className="w-full rounded-lg border border-borderBase bg-bgPrimary py-2 pl-9 pr-8 text-sm text-textPrimary outline-none transition focus:border-indigo-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-textSecondary hover:text-textPrimary"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(event) => onDateFilterChange(event.target.value)}
            aria-label="Filter tanggal"
            className="rounded-lg border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary outline-none transition focus:border-indigo-400"
          />
          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg border border-borderBase px-2.5 py-2 text-xs font-semibold text-textSecondary transition hover:bg-bgGlass hover:text-textPrimary"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-textSecondary lg:justify-end">
        <span>
          {isFiltered
            ? `Menampilkan ${visibleRowCount} dari ${totalRowCount} baris`
            : `${totalRowCount} baris · ${groupCount} tanggal (${Math.min(DEFAULT_OPEN_DATE_GROUPS, groupCount)} terbaru terbuka)`}
        </span>
        {!isFiltered && groupCount > DEFAULT_OPEN_DATE_GROUPS && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExpandAll}
              className="rounded-md border border-borderBase px-2.5 py-1 font-semibold text-textPrimary transition hover:bg-bgGlass"
            >
              Buka semua
            </button>
            <button
              type="button"
              onClick={onResetCollapse}
              className="rounded-md border border-borderBase px-2.5 py-1 font-semibold text-textSecondary transition hover:bg-bgGlass hover:text-textPrimary"
            >
              Ringkas lama
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AvicennaWayPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const departmentId = searchParams.get("department_id") || "";
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [isDepartmentsLoading, setIsDepartmentsLoading] = useState(true);
  useEffect(() => {
    Promise.all([
      cachedGet<DepartmentOption[]>("/departments"),
      cachedGet<DepartmentOption[]>("/avicenna-way/department-summary?v=10"),
    ])
      .then(([departmentResponse, summaryResponse]) => {
        const summaries = Array.isArray(summaryResponse.data)
          ? summaryResponse.data
          : [];
        const summaryById = new Map(summaries.map((item) => [item.id, item]));
        const departmentData = Array.isArray(departmentResponse.data)
          ? departmentResponse.data
          : [];
        setDepartments(
          departmentData.map((department) => ({
            ...department,
            ...(summaryById.get(department.id) || {}),
          })),
        );
      })
      .finally(() => setIsDepartmentsLoading(false));
  }, []);

  const {
    activeCategory,
    sheets,
    setActiveCategory,
    isLoading,
    saveState,
    sheet,
    dateGroups,
    totalRowCount,
    visibleRowCount,
    searchQuery,
    setSearchQuery,
    dateFilter,
    setDateFilter,
    isFiltered,
    resetFilters,
    favoriteSummary,
    analyzingRowIds,
    actionError,
    dismissActionError,
    setCell,
    handleDateFocusStart,
    handleDateFocusEnd,
    addRow,
    deleteRow,
    clearAnalysis,
    analyzeRow,
  } = useAvicennaWaySheets();
  const selectedDepartment = departments.find((department) => department.id === departmentId);
  const {
    isGroupCollapsed,
    toggleGroup,
    expandGroup,
    expandAllGroups,
    resetGroupCollapse,
  } = useCollapsedDateGroups(activeCategory, dateGroups, isFiltered);
  const sheetSectionRef = useRef<HTMLElement>(null);

  const handleAddRow = (defaultDate = getTodayIsoDate()) => {
    expandGroup(defaultDate);
    addRow(defaultDate);
  };

  const handleAddTodayFromBottom = () => {
    handleAddRow(getTodayIsoDate());
    sheetSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  if (!departmentId) {
    return (
      <DepartmentChooser
        departments={departments}
        isLoading={isDepartmentsLoading}
        onSelect={(nextDepartmentId) => {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set("department_id", nextDepartmentId);
            next.delete("tab");
            return next;
          });
        }}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-bgPrimary p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1920px] space-y-5">
        <AvicennaWayBanner />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-textSecondary">
            <Building2 size={16} className="text-indigo-500" />
            Departemen: <span className="font-bold text-textPrimary">{selectedDepartment?.name || "Departemen terpilih"}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchParams((current) => {
                const next = new URLSearchParams(current);
                next.delete("department_id");
                next.delete("tab");
                return next;
              });
            }}
            className="rounded-lg border border-borderBase bg-bgSecondary px-3 py-1.5 text-xs font-semibold text-textSecondary transition hover:text-textPrimary"
          >
            Ganti Departemen
          </button>
        </div>

        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borderBase bg-bgSecondary/95 px-3.5 py-2.5 shadow-sm backdrop-blur-sm">
          <SaveStatusBadge saveState={saveState} />
          <button
            type="button"
            onClick={() => void downloadAvicennaWorkbook(sheets)}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400"
          >
            <Download size={16} /> Download Excel
          </button>
        </div>

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={dismissActionError}
              aria-label="Tutup pesan error"
              className="rounded-md p-1 transition hover:bg-red-500/20"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <section
          ref={sheetSectionRef}
          className="overflow-hidden rounded-2xl border border-borderBase bg-bgSecondary shadow-sm"
        >
          <AvicennaWayCategoryTabs
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            withTopBorder={false}
            action={
              <button
                type="button"
                onClick={() => handleAddRow()}
                disabled={isLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Plus size={16} /> Tambah baris (Hari ini)
              </button>
            }
          />

          <AvicennaWayFilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            dateFilter={dateFilter}
            onDateFilterChange={setDateFilter}
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            visibleRowCount={visibleRowCount}
            totalRowCount={totalRowCount}
            groupCount={dateGroups.length}
            onExpandAll={expandAllGroups}
            onResetCollapse={resetGroupCollapse}
          />

          <AvicennaWayTable
            sheet={sheet}
            groups={dateGroups}
            totalRowCount={totalRowCount}
            isLoading={isLoading}
            isFiltered={isFiltered}
            analyzingRowIds={analyzingRowIds}
            isGroupCollapsed={isGroupCollapsed}
            onToggleGroup={toggleGroup}
            onResetFilters={resetFilters}
            handlers={{
              onSetCell: setCell,
              onDateFocusStart: handleDateFocusStart,
              onDateFocusEnd: handleDateFocusEnd,
              onAddRow: handleAddRow,
              onAddTodayFromBottom: handleAddTodayFromBottom,
              onDeleteRow: deleteRow,
              onAnalyzeRow: analyzeRow,
              onClearAnalysis: clearAnalysis,
            }}
          />

          <AvicennaWayFavoriteSummary summary={favoriteSummary} />

          <AvicennaWayCategoryTabs
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />
        </section>

        <p className="text-xs text-textSecondary">
          Baris dikelompokkan dan diurutkan otomatis dari tanggal terbaru ke
          terlama. Perubahan disimpan otomatis sekitar 0,65 detik setelah
          selesai mengetik.
        </p>
      </div>
    </div>
  );
}
