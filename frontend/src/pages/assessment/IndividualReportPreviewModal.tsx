import { useEffect, useMemo, useState } from "react";
import { Loader2, Printer, X } from "lucide-react";
import { cachedGet } from "@/lib/api";
import { AccuracyStars, StatPill } from "./AssessmentSharedUi";
import {
  ReportAvicennaCard,
  type AvicennaDetailTabKey,
  type AvicennaFavoriteLogItem,
  type AvicennaMissingDateItem,
} from "./ReportAvicennaCard";
import {
  ReportTaskPillsTable,
  type ReportTaskSectionConfig,
  type ReportTaskTabKey,
} from "./ReportTaskPillsTable";
import {
  formatPoints,
  formatReportDate,
  getAchievement,
  getAvicennaStats,
  getBoardAccuracyPoints,
  getPerformanceDescription,
  type AssessmentReportDetailsResponse,
  type AssessmentReportRow,
  type AssessmentWeights,
  type AvicennaMemberSummary,
  type BoardAccuracyRatings,
  type DepartmentAssessmentRow,
  type DepartmentTaskDetail,
} from "./assessmentTypes";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function buildPrintableTaskSectionsHtml(sections: ReportTaskSectionConfig[]) {
  return sections
    .map((section) => {
      const groups = Array.from(
        section.items
          .reduce((map, task) => {
            const key = `${task.category}::${task.boardId || task.boardTitle}`;
            const group = map.get(key) || {
              wigTitle:
                task.category === "Program Kerja"
                  ? `Non WIG (Program Kerja) · ${task.boardTitle}`
                  : task.wigTitle,
              boardTitle: task.boardTitle,
              tasks: [] as DepartmentTaskDetail[],
            };
            group.tasks.push(task);
            map.set(key, group);
            return map;
          }, new Map<string, { wigTitle: string; boardTitle: string; tasks: DepartmentTaskDetail[] }>())
          .values(),
      );

      const cardsHtml =
        groups.length === 0
          ? `<div class="rounded-xl border border-borderBase px-3 py-4 text-center text-xs">Tidak ada pekerjaan.</div>`
          : groups
              .map((group) => {
                const rowsHtml = group.tasks
                  .map(
                    (task) => `<tr>
                      <td>${escapeHtml(task.boardTitle)}</td>
                      <td><strong>${escapeHtml(task.title)}</strong><div style="font-size:10px;color:#64748b">${task.occurrenceCount} occurrence · ${task.doneOccurrences} selesai</div></td>
                      <td>${escapeHtml(formatPoints(task.weight))}</td>
                      <td>${escapeHtml(task.status)}</td>
                      <td>${escapeHtml(task.duration)}</td>
                    </tr>`,
                  )
                  .join("");

                return `<div class="print-task-card">
                  <div>
                    <div><strong>${escapeHtml(group.wigTitle)}</strong></div>
                    <div style="font-size:11px;opacity:0.85">Board: ${escapeHtml(group.boardTitle)}</div>
                  </div>
                  <table>
                    <colgroup>
                      <col style="width:28%" />
                      <col style="width:39%" />
                      <col style="width:8%" />
                      <col style="width:9%" />
                      <col style="width:16%" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>Lead Measure / Board</th>
                        <th>Task</th>
                        <th>Bobot</th>
                        <th>Status</th>
                        <th>Waktu</th>
                      </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                  </table>
                </div>`;
              })
              .join("");

      return `<div class="print-task-section">
        <h4 class="print-task-heading">${escapeHtml(section.title)}</h4>
        ${cardsHtml}
      </div>`;
    })
    .join("");
}

