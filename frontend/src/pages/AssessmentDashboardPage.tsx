import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { AssessmentDepartmentTab } from "./assessment/AssessmentDepartmentTab";
import { AssessmentIndividualTab } from "./assessment/AssessmentIndividualTab";
import { AssessmentReportTab } from "./assessment/AssessmentReportTab";
import { ReportPreviewErrorBoundary } from "./assessment/AssessmentSharedUi";
import { IndividualReportPreviewModal } from "./assessment/IndividualReportPreviewModal";
import {
  formatPoints,
  type AssessmentReportRow,
  type DepartmentAssessmentRow,
} from "./assessment/assessmentTypes";
import {
  useAssessmentData,
  type AssessmentTabKey,
} from "./assessment/useAssessmentData";

export default function AssessmentDashboardPage() {
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"points" | "achievement" | "jobs">(
    "points",
  );
  const [activeTab, setActiveTab] = useState<AssessmentTabKey>(
    searchParams.get("view") === "individual" ? "individual" : "department",
  );
  const [reportPreview, setReportPreview] = useState<{
    row: DepartmentAssessmentRow | AssessmentReportRow;
    scope: "department" | "individual";
  } | null>(null);

  const {
    summary,
    departmentRows,
    individualRows,
    individualDepartments,
    reportRows,
    avicennaCategories,
    avicennaMonth,
    setAvicennaMonth,
    availableAvicennaMonths,
    assessmentWeights,
    canEdit,
    isLoading,
    error,
    updateAssessmentNote,
    updateAssessmentWeight,
    updateBoardAccuracy,
  } = useAssessmentData(activeTab);

  const filteredIndividualRows = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const filtered = individualRows.filter((row) => {
      const matchesSearch =
        row.name.toLowerCase().includes(query) ||
        (row.email || "").toLowerCase().includes(query);
      const rowDepartmentName = row.department?.name || "Tanpa departemen";
      const matchesDepartment =
        departmentFilter === "all" || rowDepartmentName === departmentFilter;
      return matchesSearch && matchesDepartment;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "achievement") return b.achievement - a.achievement;
      if (sortBy === "jobs") return b.totalJobs - a.totalJobs;
      return b.achievedPoints - a.achievedPoints;
    });
  }, [departmentFilter, individualRows, searchQuery, sortBy]);

  const filteredDepartmentRows = useMemo(
    () =>
      departmentRows.filter((row) =>
        row.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [departmentRows, searchQuery],
  );

  const syncedPreviewRow = useMemo(() => {
    if (!reportPreview) return null;
    if (reportPreview.scope === "individual") {
      return (
        reportRows.find((row) => row.id === reportPreview.row.id) ||
        reportPreview.row
      );
    }
    return reportPreview.row;
  }, [reportPreview, reportRows]);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
      <div className="mx-auto max-w-[1920px] space-y-6">
        <section className="relative overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/10">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-3 flex items-center gap-2 text-indigo-100">
                <Sparkles size={18} />
                <span className="text-xs font-bold uppercase tracking-[0.2em]">
                  Performance Center
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">
                Dashboard Penilaian
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">
                Pantau kontribusi dan ketercapaian KPI pegawai serta departemen
                berdasarkan status pekerjaan dan bobot program kerja.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Pegawai</div>
                <div className="mt-1 text-2xl font-bold">{summary.employees}</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Pekerjaan</div>
                <div className="mt-1 text-2xl font-bold">{summary.jobs}</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Bobot Diraih</div>
                <div className="mt-1 text-2xl font-bold">
                  {formatPoints(summary.achievedPoints)}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Departemen</div>
                <div className="mt-1 text-2xl font-bold">
                  {summary.departments}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex w-full max-w-xl rounded-2xl border border-borderBase bg-bgSecondary p-1.5 shadow-sm">
          {(
            [
              [
                "department",
                "Penilaian Departemen",
                "Ringkasan performa per departemen",
              ],
              ["individual", "Penilaian Individual", "Performa setiap pegawai"],
              ["report", "Raport Penilaian", "Rapor KPI, waktu, dan budaya"],
            ] as const
          ).map(([value, label, description]) => (
            <button
              key={value}
              type="button"
              onClick={() => setActiveTab(value)}
              className={`flex-1 rounded-xl px-4 py-3 text-left transition ${activeTab === value ? "bg-indigo-600 text-white shadow-md" : "text-textSecondary hover:bg-bgGlass hover:text-textPrimary"}`}
            >
              <div className="text-sm font-bold">{label}</div>
              <div
                className={`mt-0.5 text-[11px] ${activeTab === value ? "text-indigo-100" : "text-textSecondary"}`}
              >
                {description}
              </div>
            </button>
          ))}
        </div>

        {activeTab === "individual" ? (
          <AssessmentIndividualTab
            filteredRows={filteredIndividualRows}
            departments={individualDepartments}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            departmentFilter={departmentFilter}
            onDepartmentFilterChange={setDepartmentFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            isLoading={isLoading}
            error={error}
            canEdit={canEdit}
            onUpdateNote={(userId, note) =>
              updateAssessmentNote("individual", userId, note)
            }
          />
        ) : activeTab === "report" ? (
          <AssessmentReportTab
            rows={reportRows}
            isLoading={isLoading}
            error={error}
            searchQuery={searchQuery}
            avicennaCategories={avicennaCategories}
            avicennaMonth={avicennaMonth}
            availableAvicennaMonths={availableAvicennaMonths}
            onAvicennaMonthChange={setAvicennaMonth}
            weights={assessmentWeights}
            canEdit={canEdit}
            onWeightsChange={updateAssessmentWeight}
            onPreview={(row) => setReportPreview({ row, scope: "individual" })}
          />
        ) : (
          <AssessmentDepartmentTab
            filteredDepartmentRows={filteredDepartmentRows}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isLoading={isLoading}
            error={error}
            canEdit={canEdit}
            onUpdateNote={(departmentId, note) =>
              updateAssessmentNote("department", departmentId, note)
            }
            onSelectDepartment={(departmentName) => {
              setActiveTab("individual");
              setDepartmentFilter(departmentName);
              setSearchQuery("");
            }}
          />
        )}

        {reportPreview && syncedPreviewRow && (
          <ReportPreviewErrorBoundary>
            <IndividualReportPreviewModal
              row={syncedPreviewRow}
              avicennaCategories={avicennaCategories}
              avicennaMonth={avicennaMonth}
              availableAvicennaMonths={availableAvicennaMonths}
              weights={assessmentWeights}
              canEdit={canEdit}
              scope={reportPreview.scope}
              onBoardAccuracyChange={updateBoardAccuracy}
              onClose={() => setReportPreview(null)}
            />
          </ReportPreviewErrorBoundary>
        )}
      </div>
    </div>
  );
}
