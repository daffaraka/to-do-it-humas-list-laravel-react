import {
  normalizeDateOnly,
  type MasterBoardItem,
  type MasterDateRange,
  type MasterRecord,
  type MasterTabId,
  type MasterTaskItem,
} from "./masterDataTypes";

function rangeOverlaps(
  itemStart: string,
  itemEnd: string,
  filterFrom: string,
  filterTo: string,
): boolean {
  const effectiveStart = itemStart || itemEnd;
  const effectiveEnd = itemEnd || itemStart;
  if (!effectiveStart && !effectiveEnd) return false;

  if (filterFrom && effectiveEnd < filterFrom) return false;
  if (filterTo && effectiveStart > filterTo) return false;
  return true;
}

export function filterRecordsByDateRange(
  tabId: MasterTabId,
  records: MasterRecord[],
  dateRange: MasterDateRange,
): MasterRecord[] {
  const from = dateRange.from.trim();
  const to = dateRange.to.trim();
  if (!from && !to) return records;

  if (tabId === "boards") {
    return (records as MasterBoardItem[]).filter((board) => {
      const start = normalizeDateOnly(board.startDate || board.createdAt);
      const end = normalizeDateOnly(board.targetDate || board.startDate || board.createdAt);
      return rangeOverlaps(start, end, from, to);
    });
  }

  if (tabId === "tasks") {
    return (records as MasterTaskItem[]).filter((task) => {
      const start = normalizeDateOnly(
        task.requestDate || task.dueDate || task.createdAt,
      );
      const end = normalizeDateOnly(
        task.dueDate || task.endDate || task.requestDate || task.createdAt,
      );
      return rangeOverlaps(start, end, from, to);
    });
  }

  return records;
}