function buildPrintableAvicennaTablesHtml(
  favoriteLogs: AvicennaFavoriteLogItem[],
  missingDates: AvicennaMissingDateItem[],
) {
  const favoritesRows =
    favoriteLogs.length === 0
      ? `<tr><td colspan="3" style="text-align:center">Belum ada log yang mendapat favorit.</td></tr>`
      : favoriteLogs
          .map(
            (log) => `<tr>
              <td><strong>${escapeHtml(log.category)}</strong></td>
              <td>${escapeHtml(formatReportDate(log.date))}</td>
              <td>${escapeHtml(log.behavior || "Log favorit")}</td>
            </tr>`,
          )
          .join("");

  const missingRows =
    missingDates.length === 0
      ? `<tr><td colspan="2" style="text-align:center">Tidak ada tanggal yang belum diisi.</td></tr>`
      : missingDates
          .map(
            (item) => `<tr>
              <td><strong>${escapeHtml(item.category)}</strong></td>
              <td style="color:#dc2626">${escapeHtml(formatReportDate(item.date))}</td>
            </tr>`,
          )
          .join("");

  return `<div class="print-task-section" style="margin-top:14px">
      <table>
        <thead><tr><th style="width:22%">Nilai</th><th style="width:18%">Tanggal</th><th>Log yang mendapat favorit</th></tr></thead>
        <tbody>${favoritesRows}</tbody>
      </table>
    </div>
    <div class="print-task-section" style="margin-top:14px">
      <h4 class="print-task-heading">Tanggal Avicenna Way Belum Diisi</h4>
      <table>
        <thead><tr><th style="width:30%">Nilai</th><th>Tanggal belum diisi</th></tr></thead>
        <tbody>${missingRows}</tbody>
      </table>
    </div>`;
}

function printReportDocument(
  name: string,
  sections: ReportTaskSectionConfig[],
  favoriteLogs: AvicennaFavoriteLogItem[],
  missingDates: AvicennaMissingDateItem[],
) {
  const report = document.querySelector(".department-report-print");
  if (!report) return;
  const printWindow = window.open("", "_blank", "width=1100,height=800");
  if (!printWindow) return;

  const clonedReport = report.cloneNode(true) as HTMLElement;
  clonedReport
    .querySelectorAll(".report-no-print")
    .forEach((element) => element.remove());
  const printSlot = clonedReport.querySelector(".print-rincian-slot");
  if (printSlot) {
    printSlot.innerHTML = `<div class="print-rincian-title" style="border-bottom:2px solid #4f46e5;padding-bottom:6px;font-size:14px;font-weight:700;color:#b45309">Rincian Nilai</div>${buildPrintableTaskSectionsHtml(sections)}`;
  }
  const avicennaSlot = clonedReport.querySelector(".print-avicenna-slot");
  if (avicennaSlot) {
    avicennaSlot.innerHTML = buildPrintableAvicennaTablesHtml(
      favoriteLogs,
      missingDates,
    );
  }

  printWindow.document.write(
    `<!doctype html><html><head><title>Raport Penilaian - ${name}</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Arial,sans-serif;font-size:12px}.department-report-print{width:100%;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;color:#111!important;box-shadow:none!important;border:0!important;border-radius:0!important}.overflow-x-auto{overflow:visible!important}table{width:100%!important;min-width:0!important;table-layout:fixed!important;border-collapse:collapse}th,td{color:#111!important;border-color:#d1d5db!important;overflow-wrap:anywhere;padding:6px 8px}section,article{break-inside:avoid;page-break-inside:avoid}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}</style></head><body></body></html>`,
  );

  const stylesheetLinks = Array.from(
    document.querySelectorAll('link[rel="stylesheet"]'),
  )
    .map(
      (link) =>
        `<link rel="stylesheet" href="${(link as HTMLLinkElement).href}">`,
    )
    .join("");
  printWindow.document.head.insertAdjacentHTML("beforeend", stylesheetLinks);
  printWindow.document.head.insertAdjacentHTML(
    "beforeend",
    `<style>@page{size:A4 portrait;margin:14mm 12mm}*{box-sizing:border-box}html,body{margin:0!important;padding:0!important;background:#fff!important;color:#111!important;font-family:Inter,Arial,sans-serif;font-size:11px;line-height:1.35}.department-report-print{width:100%!important;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;color:#111!important;box-shadow:none!important;border:0!important;border-radius:0!important}.department-report-print .overflow-x-auto{overflow:visible!important}.department-report-print table{width:100%!important;min-width:0!important;table-layout:fixed!important;border-collapse:collapse!important}.department-report-print th{background:#eef2ff!important;color:#374151!important;font-weight:700!important;text-align:left!important}.department-report-print th,.department-report-print td{color:#111!important;border-color:#d8dee9!important;overflow-wrap:anywhere!important;vertical-align:top!important;padding:7px 8px!important}.department-report-print tbody tr:nth-child(even){background:#fafbff!important}.department-report-print>header{padding:0 0 14px!important;margin-bottom:14px!important;border-bottom:2px solid #4f46e5!important}.department-report-print>header h2{font-size:24px!important;line-height:1.1!important}.department-report-print>section{margin-top:14px!important}.department-report-print section,.department-report-print article,.department-report-print tr{break-inside:avoid;page-break-inside:avoid}thead{display:table-header-group}tfoot{display:table-row-group}.report-no-print{display:none!important}</style>`,
  );
  printWindow.document.head.insertAdjacentHTML(
    "beforeend",
    `<style>.print-rincian-title{margin-top:20px!important;margin-bottom:12px!important}.print-task-section{margin-top:12px!important}.print-task-heading{font-size:14px!important;margin:0 0 7px!important;padding:0 2px!important}.print-task-card{margin-bottom:12px!important;border:1px solid #cbd5e1!important;border-radius:8px!important;overflow:hidden!important}.print-task-card>div:first-child{padding:8px 10px!important;font-size:12px!important;background:#eef2ff!important;color:#3730a3!important;border-bottom:1px solid #cbd5e1!important}.print-task-card table{font-size:10px!important}.print-task-card th,.print-task-card td{padding:6px 8px!important}.print-task-card svg{width:13px!important;height:13px!important}.department-report-print section.mt-6{margin-top:20px!important;border-top:2px solid #4f46e5!important;padding-top:10px!important}.department-report-print section.mt-6 h3{font-size:16px!important;margin:0 0 8px!important}</style>`,
  );
  printWindow.document.body.appendChild(clonedReport);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  printWindow.close();
}

