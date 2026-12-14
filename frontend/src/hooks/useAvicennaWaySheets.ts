import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import {
  addRowToSheet,
  AI_COLUMN_NAME,
  AVICENNA_CATEGORIES,
  blankAvicennaSheet,
  DATE_COLUMN_NAME,
  filterSheetRows,
  getColumnIndex,
  getTodayIsoDate,
  groupRowsByDate,
  normalizeSheetResponse,
  removeRowFromSheet,
  resolveCategoryParam,
  sortRowItemsDescending,
  sortSheetDescending,
  summarizeFavorites,
  updateCellInSheet,
  type AvicennaWayAnalysis,
  type AvicennaWaySheet,
  type AvicennaWaySheetResponse,
} from "@/lib/avicennaWay";

export type SaveState = "idle" | "saving" | "saved" | "error";

function extractErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (typeof response?.data?.message === "string") {
      return response.data.message;
    }
  }
  return "Analisis AI gagal diproses.";
}

function useAvicennaWayPersistence(departmentId: string) {
  const [sheets, setSheets] = useState<Record<string, AvicennaWaySheet>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingSheetsRef = useRef<Record<string, AvicennaWaySheet>>({});
  const isMountedRef = useRef(true);
  const requestSuffix = departmentId
    ? `?department_id=${encodeURIComponent(departmentId)}`
    : "";

  const saveSheet = useCallback((sheetToSave: AvicennaWaySheet) => {
    delete pendingSheetsRef.current[sheetToSave.category];
    const dateIndex = getColumnIndex(sheetToSave.columns, DATE_COLUMN_NAME, 1);
    const sortedRows = sortRowItemsDescending(sheetToSave.rows, dateIndex);

    if (isMountedRef.current) {
      setSaveState("saving");
    }

    api
      .put(`/avicenna-way/${encodeURIComponent(sheetToSave.category)}${requestSuffix}`, {
        columns: sheetToSave.columns,
        rows: sortedRows.map((row) => row.cells),
      })
      .then(() => {
        if (isMountedRef.current) {
          setSaveState("saved");
        }
      })
      .catch(() => {
        if (isMountedRef.current) {
          setSaveState("error");
        }
      });
  }, [requestSuffix]);

  const flushPendingSaves = useCallback(() => {
    const entries = Object.entries(pendingSheetsRef.current);
    if (entries.length === 0) return;

    entries.forEach(([category, pendingSheet]) => {
      if (saveTimers.current[category]) {
        clearTimeout(saveTimers.current[category]);
        delete saveTimers.current[category];
      }
      saveSheet(pendingSheet);
    });
  }, [saveSheet]);

  useEffect(() => {
    isMountedRef.current = true;
    const timers = saveTimers.current;

    api
      .get<AvicennaWaySheetResponse[]>(`/avicenna-way${requestSuffix}`)
      .then(({ data }) => {
        if (!isMountedRef.current) return;
        const next: Record<string, AvicennaWaySheet> = {};
        AVICENNA_CATEGORIES.forEach((category) => {
          const found = data.find((item) => item.category === category);
          next[category] = found
            ? normalizeSheetResponse(found)
            : blankAvicennaSheet(category);
        });
        setSheets(next);
      })
      .catch(() => {
        if (isMountedRef.current) {
          setSaveState("error");
        }
      })
      .finally(() => {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
      });

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushPendingSaves();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      Object.values(timers).forEach(clearTimeout);
      flushPendingSaves();
    };
  }, [flushPendingSaves, requestSuffix]);

  const updateSheet = useCallback(
    (
      category: string,
      updater: (sheet: AvicennaWaySheet) => AvicennaWaySheet,
    ) => {
      setSheets((current) => {
        const nextSheet = updater(
          current[category] || blankAvicennaSheet(category),
        );
        pendingSheetsRef.current[category] = nextSheet;
        if (saveTimers.current[category]) {
          clearTimeout(saveTimers.current[category]);
        }
        saveTimers.current[category] = setTimeout(() => {
          delete saveTimers.current[category];
          saveSheet(nextSheet);
        }, 650);
        return { ...current, [category]: nextSheet };
      });
    },
    [saveSheet],
  );

  return { sheets, setSheets, isLoading, saveState, updateSheet };
}

