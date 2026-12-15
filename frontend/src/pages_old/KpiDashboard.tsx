"use client";

import React, { useEffect, useState } from "react";
import { useKpiStore } from "../store/kpiStore";
import { useKanban } from "../store/kanbanStore";
import type { Kpi, Board } from "../types";
import { KpiSkeleton } from "../components/Skeleton";
import {
  Plus,
  Edit,
  Trash2,
  Calendar,
  Target,
  LayoutGrid,
  X,
  Briefcase,
  Filter,
  ChevronDown,
  Search,
  Flag,
  Info,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import { differenceInDays, startOfDay, format } from "date-fns";
import { id as dateFnsIdLocale } from "date-fns/locale";

import { useAuthStore } from "../store/authStore";
import { cachedGet } from "../lib/api";
import { useShallow } from "zustand/react/shallow";
import { ProgramKerjaBoard } from "../components/ProgramKerjaBoard";
import { KpiModal } from "../components/modal/KpiModal";
import { BoardModal } from "../components/modal/BoardModal";
import { KpiBoardCard } from "../components/KpiBoardCard";
import { DashboardFilter } from "../components/DashboardFilter";
interface KpiDashboardProps {
  viewType?: "all" | "me";
  initialDepartmentId?: string;
  onDepartmentChange?: (departmentId: string) => void;
}

import { formatWeight, getDaysRemaining } from "../lib/utils";

export const KpiDashboard: React.FC<KpiDashboardProps> = ({
  viewType = "me",
  initialDepartmentId = "all",
  onDepartmentChange,
}) => {
  const { kpis, fetchKpis, createKpi, updateKpi, deleteKpi, isLoading } =
    useKpiStore(
      useShallow((state) => ({
        kpis: state.kpis,
        fetchKpis: state.fetchKpis,
        createKpi: state.createKpi,
        updateKpi: state.updateKpi,
        deleteKpi: state.deleteKpi,
        isLoading: state.isLoading,
      })),
    );
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role?.name?.toLowerCase() === "admin";
  const { boards, fetchBoards, createBoard, deleteBoard, updateBoard, departments, fetchDepartments } = useKanban(
    useShallow((state) => ({
      boards: state.boards,
      fetchBoards: state.fetchBoards,
      createBoard: state.createBoard,
      deleteBoard: state.deleteBoard,
      updateBoard: state.updateBoard,
      departments: state.departments,
      fetchDepartments: state.fetchDepartments,
    })),
  );
  const navigate = useNavigate();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<Kpi | null>(null);
  const [activeTab, setActiveTab] = useState<"wig" | "program_kerja">("wig");

  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    targetDate: string;
    baselineValue?: number | string | null;
    targetValue?: number | string | null;
    measurementUnit?: string | null;
    bobot_kpi?: number | string;
  }>({
    title: "",
    description: "",
    targetDate: "",
    baselineValue: "",
    targetValue: "",
    measurementUnit: "%",
    bobot_kpi: 100,
  });

  // Board Modal state
  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [targetKpiIdForBoard, setTargetKpiIdForBoard] = useState<string | null>(
    null,
  );
  const [boardType, setBoardType] = useState<"kpi" | "non-kpi">("non-kpi");
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [boardTitle, setBoardTitle] = useState("");
  const [boardDesc, setBoardDesc] = useState("");
  const [boardStartDate, setBoardStartDate] = useState("");
  const [boardTargetDate, setBoardTargetDate] = useState("");
  const [boardKondisiAktual, setBoardKondisiAktual] = useState("");
  const [boardTargetAkhirTahun, setBoardTargetAkhirTahun] = useState("");
  const [boardOutputAkhir, setBoardOutputAkhir] = useState("");
  const [boardPrioritas, setBoardPrioritas] = useState("");
  const [boardBobot, setBoardBobot] = useState<number | string>("");

  const [isSubmittingKpi, setIsSubmittingKpi] = useState(false);
  const [isDeletingKpiId, setIsDeletingKpiId] = useState<string | null>(null);
  const [isSubmittingBoard, setIsSubmittingBoard] = useState(false);
  const [isDeletingBoardId, setIsDeletingBoardId] = useState<string | null>(null);
  const [kategoriProgramIdForBoard, setKategoriProgramIdForBoard] = useState<
    string | null
  >(null);
  const [kategoriPrograms, setKategoriPrograms] = useState<any[]>([]);
  const [isKpiDropdownOpen, setIsKpiDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filterDepartment, setFilterDepartment] = useState<string>(initialDepartmentId);
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);
  const [searchKpi, setSearchKpi] = useState("");
  const [collapsedKpis, setCollapsedKpis] = useState<Set<string>>(new Set());
  const [departmentAssessmentRows, setDepartmentAssessmentRows] = useState<any[]>([]);

  const [filterIndepDepartment, setFilterIndepDepartment] =
    useState<string>("all");
  const [isIndepDeptDropdownOpen, setIsIndepDeptDropdownOpen] = useState(false);
  const [filterIndepPic, setFilterIndepPic] = useState<string>("all");
  const [isIndepPicDropdownOpen, setIsIndepPicDropdownOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);

  const independentBoards = boards.filter(
    (board) => !board.kpiId && !board.kpi_id,
    // && (viewType === "me" ? board.userId === user?.id : true),
  );

  const uniqueIndepPics = React.useMemo(() => {
    const pics = new Set<string>();
    independentBoards.forEach((board) => {
      board.tasks?.forEach((t: any) => {
        if (typeof t.pic === "object" && t.pic) {
          pics.add((t.pic as any).name);
        } else if (typeof t.pic === "string") {
          const u = users.find((u) => u.id === t.pic);
          if (u && u.name) pics.add(u.name);
        } else if (t.pic_id) {
          const u = users.find((u) => u.id === t.pic_id);
          if (u && u.name) pics.add(u.name);
        }
      });
    });
    users.forEach((u) => {
      if (u.name) pics.add(u.name);
    });
    return Array.from(pics).sort();
  }, [independentBoards, users]);

  useEffect(() => {
    setFilterDepartment(initialDepartmentId);
  }, [initialDepartmentId]);

  const handleDepartmentChange = (departmentId: string) => {
    setFilterDepartment(departmentId);
    onDepartmentChange?.(departmentId);
  };

  useEffect(() => {
    setMounted(true);
    fetchKpis();
    fetchBoards();
    fetchDepartments();
    cachedGet<any[]>("/users")
      .then((res) => setUsers(res.data))
      .catch(console.error);
    cachedGet<any>("/assessment/departments")
      .then((res) => setDepartmentAssessmentRows(res.data?.departments || []))
      .catch(console.error);
    cachedGet<any[]>("/kategori-program-kerja")
      .then((res) => setKategoriPrograms(res.data))
      .catch(console.error);
  }, [fetchKpis, fetchBoards, fetchDepartments]);

  if (!mounted) return null;

  const handleOpenModal = (kpi?: Kpi) => {
    if (kpi) {
      setEditingKpi(kpi);
      setFormData({
        title: kpi.title,
        description: kpi.description || "",
        targetDate: kpi.targetDate
          ? new Date(kpi.targetDate).toISOString().split("T")[0]
          : "",
        baselineValue: kpi.baselineValue ?? "",
        targetValue: kpi.targetValue ?? "",
        measurementUnit: kpi.measurementUnit ?? "%",
        bobot_kpi: kpi.bobot_kpi ? Number(kpi.bobot_kpi) : 100,
      });
    } else {
      setEditingKpi(null);
      setFormData({
        title: "",
        description: "",
        targetDate: "",
        baselineValue: "",
        targetValue: "",
        measurementUnit: "%",
        bobot_kpi: 100,
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingKpi(true);
    try {
      if (editingKpi) {
        await updateKpi(editingKpi.id, formData);
      } else {
        await createKpi(formData);
      }
      setIsModalOpen(false);
      fetchKpis(); // refresh
    } finally {
      setIsSubmittingKpi(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus KPI ini?")) {
      setIsDeletingKpiId(id);
      try {
        await deleteKpi(id);
        fetchKpis(); // refresh
      } finally {
        setIsDeletingKpiId(null);
      }
    }
  };

  const handleDeleteBoard = async (
    e: React.MouseEvent,
    id: string | number,
  ) => {
    e.stopPropagation();
    if (window.confirm("Apakah Anda yakin ingin menghapus Board ini?")) {
      setIsDeletingBoardId(id.toString());
      try {
        await deleteBoard(id.toString());
        fetchKpis();
        fetchBoards();
      } finally {
        setIsDeletingBoardId(null);
      }
    }
  };

  const handleCreateBoardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardTitle.trim()) return;

    setIsSubmittingBoard(true);
    try {
      if (editingBoardId) {
        await updateBoard(editingBoardId, {
          title: boardTitle,
          description: boardDesc,
          kpiId: boardType === "kpi" ? targetKpiIdForBoard || undefined : null,
          startDate: boardStartDate || null,
          targetDate: boardTargetDate || null,
          kategoriProgramId: kategoriProgramIdForBoard || null,
          kondisiAktual: boardKondisiAktual || null,
          targetAkhirTahun: boardTargetAkhirTahun || null,
          outputAkhir: boardOutputAkhir || null,
          prioritas: boardPrioritas || null,
          bobotBoard: boardBobot || null,
        });
      } else {
        await createBoard(
          boardTitle,
          boardDesc,
          boardType === "kpi" ? targetKpiIdForBoard || undefined : undefined,
          boardStartDate || undefined,
          boardTargetDate || undefined,
          undefined,
          kategoriProgramIdForBoard || undefined,
          boardKondisiAktual || undefined,
          boardTargetAkhirTahun || undefined,
          boardOutputAkhir || undefined,
          boardPrioritas || undefined,
          boardBobot || undefined,
        );
      }
    } catch (error: any) {
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert("Gagal menyimpan Non WIG (Program Kerja).");
      }
      return;
    } finally {
      setIsSubmittingBoard(false);
    }

    setIsBoardModalOpen(false);
    setBoardTitle("");
    setBoardDesc("");
    setBoardStartDate("");
    setBoardTargetDate("");
    setBoardKondisiAktual("");
    setBoardTargetAkhirTahun("");
    setBoardOutputAkhir("");
    setBoardPrioritas("");
    setBoardBobot("");
    setKategoriProgramIdForBoard(null);
    setEditingBoardId(null);
    fetchKpis(); // Refresh to see the new board in the KPI
    fetchBoards();
  };

  const calculateProgress = (boards: Board[]) => {
    if (!boards || boards.length === 0) return 0;

    let totalTasks = 0;
    let doneTasks = 0;

    boards.forEach((board) => {
      const tasks = board.tasks || [];
      totalTasks += tasks.length;
      doneTasks += tasks.filter((t) => t.columnId === "done").length;
    });

    if (totalTasks === 0) return 0;
    return Math.round((doneTasks / totalTasks) * 100);
  };

  const calculateWeightedProgress = (boards: Board[]) => {
    let allocatedPoints = 0;
    let achievedPoints = 0;
    const priorityWeights: Record<string, number> = { low: 1, medium: 3, high: 5 };

    boards.forEach((board) => {
      const tasks = board.tasks || [];
      const totalPriorityWeight = tasks.reduce((sum, task: any) => {
        const priorityWeight = priorityWeights[String(task.priority || "low").toLowerCase()] || 1;
        return sum + priorityWeight * Math.max(1, Number(task.recurrenceCount || 1));
      }, 0);
      const boardWeight = Number(board.bobotBoard ?? 0);

      tasks.forEach((task: any) => {
        const priorityWeight = priorityWeights[String(task.priority || "low").toLowerCase()] || 1;
        const occurrenceCount = Math.max(1, Number(task.recurrenceCount || 1));
        const taskPoints = totalPriorityWeight > 0 && boardWeight > 0
          ? ((priorityWeight * occurrenceCount) / totalPriorityWeight) * boardWeight
          : priorityWeight * occurrenceCount;
        const statuses = task.recurrenceStatuses && typeof task.recurrenceStatuses === "object"
          ? Object.values(task.recurrenceStatuses)
          : [];
        const explicitDone = statuses.filter((entry: any) => (typeof entry === "object" ? entry.status : entry) === "done").length;
        const missingOccurrences = Math.max(0, occurrenceCount - statuses.length);
        const doneOccurrences = explicitDone + (task.columnId === "done" ? missingOccurrences : 0);

        allocatedPoints += taskPoints;
        achievedPoints += taskPoints * Math.min(1, doneOccurrences / occurrenceCount);
      });
    });

    return allocatedPoints > 0 ? Math.min(1, achievedPoints / allocatedPoints) : 0;
  };

  // const displayKpis =
  //   viewType === "me" ? kpis.filter((k) => k.userId === user?.id) : kpis;
  const displayKpis = kpis;

  if (isLoading && kpis.length === 0) return <KpiSkeleton />;

  return (
    <div className="flex-1 overflow-auto p-4 sm:p-6 bg-bgPrimary">
      <div className="mx-auto max-w-[1920px]">
      <DashboardFilter
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        filterDepartment={filterDepartment}
        setFilterDepartment={handleDepartmentChange}
        isDeptDropdownOpen={isDeptDropdownOpen}
        setIsDeptDropdownOpen={setIsDeptDropdownOpen}
        searchKpi={searchKpi}
        setSearchKpi={setSearchKpi}
        departments={departments}
      />

      {activeTab === "wig" && (
        <>
          <div className="space-y-8">
            {displayKpis
              .filter(
                (kpi) =>
                  filterDepartment === "all" ||
                  kpi.departmentId === filterDepartment,
              )
              .filter((kpi) => {
                if (!searchKpi.trim()) return true;
                const q = searchKpi.toLowerCase();
                if (kpi.title.toLowerCase().includes(q)) return true;
                if (kpi.description?.toLowerCase().includes(q)) return true;
                if (kpi.department?.name?.toLowerCase().includes(q))
                  return true;
                if (kpi.boards?.some((b) => b.title.toLowerCase().includes(q)))
                  return true;
                return false;
              })
              .map((kpi) => {
                const wigBoards = (kpi.boards || []).filter((board) => {
                  const boardDepartmentId = board.departmentId || board.department?.id;
                  if (!kpi.departmentId || boardDepartmentId === kpi.departmentId) return true;
                  return (board.tasks || []).some((task: any) => {
                    const picDepartmentId = task.pic?.departmentId || task.pic?.department?.id;
                    const hasRelatedCollaborator = (task.collaborators || []).some((collaborator: any) => (
                      collaborator.departmentId === kpi.departmentId || collaborator.department?.id === kpi.departmentId
                    ));
                    return picDepartmentId === kpi.departmentId || hasRelatedCollaborator;
                  });
                });
                const progress = calculateProgress(wigBoards);
                const canViewDetails = isAdmin || kpi.userId === user?.id;

                const bobotWig = Number(kpi.bobot_kpi ?? 100);
                const usedBobot = wigBoards.reduce(
                  (acc, board) => acc + Number(board.bobotBoard ?? 0),
                  0,
                );
                const sisaBobot = bobotWig - usedBobot;
                const leadMeasures = wigBoards.filter((board) => board.kpiId || board.kpi_id || board.isLeadMeasure);
                const totalWigTasks = wigBoards.reduce(
                  (total, board) => total + (board.tasks || []).length,
                  0,
                );
                const completedWigTasks = wigBoards.reduce(
                  (total, board) => total + (board.tasks || []).filter((task: any) => task.columnId === "done").length,
                  0,
                );
                const wigProgress = totalWigTasks > 0
                  ? Math.min(1, completedWigTasks / totalWigTasks)
                  : 0;
                const weightedWigProgress = calculateWeightedProgress(wigBoards);
                const assessmentDepartment = departmentAssessmentRows.find((row) => row.id === kpi.departmentId);
                const assessmentWig = assessmentDepartment?.wigBreakdown?.find((item: any) => item.id === kpi.id);
                const canonicalWigProgress = assessmentWig
                  ? Math.min(1, Math.max(0, Number(assessmentWig.progress || 0) / 100))
                  : weightedWigProgress;
                const achievedWigBobot = assessmentWig
                  ? Number(assessmentWig.achievedPoints || 0)
                  : wigBoards.reduce(
                      (total, board) => total + (Number(board.bobotBoard ?? 0) * calculateWeightedProgress([board])),
                      0,
                    );
                const completedLeadMeasures = leadMeasures.filter((board) => {
                  const assessmentBoard = assessmentWig?.boards?.find((item: any) => item.id === board.id);
                  const progress = assessmentBoard
                    ? Number(assessmentBoard.progress || 0)
                    : calculateWeightedProgress([board]) * 100;
                  return progress >= 100;
                }).length;
                const baselineValue = Number(kpi.baselineValue);
                const targetValue = Number(kpi.targetValue);
                const hasWigMeasure = Number.isFinite(baselineValue) && Number.isFinite(targetValue);
                const actualWigValue = hasWigMeasure
                  ? baselineValue + ((targetValue - baselineValue) * wigProgress)
                  : null;
                const isKpiExpanded = collapsedKpis.has(kpi.id);

                return (
                  <div
                    key={kpi.id}
                    className="relative mb-6 sm:mb-10 bg-bgPrimary rounded-2xl p-4 sm:p-6 shadow-sm border border-black/[0.03] dark:border-white/[0.03] hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="flex w-full flex-col gap-1">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
                            <Target size={20} />
                          </div>
                          <button
                            type="button"
                            onClick={() => setCollapsedKpis((current) => {
                              const next = new Set(current);
                              if (next.has(kpi.id)) next.delete(kpi.id);
                              else next.add(kpi.id);
                              return next;
                            })}
                            className="flex items-center gap-2 pr-24 text-left text-lg sm:text-xl md:text-xl font-bold text-textPrimary"
                            aria-expanded={isKpiExpanded}
                          >
                            WIG (Main Project) - {kpi.title}
                          </button>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-textSecondary pl-12">
                          <span className="flex items-center gap-1.5">
                            <Briefcase size={14} className="text-indigo-400" />{" "}
                            {kpi.department?.name || "Semua Departemen"}
                          </span>

                          {/* Info Description Tooltip moved here */}
                          {kpi.description && (
                            <div className="relative group flex items-center">
                              <button className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-gray-900 hover:bg-black text-white dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 transition-colors cursor-help">
                                <Info size={14} />
                                <span className="text-[11px] font-semibold tracking-wide">
                                  Target WIG
                                </span>
                              </button>

                              <div className="absolute left-0 sm:left-4 top-full mt-2 w-72 sm:w-80 p-3 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 text-sm rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                                {kpi.description}
                                <div className="absolute -top-1.5 left-6 w-3 h-3 bg-gray-900 dark:bg-gray-100 rotate-45"></div>
                              </div>
                            </div>
                          )}

                          <span className="flex items-center gap-1.5 flex-wrap">
                            <Calendar size={14} className="text-indigo-400" />{" "}
                            {kpi.targetDate ? (
                              <>
                                {new Date(kpi.targetDate).toLocaleDateString(
                                  "id-ID",
                                )}
                                {(() => {
                                  const r = getDaysRemaining(kpi.targetDate);
                                  return (
                                    <span
                                      className={`font-semibold text-[11px] px-1.5 py-0.5 rounded-md ${r.isOverdue ? "text-red-600 dark:text-red-400 bg-red-500/10" : "text-amber-600 dark:text-amber-500 bg-amber-500/10"}`}
                                    >
                                      ({r.text})
                                    </span>
                                  );
                                })()}
                              </>
                            ) : (
                              "-"
                            )}
                            <span className="flex items-center gap-1.5 ml-2">
                              <div className="flex items-center bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-md text-xs font-semibold border border-indigo-200 dark:border-indigo-800">
                                Bobot WIG: {formatWeight(bobotWig)} poin
                              </div>
                              <div
                                className={`flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${
                                  sisaBobot < 0
                                    ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                                    : "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                }`}
                              >
                                Sisa Bobot: {formatWeight(sisaBobot)} poin
                              </div>
                              <div className="flex items-center bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-md text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                                Bobot Tercapai: {formatWeight(achievedWigBobot)} poin
                              </div>
                            </span>
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2 pl-12">
                          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300">
                            Nilai Awal WIG: {kpi.baselineValue == null ? "-" : formatWeight(kpi.baselineValue)} → Target WIG: {kpi.targetValue == null ? "-" : formatWeight(kpi.targetValue)}{kpi.measurementUnit || ""}
                          </span>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                            Total Lead Measure: {leadMeasures.length}
                          </span>
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                            Lead Measure Selesai: {completedLeadMeasures}
                          </span>
                          {hasWigMeasure && (
                            <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-[11px] font-semibold text-purple-700 dark:border-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                              Progres Nilai WIG: {formatWeight(actualWigValue)}/{formatWeight(targetValue)}{kpi.measurementUnit || ""}
                            </span>
                          )}
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                            Penyelesaian Task WIG: {completedWigTasks}/{totalWigTasks} ({Math.round(canonicalWigProgress * 100)}%)
                          </span>
                        </div>
                        {isKpiExpanded && (kpi.baselineValue != null || kpi.targetValue != null || kpi.measurementUnit) && (
                          <div className="mt-3 w-full rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-textSecondary dark:border-indigo-900/40 dark:bg-indigo-900/20">
                            <div className="font-semibold text-indigo-700 dark:text-indigo-300">Ukuran WIG</div>
                            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                              <span>Nilai awal: <strong>{kpi.baselineValue == null ? "-" : formatWeight(kpi.baselineValue)}</strong></span>
                              <span>Target akhir: <strong>{kpi.targetValue == null ? "-" : formatWeight(kpi.targetValue)}</strong></span>
                              <span>Satuan: <strong>{kpi.measurementUnit || "-"}</strong></span>
                            </div>
                            {hasWigMeasure && (
                              <div className="mt-3">
                                <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
                                  <span className="font-semibold text-textPrimary">Estimasi nilai WIG</span>
                                  <strong className="text-purple-700 dark:text-purple-300">{formatWeight(actualWigValue)}/{formatWeight(targetValue)}{kpi.measurementUnit || ""}</strong>
                                </div>
                                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-purple-100 dark:bg-purple-950/50">
                                  <div className="h-full rounded-full bg-purple-500 transition-all" style={{ width: `${Math.max(0, Math.min(100, targetValue > 0 ? ((actualWigValue || 0) / targetValue) * 100 : 0))}%` }} />
                                </div>
                                <div className="mt-1 text-[11px] text-textSecondary">Dihitung dari nilai awal menuju target akhir berdasarkan progres task</div>
                                <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
                                  <span className="font-semibold text-textPrimary">Progres penyelesaian task WIG</span>
                                  <strong className="text-indigo-700 dark:text-indigo-300">{Math.round(canonicalWigProgress * 100)}/100%</strong>
                                </div>
                                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950/50">
                                  <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${Math.round(canonicalWigProgress * 100)}%` }} />
                                </div>
                                <div className="mt-1 text-[11px] text-textSecondary">Progress berdasarkan bobot board, prioritas, dan pengulangan task</div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {canViewDetails && (
                        <div className="absolute right-4 top-4 flex gap-2 sm:right-6 sm:top-6">
                          <button
                            onClick={() => handleOpenModal(kpi)}
                            className="p-2 text-textSecondary hover:text-indigo-500 hover:bg-indigo-500/10 rounded-xl transition-all"
                            title="Edit KPI"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(kpi.id)}
                            disabled={isDeletingKpiId === kpi.id}
                            className="p-2 text-textSecondary hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Hapus KPI"
                          >
                            {isDeletingKpiId === kpi.id ? (
                              <div className="w-4 h-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCollapsedKpis((current) => {
                              const next = new Set(current);
                              if (next.has(kpi.id)) next.delete(kpi.id);
                              else next.add(kpi.id);
                              return next;
                            })}
                            className="rounded-xl p-2 text-textSecondary transition-all hover:bg-indigo-500/10 hover:text-indigo-500"
                            title={isKpiExpanded ? "Tutup WIG" : "Buka WIG"}
                            aria-label={isKpiExpanded ? "Tutup WIG" : "Buka WIG"}
                            aria-expanded={isKpiExpanded}
                          >
                            <ChevronDown size={18} className={`transition-transform ${isKpiExpanded ? "rotate-180" : ""}`} />
                          </button>
                        </div>
                      )}
                    </div>

                    {isKpiExpanded && (
                      <>
                    {leadMeasures.length > 0 && (
                      <div className="mb-6 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-900/10">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-textPrimary">Scoreboard Lead Measure</h3>
                            <p className="text-xs text-textSecondary">Aktivitas penggerak WIG dari board yang ditandai sebagai Lead Measure.</p>
                          </div>
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{leadMeasures.length} aktivitas</span>
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                          {leadMeasures.map((board) => {
                            const actual = (board.tasks || []).filter((task: any) => task.columnId === "done").length;
                            const target = (board.tasks || []).length;
                            const taskAchievement = target > 0 ? Math.round((actual / target) * 100) : 0;
                            const assessmentBoard = assessmentWig?.boards?.find((item: any) => item.id === board.id);
                            const weightedAchievement = assessmentBoard
                              ? Math.round(Number(assessmentBoard.progress || 0))
                              : Math.round(calculateWeightedProgress([board]) * 100);
                            const bobot = Number(board.bobotBoard ?? 0);
                            const progressBobot = (bobot * weightedAchievement) / 100;
                            return (
                              <div key={board.id} className="rounded-xl border border-emerald-100 bg-white/80 p-3 dark:border-emerald-900/40 dark:bg-bgPrimary/60">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="truncate text-sm font-semibold text-textPrimary">{board.title}</div>
                                    <div className="mt-1 text-xs text-textSecondary">Target otomatis: {target} task</div>
                                    <div className="mt-1 text-xs text-textSecondary">Bobot: <strong className="text-textPrimary">{formatWeight(bobot)} poin</strong> · Progres bobot: <strong className="text-emerald-700 dark:text-emerald-300">{formatWeight(progressBobot)}/{formatWeight(bobot)} poin ({weightedAchievement}%)</strong></div>
                                  </div>
                                  <div className="whitespace-nowrap text-sm font-bold text-emerald-600">{actual}/{target}</div>
                                </div>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950/50">
                                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${weightedAchievement}%` }} />
                                </div>
                                <div className="mt-1 text-right text-[11px] text-textSecondary">Task selesai: {taskAchievement}% · Pencapaian bobot: {weightedAchievement}%</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Boards List */}
                    <div>
                      {/* {!canViewDetails ? (
                  <div
                    onClick={() => alert("Anda tidak berada di KPI ini")}
                    className="cursor-pointer bg-bgSecondary/50 border border-border/30 rounded-xl p-6 text-center text-textSecondary hover:bg-bgSecondary transition-colors"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <LayoutGrid size={18} className="opacity-50" />
                      <span className="font-medium text-sm">
                        {kpi.boards?.length || 0} Board(s) Terkunci
                      </span>
                    </div>
                  </div>
                ) : ( */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                        {/* Create Board Card */}
                        <div
                          onClick={() => {
                            setTargetKpiIdForBoard(kpi.id);
                            setBoardType("kpi");
                            setEditingBoardId(null);
                            setBoardTitle("");
                            setBoardDesc("");
                            setBoardStartDate("");
                            setBoardTargetDate("");
                            setBoardBobot("");
                            setIsBoardModalOpen(true);
                          }}
                          className="bg-bgSecondary rounded-xl p-4 sm:p-5 border border-border/50 shadow-sm hover:border-indigo-500/30 hover:bg-indigo-500/5 hover:shadow-md transition-all cursor-pointer group flex flex-col items-center justify-center min-h-[140px] sm:min-h-[160px]"
                        >
                          <div className="w-10 h-10 rounded-full bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-2 group-hover:scale-110 group-hover:bg-indigo-500 group-hover:text-white transition-all duration-300">
                            <Plus size={20} />
                          </div>
                          <span className="text-sm font-medium text-textSecondary group-hover:text-indigo-500 transition-colors text-center">
                            Tambah Board Project
                          </span>
                        </div>

                        {wigBoards.map((board) => {
                            const tasks = board.tasks || [];
                            const todoTasks = tasks.filter(
                              (t: any) => t.columnId === "new",
                            ).length;
                            const progressTasks = tasks.filter(
                              (t: any) => t.columnId === "progress",
                            ).length;
                            const doneTasks = tasks.filter(
                              (t: any) => t.columnId === "done",
                            ).length;

                            return (
                              <KpiBoardCard
                                key={board.id}
                                board={board}
                                user={user}
                                isAdmin={isAdmin}
                                kpiUserId={kpi.userId}
                                navigate={navigate}
                                onEdit={(board, e) => {
                                  e.stopPropagation();
                                  setEditingBoardId(board.id);
                                  setBoardTitle(board.title);
                                  setBoardDesc(board.description || "");
                                  setBoardStartDate(
                                    board.startDate
                                      ? new Date(board.startDate)
                                          .toISOString()
                                          .split("T")[0]
                                      : "",
                                  );
                                  setBoardTargetDate(
                                    board.targetDate
                                      ? new Date(board.targetDate)
                                          .toISOString()
                                          .split("T")[0]
                                      : "",
                                  );
                                  setBoardKondisiAktual(
                                    board.kondisiAktual || "",
                                  );
                                  setBoardTargetAkhirTahun(
                                    board.targetAkhirTahun || "",
                                  );
                                  setBoardOutputAkhir(board.outputAkhir || "");
                                  setBoardPrioritas(board.prioritas || "");
                                  setKategoriProgramIdForBoard(
                                    board.kategoriProgramId ||
                                      board.kategori_program_id ||
                                      null,
                                  );
                                  setTargetKpiIdForBoard(
                                    board.kpiId || board.kpi_id || null,
                                  );
                                  setBoardBobot(board.bobotBoard || "");
                                  setBoardType("kpi");
                                  setIsBoardModalOpen(true);
                                }}
                                onDelete={(boardId, e) =>
                                  handleDeleteBoard(e, boardId)
                                }
                                isDeleting={isDeletingBoardId === board.id}
                              />
                            );
                          })}
                      </div>
                    </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        </>
      )}

      {activeTab === "program_kerja" && (
        <ProgramKerjaBoard
          independentBoards={independentBoards}
          departments={departments}
          users={users}
          initialDepartmentId={initialDepartmentId}
          searchKpi={searchKpi}
          isAdmin={isAdmin}
          user={user}
          navigate={navigate}
          kategoriPrograms={kategoriPrograms}
          onEditBoard={(board: any) => {
            setEditingBoardId(board.id);
            setBoardTitle(board.title);
            setBoardDesc(board.description || "");
            setBoardStartDate(
              board.startDate
                ? new Date(board.startDate).toISOString().split("T")[0]
                : "",
            );
            setBoardTargetDate(
              board.targetDate
                ? new Date(board.targetDate).toISOString().split("T")[0]
                : "",
            );
            setBoardKondisiAktual(board.kondisiAktual || "");
            setBoardTargetAkhirTahun(board.targetAkhirTahun || "");
            setBoardOutputAkhir(board.outputAkhir || "");
            setBoardPrioritas(board.prioritas || "");
            setKategoriProgramIdForBoard(
              board.kategoriProgramId || board.kategori_program_id || null,
            );
            setTargetKpiIdForBoard(null);
            setBoardBobot(board.bobotBoard || "");
            setBoardType("non-kpi");
            setIsBoardModalOpen(true);
          }}
          onDeleteBoard={(e: any, id: any) => handleDeleteBoard(e, id)}
          onCreateBoard={() => {
            setTargetKpiIdForBoard("");
            setBoardType("non-kpi");
            setEditingBoardId(null);
            setBoardTitle("");
            setBoardDesc("");
            setBoardStartDate("");
            setBoardTargetDate("");
            setBoardKondisiAktual("");
            setBoardTargetAkhirTahun("");
            setBoardOutputAkhir("");
            setBoardPrioritas("");
            setBoardBobot("");
            setKategoriProgramIdForBoard(null);
            setIsBoardModalOpen(true);
          }}
          isDeletingBoardId={isDeletingBoardId}
        />
      )}

      {displayKpis.length === 0 &&
        independentBoards.length === 0 &&
        !isLoading && (
          <div className="text-center py-20 bg-gradient-to-br from-bgSecondary to-bgPrimary rounded-3xl shadow-sm border border-black/[0.02] dark:border-white/[0.02]">
            <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Target size={32} className="text-indigo-500" />
            </div>
            <h3 className="text-xl font-bold text-textPrimary mb-3">
              Belum ada KPI
            </h3>
            <p className="text-textSecondary max-w-md mx-auto mb-8">
              Mulai dengan membuat Key Performance Indicator (KPI) pertama Anda
              untuk memantau progress seluruh proyek.
            </p>
            <button
              onClick={() => handleOpenModal()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl text-sm font-medium transition-all mx-auto flex items-center gap-2 shadow-lg shadow-indigo-500/25"
            >
              <Plus size={18} />
              Buat KPI Sekarang
            </button>
          </div>
        )}

      <KpiModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingKpi={editingKpi}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isSubmitting={isSubmittingKpi}
      />

      {/* Create Board Modal */}
      <BoardModal
        isOpen={isBoardModalOpen}
        onClose={() => {
          setIsBoardModalOpen(false);
          setBoardTitle("");
          setBoardDesc("");
          setBoardStartDate("");
          setBoardTargetDate("");
          setEditingBoardId(null);
        }}
        editingBoardId={editingBoardId}
        boardType={boardType}
        setBoardType={setBoardType}
        targetKpiIdForBoard={targetKpiIdForBoard}
        setTargetKpiIdForBoard={setTargetKpiIdForBoard}
        isKpiDropdownOpen={isKpiDropdownOpen}
        setIsKpiDropdownOpen={setIsKpiDropdownOpen}
        kpis={kpis}
        boardTitle={boardTitle}
        setBoardTitle={setBoardTitle}
        boardDesc={boardDesc}
        setBoardDesc={setBoardDesc}
        boardStartDate={boardStartDate}
        setBoardStartDate={setBoardStartDate}
        boardTargetDate={boardTargetDate}
        setBoardTargetDate={setBoardTargetDate}
        kategoriPrograms={kategoriPrograms}
        kategoriProgramIdForBoard={kategoriProgramIdForBoard}
        setKategoriProgramIdForBoard={setKategoriProgramIdForBoard}
        boardKondisiAktual={boardKondisiAktual}
        setBoardKondisiAktual={setBoardKondisiAktual}
        boardTargetAkhirTahun={boardTargetAkhirTahun}
        setBoardTargetAkhirTahun={setBoardTargetAkhirTahun}
        boardOutputAkhir={boardOutputAkhir}
        setBoardOutputAkhir={setBoardOutputAkhir}
        boardPrioritas={boardPrioritas}
        setBoardPrioritas={setBoardPrioritas}
        boardBobot={boardBobot}
        setBoardBobot={setBoardBobot}
        onSubmit={handleCreateBoardSubmit}
        isSubmitting={isSubmittingBoard}
      />
      </div>
    </div>
  );
};