function ReportSummaryTable({
  row,
  weights,
  completedBoardCount,
  punctualityScore,
  accuracyScore,
  avicennaScore,
  finalScore,
  performanceDescription,
}: {
  row: DepartmentAssessmentRow | AssessmentReportRow;
  weights: AssessmentWeights;
  completedBoardCount: number;
  punctualityScore: number;
  accuracyScore: number;
  avicennaScore: number;
  finalScore: number;
  performanceDescription: string;
}) {
  const totalWeight =
    weights.wig + weights.program + weights.punctuality + weights.accuracy + weights.avicenna;

  return (
    <section className="mt-5 rounded-xl border border-borderBase">
      <div className="border-b border-borderBase px-4 py-3 text-sm font-semibold text-amber-700">
        Ringkasan nilai
      </div>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-left text-xs">
          <colgroup>
            <col className="w-[38%]" />
            <col className="w-[14%]" />
            <col className="w-[20%]" />
            <col className="w-[28%]" />
          </colgroup>
          <thead className="bg-bgGlass text-textSecondary">
            <tr>
              <th className="px-4 py-2">Komponen</th>
              <th className="px-4 py-2">Bobot</th>
              <th className="px-4 py-2">Ketercapaian</th>
              <th className="px-4 py-2">Skor (0–100)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderBase">
            <tr>
              <td className="px-4 py-2 font-medium">
                WIG
              </td>
              <td className="px-4 py-2">{weights.wig}%</td>
              <td className="px-4 py-2">
                {((Math.min(100, row.wigAchievement) * weights.wig) / 100).toFixed(1)}%
              </td>
              <td className="px-4 py-2"><div className="flex items-center gap-2"><AccuracyStars value={Math.round(row.wigAchievement / 20)} disabled /><span>{row.wigAchievement.toFixed(1)}</span></div></td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-medium">Non WIG (Program Kerja)</td>
              <td className="px-4 py-2">{weights.program}%</td>
              <td className="px-4 py-2">
                {((Math.min(100, getAchievement(row.programAchievedPoints, row.programAllocatedPoints)) * weights.program) / 100).toFixed(1)}%
              </td>
              <td className="px-4 py-2"><div className="flex items-center gap-2"><AccuracyStars value={Math.round(getAchievement(row.programAchievedPoints, row.programAllocatedPoints) / 20)} disabled /><span>{getAchievement(row.programAchievedPoints, row.programAllocatedPoints).toFixed(1)}</span></div></td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-medium">Ketepatan Waktu</td>
              <td className="px-4 py-2">{weights.punctuality}%</td>
              <td className="px-4 py-2">
                {((Math.min(100, punctualityScore) * weights.punctuality) / 100).toFixed(1)}%
              </td>
              <td className="px-4 py-2"><div className="flex items-center gap-2"><AccuracyStars value={Math.round(punctualityScore / 20)} disabled /><span>{punctualityScore.toFixed(1)}</span></div></td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-medium">
                Ketelitian
              </td>
              <td className="px-4 py-2">{weights.accuracy}%</td>
              <td className="px-4 py-2">
                {((Math.min(100, accuracyScore) * weights.accuracy) / 100).toFixed(1)}%
              </td>
              <td className="px-4 py-2">
                <div className="flex items-center gap-2">
                  <AccuracyStars value={Math.round(accuracyScore / 20)} disabled />
                  <span>{accuracyScore.toFixed(1)}</span>
                </div>
              </td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-medium">Avicenna Way</td>
              <td className="px-4 py-2">{weights.avicenna}%</td>
              <td className="px-4 py-2">
                {((Math.min(100, avicennaScore) * weights.avicenna) / 100).toFixed(1)}%
              </td>
              <td className="px-4 py-2"><div className="flex items-center gap-2"><AccuracyStars value={Math.round(avicennaScore / 20)} disabled /><span>{avicennaScore.toFixed(1)}</span></div></td>
            </tr>
          </tbody>
          <tfoot className="bg-bgGlass">
            <tr>
              <td className="px-4 py-3 text-sm font-semibold uppercase">
                Nilai Akhir
              </td>
              <td className="px-4 py-3 text-sm font-semibold">{totalWeight}%</td>
              <td className="px-4 py-3 text-sm font-semibold">
                {finalScore.toFixed(1)}%
              </td>
              <td className="px-4 py-3 text-sm font-semibold">
                {finalScore.toFixed(1)} ·{" "}
                <span className="text-indigo-600">{performanceDescription}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

export function IndividualReportPreviewModal({
  row,
  avicennaCategories,
  avicennaMonth,
  availableAvicennaMonths,
  weights,
  canEdit,
  scope,
  onBoardAccuracyChange,
  onClose,
}: {
  row: DepartmentAssessmentRow | AssessmentReportRow;
  avicennaCategories: string[];
  avicennaMonth: string;
  availableAvicennaMonths: string[];
  weights: AssessmentWeights;
  canEdit: boolean;
  scope: "department" | "individual";
  onBoardAccuracyChange: (boardId: string, stars: number) => Promise<void>;
  onClose: () => void;
}) {
  const [activeTaskTab, setActiveTaskTab] = useState<ReportTaskTabKey | null>(
    null,
  );
  const [activeAwTab, setActiveAwTab] = useState<AvicennaDetailTabKey>(null);
  const [modalAwMonth, setModalAwMonth] = useState(avicennaMonth);
  const [details, setDetails] = useState<AssessmentReportDetailsResponse | null>(
    null,
  );
  const [localRatings, setLocalRatings] = useState<BoardAccuracyRatings>({});
  const [isDetailsLoading, setIsDetailsLoading] = useState(true);

  useEffect(() => {
    setActiveTaskTab(null);
    setActiveAwTab(null);
    setModalAwMonth(avicennaMonth);
  }, [avicennaMonth, row.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setIsDetailsLoading(true);
    const params = new URLSearchParams({
      scope,
      target_id: scope === "individual" ? row.id : row.name,
      month: modalAwMonth || "all",
    });

    cachedGet<AssessmentReportDetailsResponse>(
      `/assessment/report-details?${params.toString()}`,
      30_000,
    )
      .then((response) => {
        if (!active) return;
        setDetails(response.data);
        setLocalRatings(response.data?.boardAccuracyRatings || {});
      })
      .catch(() => {
        if (active) setDetails(null);
      })
      .finally(() => {
        if (active) setIsDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [modalAwMonth, row.id, row.name, scope]);

  const departmentTasks = useMemo<DepartmentTaskDetail[]>(
    () => details?.tasks || [],
    [details],
  );

  const {
    wigCompletedTasks,
    programCompletedTasks,
    wigUnfinishedTasks,
    programUnfinishedTasks,
    completedBoardIds,
    reportTotalJobs,
    reportDoneJobs,
    reportProgressJobs,
    unfinishedCount,
  } = useMemo(() => {
    const completed = departmentTasks.filter(
      (task) => task.status === "Selesai",
    );
    const unfinished = departmentTasks.filter(
      (task) => task.status !== "Selesai",
    );
    return {
      wigCompletedTasks: completed.filter((task) => task.category === "WIG"),
      programCompletedTasks: completed.filter(
        (task) => task.category === "Program Kerja",
      ),
      wigUnfinishedTasks: unfinished.filter((task) => task.category === "WIG"),
      programUnfinishedTasks: unfinished.filter(
        (task) => task.category === "Program Kerja",
      ),
      completedBoardIds: Array.from(
        new Set(completed.map((task) => task.boardId).filter(Boolean)),
      ),
      reportTotalJobs: departmentTasks.reduce(
        (sum, task) => sum + task.occurrenceCount,
        0,
      ),
      reportDoneJobs: completed.reduce(
        (sum, task) => sum + task.occurrenceCount,
        0,
      ),
      reportProgressJobs: departmentTasks
        .filter((task) => task.status === "Proses")
        .reduce((sum, task) => sum + task.occurrenceCount, 0),
      unfinishedCount: unfinished.reduce(
        (sum, task) => sum + task.occurrenceCount,
        0,
      ),
    };
  }, [departmentTasks]);

  const taskSections = useMemo<ReportTaskSectionConfig[]>(
    () => [
      {
        key: "wig-completed",
        title: "WIG - Pekerjaan Selesai",
        shortLabel: "WIG Selesai",
        items: wigCompletedTasks,
        isUnfinished: false,
      },
      {
        key: "program-completed",
        title: "Non WIG (Program Kerja) - Pekerjaan Selesai",
        shortLabel: "Non WIG (Program Kerja) Selesai",
        items: programCompletedTasks,
        isUnfinished: false,
      },
      {
        key: "wig-unfinished",
        title: "WIG - Pekerjaan Belum Selesai",
        shortLabel: "WIG Belum Selesai",
        items: wigUnfinishedTasks,
        isUnfinished: true,
      },
      {
        key: "program-unfinished",
        title: "Non WIG (Program Kerja) - Pekerjaan Belum Selesai",
        shortLabel: "Non WIG (Program Kerja) Belum Selesai",
        items: programUnfinishedTasks,
        isUnfinished: true,
      },
    ],
    [
      programCompletedTasks,
      programUnfinishedTasks,
      wigCompletedTasks,
      wigUnfinishedTasks,
    ],
  );

  const activeWeights = details?.weights || weights;
  const activeAwCategories = details?.avicenna?.categories || avicennaCategories;
  const activeAwMember: AvicennaMemberSummary | undefined =
    details?.avicenna?.member ?? undefined;
  const effectiveCanEdit = details?.canEdit ?? canEdit;

  const handleBoardAccuracyUpdate = (boardId: string, stars: number) => {
    setLocalRatings((prev) => ({ ...prev, [boardId]: stars }));
    void onBoardAccuracyChange(boardId, stars);
  };

  const favoriteLogs = useMemo<AvicennaFavoriteLogItem[]>(
    () =>
      activeAwCategories.flatMap((category) => {
        const stats = activeAwMember
          ? getAvicennaStats(activeAwMember.categories, category)
          : { entries: 0, favoritePoints: 0, logs: [] };
        return (stats.logs || [])
          .filter((log) => log.favorite)
          .map((log) => ({ category, ...log }));
      }),
    [activeAwCategories, activeAwMember],
  );

  const missingAvicennaDates = useMemo<AvicennaMissingDateItem[]>(
    () =>
      activeAwCategories.flatMap((category) => {
        const stats = activeAwMember
          ? getAvicennaStats(activeAwMember.categories, category)
          : { missingDates: [], missing_dates: [] };
        return (stats.missingDates || stats.missing_dates || []).map((date) => ({
          category,
          date,
        }));
      }),
    [activeAwCategories, activeAwMember],
  );

  const peopleCount = "people" in row ? row.people : 1;
  const punctualityScore = "punctuality" in row ? row.punctuality : 0;
  const avicennaScore = "avicennaScore" in row ? row.avicennaScore : 0;
  const accuracyScore =
    completedBoardIds.length > 0
      ? completedBoardIds.reduce(
          (sum, boardId) =>
            sum + getBoardAccuracyPoints(boardId, localRatings),
          0,
        ) / completedBoardIds.length
      : "accuracy" in row
        ? row.accuracy
        : 0;
  const finalScore =
    row.wigAchievement * (activeWeights.wig / 100) +
    getAchievement(row.programAchievedPoints, row.programAllocatedPoints) * (activeWeights.program / 100) +
    punctualityScore * (activeWeights.punctuality / 100) +
    accuracyScore * (activeWeights.accuracy / 100) +
    avicennaScore * (activeWeights.avicenna / 100);
  const performanceDescription = getPerformanceDescription(finalScore);

  return (
    <div
      className="department-report-overlay fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <style>{`@page { size: A4 portrait; margin: 12mm; } @media print { html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; } body * { visibility: hidden !important; } .department-report-overlay, .department-report-overlay * { visibility: visible !important; } .department-report-overlay { position: static !important; display: block !important; width: 100% !important; min-height: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; } .department-report-print { position: static !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; color: #111 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; } .department-report-print .overflow-x-auto { overflow: visible !important; } .department-report-print table { width: 100% !important; min-width: 0 !important; table-layout: fixed !important; border-collapse: collapse !important; } .department-report-print th, .department-report-print td { color: #111 !important; border-color: #d1d5db !important; overflow-wrap: anywhere !important; } .department-report-print section, .department-report-print article { break-inside: avoid; page-break-inside: avoid; } .department-report-print thead { display: table-header-group; } .department-report-print tr { break-inside: avoid; page-break-inside: avoid; } .report-no-print { display: none !important; } }`}</style>
      <div className="department-report-print mx-auto max-w-6xl rounded-2xl bg-bgPrimary p-6 text-textPrimary shadow-2xl">
        <div className="report-no-print mb-4 flex justify-end gap-2">
          <button
            onClick={() =>
              printReportDocument(
                row.name,
                taskSections,
                favoriteLogs,
                missingAvicennaDates,
              )
            }
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white"
          >
            <Printer size={15} /> Print
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-borderBase p-2 text-textSecondary"
            aria-label="Tutup"
          >
            <X size={17} />
          </button>
        </div>
        <header className="border-b border-borderBase pb-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500">
            Preview Raport Penilaian{" "}
            {scope === "department" ? "Departemen" : "Individu"}
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-bold">{row.name}</h2>
            <div className="text-right">
              <div className="text-xs font-semibold text-textSecondary">
                Nilai Akhir
              </div>
              <div className="text-2xl font-bold text-indigo-600">
                {finalScore.toFixed(1)}
                <span className="ml-1 text-sm font-normal text-textSecondary">
                  /100
                </span>
              </div>
              <div className="text-xs font-semibold text-textSecondary">
                {performanceDescription}
              </div>
            </div>
          </div>
          <p className="mt-1 text-sm text-textSecondary">
            {scope === "department"
              ? `${peopleCount} pegawai`
              : `${"department" in row ? row.department?.name || "Tanpa departemen" : "Tanpa departemen"}`}{" "}
            · Dicetak {formatReportDate(new Date().toISOString())}
          </p>
        </header>

        <ReportSummaryTable
          row={row}
          weights={activeWeights}
          completedBoardCount={completedBoardIds.length}
          punctualityScore={punctualityScore}
          accuracyScore={accuracyScore}
          avicennaScore={avicennaScore}
          finalScore={finalScore}
          performanceDescription={performanceDescription}
        />

        {isDetailsLoading ? (
          <div className="mt-6 flex items-center justify-center rounded-xl border border-borderBase bg-bgSecondary/40 py-10 text-xs text-textSecondary">
            <Loader2 size={16} className="mr-2 animate-spin" /> Memuat rincian
            pekerjaan &amp; Avicenna Way...
          </div>
        ) : (
          <>
            <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatPill
                label="Total pekerjaan"
                value={reportTotalJobs}
                tone="border-slate-500/20 bg-slate-500/5 text-slate-500"
              />
              <StatPill
                label="Selesai"
                value={reportDoneJobs}
                tone="border-emerald-500/20 bg-emerald-500/5 text-emerald-500"
              />
              <StatPill
                label="Dalam proses"
                value={reportProgressJobs}
                tone="border-amber-500/20 bg-amber-500/5 text-amber-500"
              />
              <StatPill
                label="Belum selesai"
                value={unfinishedCount}
                tone="border-red-500/20 bg-red-500/5 text-red-500"
              />
            </section>

            <ReportTaskPillsTable
              sections={taskSections}
              activeKey={activeTaskTab}
              onSelectKey={setActiveTaskTab}
              boardAccuracyRatings={localRatings}
              canEdit={effectiveCanEdit}
              onBoardAccuracyChange={handleBoardAccuracyUpdate}
            />
          </>
        )}
        <div className="print-rincian-slot" />

        <ReportAvicennaCard
          categories={activeAwCategories}
          member={activeAwMember}
          favoriteLogs={favoriteLogs}
          missingDates={missingAvicennaDates}
          selectedMonth={modalAwMonth}
          availableMonths={availableAvicennaMonths}
          isLoading={isDetailsLoading}
          activeDetailTab={activeAwTab}
          onSelectDetailTab={setActiveAwTab}
          onMonthChange={setModalAwMonth}
        />
      </div>
    </div>
  );
}