export function useAvicennaWaySheets() {
  const [searchParams, setSearchParams] = useSearchParams();
  const departmentId = searchParams.get("department_id") || "";
  const { sheets, setSheets, isLoading, saveState, updateSheet } =
    useAvicennaWayPersistence(departmentId);
  const activeCategory = resolveCategoryParam(searchParams.get("tab"));
  const [pinnedRowDates, setPinnedRowDates] = useState<Record<string, string>>(
    {},
  );
  const [analyzingRowIds, setAnalyzingRowIds] = useState<
    Record<string, boolean>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const currentUser = useAuthStore((state) => state.user);
  const sheet = sheets[activeCategory] || blankAvicennaSheet(activeCategory);
  const isFiltered = searchQuery.trim() !== "" || dateFilter.trim() !== "";

  const setActiveCategory = useCallback(
    (category: string) => {
      const resolved = resolveCategoryParam(category);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("tab", resolved);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const visibleRows = useMemo(
    () => filterSheetRows(sheet.rows, sheet.columns, searchQuery, dateFilter),
    [sheet.rows, sheet.columns, searchQuery, dateFilter],
  );

  const dateGroups = useMemo(
    () => groupRowsByDate(visibleRows, sheet.columns, pinnedRowDates),
    [visibleRows, sheet.columns, pinnedRowDates],
  );

  const favoriteSummary = useMemo(
    () => summarizeFavorites(sheet.rows, sheet.columns),
    [sheet.rows, sheet.columns],
  );

  const unpinRowDate = (rowId: string) => {
    setPinnedRowDates((current) => {
      if (!(rowId in current)) return current;
      const next = { ...current };
      delete next[rowId];
      return next;
    });
  };

  const setCell = (rowId: string, columnIndex: number, value: string) => {
    updateSheet(activeCategory, (current) =>
      updateCellInSheet(current, rowId, columnIndex, value),
    );
  };

  const handleDateFocusStart = (rowId: string, currentDate: string) => {
    setPinnedRowDates((current) => ({ ...current, [rowId]: currentDate }));
  };

  const handleDateFocusEnd = (rowId: string) => {
    unpinRowDate(rowId);
    setSheets((current) => {
      const target = current[activeCategory];
      return target
        ? { ...current, [activeCategory]: sortSheetDescending(target) }
        : current;
    });
  };

  const addRow = (defaultDate = getTodayIsoDate()) => {
    if (searchQuery.trim() !== "") {
      setSearchQuery("");
    }
    if (dateFilter && dateFilter !== defaultDate) {
      setDateFilter("");
    }
    updateSheet(activeCategory, (current) =>
      addRowToSheet(current, currentUser?.name || "", defaultDate),
    );
  };

  const deleteRow = (rowId: string) => {
    unpinRowDate(rowId);
    updateSheet(activeCategory, (current) => removeRowFromSheet(current, rowId));
  };

  const clearAnalysis = (rowId: string) => {
    const aiColumnIndex = getColumnIndex(sheet.columns, AI_COLUMN_NAME, 7);
    setCell(rowId, aiColumnIndex, "");
  };

  const analyzeRow = async (rowId: string) => {
    const targetCategory = activeCategory;
    const targetSheet =
      sheets[targetCategory] || blankAvicennaSheet(targetCategory);
    const targetRow = targetSheet.rows.find((row) => row.id === rowId);
    if (!targetRow || analyzingRowIds[rowId]) return;

    const aiColumnIndex = getColumnIndex(
      targetSheet.columns,
      AI_COLUMN_NAME,
      7,
    );
    setActionError(null);
    setAnalyzingRowIds((current) => ({ ...current, [rowId]: true }));

    try {
      const { data } = await api.post<AvicennaWayAnalysis>(
        `/avicenna-way/${encodeURIComponent(targetCategory)}/analyze`,
        { row: targetRow.cells, active_category: targetCategory },
      );
      updateSheet(targetCategory, (current) =>
        updateCellInSheet(current, rowId, aiColumnIndex, JSON.stringify(data)),
      );
    } catch (error: unknown) {
      setActionError(extractErrorMessage(error));
    } finally {
      setAnalyzingRowIds((current) => {
        const next = { ...current };
        delete next[rowId];
        return next;
      });
    }
  };

  const dismissActionError = useCallback(() => setActionError(null), []);
  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setDateFilter("");
  }, []);

  return {
    sheets,
    activeCategory,
    setActiveCategory,
    isLoading,
    saveState,
    sheet,
    dateGroups,
    totalRowCount: sheet.rows.length,
    visibleRowCount: visibleRows.length,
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
  };
}
