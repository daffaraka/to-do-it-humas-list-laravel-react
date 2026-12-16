"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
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
  Briefcase,
  ChevronDown,
  SearchX,
  RotateCcw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "../store/authStore";
import { cachedGet } from "../lib/api";
import { parseApiError } from "../lib/apiError";
import { useShallow } from "zustand/react/shallow";
import { ProgramKerjaBoard } from "../components/ProgramKerjaBoard";
import { KpiModal } from "../components/modal/KpiModal";
import { BoardModal } from "../components/modal/BoardModal";
import { KpiBoardCard } from "../components/KpiBoardCard";
import { DashboardFilter } from "../components/DashboardFilter";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { InfoPopover } from "../components/common/InfoPopover";
interface KpiDashboardProps {
  viewType?: "all" | "me";
  initialDepartmentId?: string;
  onDepartmentChange?: (departmentId: string) => void;
}

import { formatWeight, getDaysRemaining } from "../lib/utils";

const EXPANDED_KPIS_STORAGE_KEY = "kpi_expanded_ids";

function loadExpandedKpiIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.sessionStorage.getItem(EXPANDED_KPIS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveExpandedKpiIds(ids: Set<string>): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(EXPANDED_KPIS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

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
  const [confirmTarget, setConfirmTarget] = useState<{
    type: "kpi" | "board";
    id: string;
    title: string;
    impactNote?: string;
  } | null>(null);
  const [kategoriProgramIdForBoard, setKategoriProgramIdForBoard] = useState<
    string | null
  >(null);
  const [kategoriPrograms, setKategoriPrograms] = useState<any[]>([]);
  const [isKpiDropdownOpen, setIsKpiDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filterDepartment, setFilterDepartment] = useState<string>(initialDepartmentId);
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);
  const [searchKpi, setSearchKpi] = useState("");
  const [collapsedKpis, setCollapsedKpis] = useState<Set<string>>(() => loadExpandedKpiIds());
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
        toast.success("Perubahan WIG/KPI berhasil disimpan.");
      } else {
        await createKpi(formData);
        toast.success("WIG/KPI baru berhasil dibuat.");
      }
      setIsModalOpen(false);
      fetchKpis(); // refresh
    } catch (error) {
      toast.error(parseApiError(error, "Gagal menyimpan WIG/KPI.").message);
    } finally {
      setIsSubmittingKpi(false);
    }
  };

  const toggleKpiExpand = (kpiId: string) => {
    const normalizedId = String(kpiId);
    setCollapsedKpis((current) => {
      const next = new Set(current);
      if (next.has(normalizedId)) next.delete(normalizedId);
      else next.add(normalizedId);
      saveExpandedKpiIds(next);
      return next;
    });
  };

  const ensureKpiExpanded = (kpiId: string) => {
    const normalizedId = String(kpiId);
    setCollapsedKpis((current) => {
      if (current.has(normalizedId)) return current;
      const next = new Set(current);
      next.add(normalizedId);
      saveExpandedKpiIds(next);
      return next;
    });
  };

  const handleRequestDeleteKpi = (kpi: Kpi) => {
    const boardCount = (kpi.boards || []).length;
    setConfirmTarget({
      type: "kpi",
      id: kpi.id,
      title: kpi.title,
      impactNote:
        boardCount > 0
          ? `WIG ini memiliki ${boardCount} board project terkait yang juga akan terpengaruh.`
          : "Data WIG yang dihapus tidak dapat dikembalikan.",
    });
  };

  const handleRequestDeleteBoard = (e: React.MouseEvent, board: any) => {
    e.stopPropagation();
    const taskCount = (board.tasks || []).length;
    setConfirmTarget({
      type: "board",
      id: String(board.id),
      title: board.title || "Board Project",
      impactNote:
        taskCount > 0
          ? `Board ini berisi ${taskCount} pekerjaan (task) yang akan ikut terhapus.`
          : "Board yang dihapus tidak dapat dikembalikan.",
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    if (confirmTarget.type === "kpi") {
      setIsDeletingKpiId(confirmTarget.id);
      try {
        await deleteKpi(confirmTarget.id);
        toast.success(`WIG "${confirmTarget.title}" berhasil dihapus.`);
        setConfirmTarget(null);
        fetchKpis();
      } catch (error) {
        toast.error(parseApiError(error, "Gagal menghapus WIG/KPI.").message);
      } finally {
        setIsDeletingKpiId(null);
      }
      return;
    }

    setIsDeletingBoardId(confirmTarget.id);
    try {
      await deleteBoard(confirmTarget.id);
      toast.success(`Board "${confirmTarget.title}" berhasil dihapus.`);
      setConfirmTarget(null);
      fetchKpis();
      fetchBoards();
    } catch (error) {
      toast.error(parseApiError(error, "Gagal menghapus Board.").message);
    } finally {
      setIsDeletingBoardId(null);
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
        toast.success("Board berhasil diperbarui.");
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
        toast.success("Board baru berhasil dibuat.");
      }
    } catch (error) {
      toast.error(parseApiError(error, "Gagal menyimpan Non WIG (Program Kerja).").message);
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

  const filteredKpis = displayKpis
    .filter(
      (kpi) =>
        filterDepartment === "all" || kpi.departmentId === filterDepartment,
    )
    .filter((kpi) => {
      if (!searchKpi.trim()) return true;
      const q = searchKpi.toLowerCase();
      if (kpi.title.toLowerCase().includes(q)) return true;
      if (kpi.description?.toLowerCase().includes(q)) return true;
      if (kpi.department?.name?.toLowerCase().includes(q)) return true;
      if (kpi.boards?.some((b) => b.title.toLowerCase().includes(q))) return true;
      return false;
    });

  if (isLoading && kpis.length === 0) return <KpiSkeleton />;

  return (
    <div className="flex-1 overflow-auto bg-bgPrimary p-3 sm:p-5 md:p-6">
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
          {displayKpis.length > 0 && filteredKpis.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-bgSecondary/60 px-4 py-12 text-center dark:border-borderBase sm:px-6 sm:py-16">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
                <SearchX size={26} />
              </div>
              <h3 className="text-base font-bold text-textPrimary sm:text-lg">
                Tidak ada WIG yang sesuai
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-textSecondary sm:text-sm">
                {searchKpi.trim()
                  ? `Tidak ditemukan project atau board untuk kata kunci "${searchKpi.trim()}".`
                  : "Belum ada WIG pada departemen yang dipilih."}
              </p>
              <button
                type="button"
                onClick={() => {
                  handleDepartmentChange("all");
                  setSearchKpi("");
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-400 dark:hover:bg-indigo-500/20 sm:text-sm"
              >
                <RotateCcw size={15} />
                Reset Filter &amp; Pencarian
              </button>
            </div>
          ) : (
          <div className="space-y-6 sm:space-y-8">
            {filteredKpis.map((kpi) => {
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
                const isKpiExpanded = collapsedKpis.has(String(kpi.id));

                return (
                  <div
                    key={kpi.id}
                    onClick={() => toggleKpiExpand(kpi.id)}
                    className="group/wig relative mb-4 cursor-pointer rounded-xl border border-black/[0.06] bg-bgPrimary p-4 shadow-sm hover:border-gray-800 hover:shadow-xl hover:shadow-black/10 dark:border-white/[0.08] dark:hover:border-gray-400 dark:hover:shadow-black/50 sm:mb-6 sm:p-6"
                  >
                    <div className="mb-5 flex flex-col gap-3">
                      <div className="flex w-full flex-col gap-1">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center sm:gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20 sm:h-10 sm:w-10">
                              <Target size={18} />
                            </div>
                            <h3 className="min-w-0 flex-1 text-left text-base font-bold leading-snug text-textPrimary group-hover/wig:text-indigo-600 dark:group-hover/wig:text-indigo-400 sm:text-lg md:text-xl">
                              WIG (Main Project) - {kpi.title}
                            </h3>
                          </div>

                          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                            {canViewDetails && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenModal(kpi);
                                  }}
                                  className="cursor-pointer rounded-lg p-1.5 text-textSecondary group-hover/wig:bg-indigo-500/10 group-hover/wig:text-indigo-600 hover:bg-indigo-500/20 hover:text-indigo-700 dark:group-hover/wig:text-indigo-400 sm:p-2"
                                  title="Edit KPI"
                                  aria-label="Edit KPI"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRequestDeleteKpi(kpi);
                                  }}
                                  disabled={isDeletingKpiId === kpi.id}
                                  className="cursor-pointer rounded-lg p-1.5 text-textSecondary group-hover/wig:bg-red-500/10 group-hover/wig:text-red-600 hover:bg-red-500/20 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 dark:group-hover/wig:text-red-400 sm:p-2"
                                  title="Hapus KPI"
                                  aria-label="Hapus KPI"
                                >
                                  {isDeletingKpiId === kpi.id ? (
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-500/30 border-t-red-500" />
                                  ) : (
                                    <Trash2 size={16} />
                                  )}
                                </button>
                              </>
                            )}

                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleKpiExpand(kpi.id);
                                }}
                                className="cursor-pointer rounded-lg p-1.5 text-textSecondary group-hover/wig:bg-indigo-500/10 group-hover/wig:text-indigo-600 hover:bg-indigo-500/20 dark:group-hover/wig:text-indigo-400 sm:p-2"
                                title={
                                  isKpiExpanded
                                    ? "Klik untuk menutup tampilan"
                                    : "Klik untuk memperlebar/memperluas tampilan"
                                }
                                aria-label={
                                  isKpiExpanded
                                    ? "Klik untuk menutup tampilan"
                                    : "Klik untuk memperlebar/memperluas tampilan"
                                }
                                aria-expanded={isKpiExpanded}
                              >
                                <ChevronDown
                                  size={18}
                                  className={isKpiExpanded ? "rotate-180" : ""}
                                />
                              </button>
                              <div className="pointer-events-none invisible absolute bottom-full right-0 z-50 mb-2 hidden whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg group-hover/wig:visible group-hover/wig:opacity-100 dark:bg-gray-100 dark:text-gray-900 sm:block">
                                {isKpiExpanded
                                  ? "Klik untuk menutup tampilan"
                                  : "Klik untuk memperlebar/memperluas tampilan"}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 pl-0 text-xs text-textSecondary sm:pl-[52px] sm:text-sm">
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase size={14} className="shrink-0 text-indigo-400" />
                            <span>{kpi.department?.name || "Semua Departemen"}</span>
                          </span>

                          {kpi.description && (
                            <InfoPopover triggerLabel="Deskripsi WIG">
                              {kpi.description}
                            </InfoPopover>
                          )}

                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <Calendar size={14} className="shrink-0 text-indigo-400" />
                            {kpi.targetDate ? (
                              <>
                                <span>
                                  {new Date(kpi.targetDate).toLocaleDateString("id-ID")}
                                </span>
                                {(() => {
                                  const r = getDaysRemaining(kpi.targetDate);
                                  return (
                                    <span
                                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${r.isOverdue ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-amber-500/10 text-amber-600 dark:text-amber-500"}`}
                                    >
                                      ({r.text})
                                    </span>
                                  );
                                })()}
                              </>
                            ) : (
                              "-"
                            )}
                          </span>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300 sm:px-2.5 sm:py-1 sm:text-xs">
                              Bobot WIG: {formatWeight(bobotWig)} poin
                            </div>
                            <div
                              className={`flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold sm:px-2.5 sm:py-1 sm:text-xs ${
                                sisaBobot < 0
                                  ? "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300"
                              }`}
                            >
                              Sisa Bobot: {formatWeight(sisaBobot)} poin
                            </div>
                            <div className="flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 sm:px-2.5 sm:py-1 sm:text-xs">
                              Bobot Tercapai: {formatWeight(achievedWigBobot)} poin
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-0 sm:pl-[52px]">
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
                          onClick={(e) => {
                            e.stopPropagation();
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
                                navigate={(path) => {
                                  ensureKpiExpanded(kpi.id);
                                  navigate(path);
                                }}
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
                                onDelete={(_, e) =>
                                  handleRequestDeleteBoard(e, board)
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
          )}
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
          onDeleteBoard={(e: any, id: any) => {
            const targetBoard = independentBoards.find((b) => String(b.id) === String(id));
            handleRequestDeleteBoard(e, targetBoard ?? { id, title: "Program Kerja", tasks: [] });
          }}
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

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        title={confirmTarget?.type === "kpi" ? "Hapus WIG / KPI?" : "Hapus Board Project?"}
        description={
          confirmTarget
            ? `Anda yakin ingin menghapus "${confirmTarget.title}"?`
            : ""
        }
        impactNote={confirmTarget?.impactNote}
        confirmLabel={confirmTarget?.type === "kpi" ? "Ya, Hapus WIG" : "Ya, Hapus Board"}
        isLoading={
          Boolean(confirmTarget) &&
          (confirmTarget?.type === "kpi"
            ? isDeletingKpiId === confirmTarget.id
            : isDeletingBoardId === confirmTarget?.id)
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
      </div>
    </div>
  );
};
