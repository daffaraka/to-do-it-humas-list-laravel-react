import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  Award,
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  FileText,
  Info,
  Loader2,
  Printer,
  Search,
  Sparkles,
  Star,
  UserRound,
  XCircle,
  X,
} from "lucide-react";
import { cachedGet } from "@/lib/api";

type AssessmentUser = {
  id: string;
  name: string;
  email?: string;
  role?: { name?: string };
  department?: { id?: string; name?: string };
};

type AssessmentBoard = {
  id: string;
  title: string;
  startDate?: string | null;
  start_date?: string | null;
  bobotBoard?: number | string | null;
  departmentId?: string | null;
  department_id?: string | null;
  kpiId?: string | null;
  kpi_id?: string | null;
  kpi?: {
    id?: string;
    title?: string;
    bobotKpi?: number | string | null;
    bobot_kpi?: number | string | null;
  } | null;
  department?: { id?: string; name?: string } | null;
  tasks?: AssessmentTask[];
};

type AssessmentKpi = {
  id: string;
  title: string;
  departmentId?: string | null;
  department_id?: string | null;
  department?: { id?: string; name?: string } | null;
};

type AssessmentTask = {
  id: string;
  title: string;
  picId?: string | null;
  pic_id?: string | null;
  pic?: { id?: string } | null;
  boardId?: string | null;
  board_id?: string | null;
  board?: {
    id?: string;
    title?: string;
    kpiId?: string | null;
    kpi_id?: string | null;
  } | null;
  priority?: string | null;
  columnId?: string | null;
  dueDate?: string | null;
  due_date?: string | null;
  endDate?: string | null;
  end_date?: string | null;
  recurrenceCount?: number;
  recurrenceStatuses?: Record<string, "new" | "progress" | "done"> | null;
  collaborators?: {
    id: string;
    name: string;
    department?: { id?: string; name?: string } | null;
  }[];
};

type WigBreakdown = {
  id: string;
  name: string;
  allocatedPoints: number;
  achievedPoints: number;
  progress: number;
  boards: WigBoardBreakdown[];
};

type WigBoardBreakdown = {
  id: string;
  name: string;
  allocatedPoints: number;
  achievedPoints: number;
  progress: number;
};

type AssessmentRow = AssessmentUser & {
  totalJobs: number;
  newJobs: number;
  progressJobs: number;
  doneJobs: number;
  allocatedPoints: number;
  achievedPoints: number;
  achievement: number;
  wigAllocatedPoints: number;
  wigAchievedPoints: number;
  programAllocatedPoints: number;
  programAchievedPoints: number;
  combinedAllocatedPoints: number;
  combinedAchievedPoints: number;
  wigAchievement: number;
  wigBreakdown: WigBreakdown[];
  combinedAchievement: number;
};

type DepartmentAssessmentRow = {
  id: string;
  name: string;
  department?: { name?: string };
  people: number;
  totalJobs: number;
  newJobs: number;
  progressJobs: number;
  doneJobs: number;
  allocatedPoints: number;
  achievedPoints: number;
  achievement: number;
  wigAllocatedPoints: number;
  wigAchievedPoints: number;
  programAllocatedPoints: number;
  programAchievedPoints: number;
  combinedAllocatedPoints: number;
  combinedAchievedPoints: number;
  wigAchievement: number;
  wigBreakdown: WigBreakdown[];
  combinedAchievement: number;
};

type AssessmentReportRow = AssessmentRow & {
  wigJobs: number;
  programJobs: number;
  punctuality: number;
  punctualityCompleted: number;
  punctualityTotal: number;
  accuracy: number;
  avicennaFavorites: number;
  avicennaDiscipline: number;
  avicennaFavoriteScore: number;
  avicennaScore: number;
  finalScore: number;
};

type AssessmentWeights = {
  kpi: number;
  punctuality: number;
  accuracy: number;
  avicenna: number;
};

const ASSESSMENT_WEIGHTS_STORAGE_KEY = "timepro-assessment-component-weights";
const ASSESSMENT_NOTES_STORAGE_KEY = "timepro-assessment-individual-notes";
const DEFAULT_ASSESSMENT_WEIGHTS: AssessmentWeights = {
  kpi: 50,
  punctuality: 30,
  accuracy: 0,
  avicenna: 20,
};

type BoardAccuracyRatings = Record<string, number>;

const BOARD_ACCURACY_STORAGE_KEY = "timepro-board-accuracy-ratings";

const getBoardAccuracyStars = (
  boardId: string | undefined,
  ratings: BoardAccuracyRatings,
) => Math.min(5, Math.max(1, Number(ratings[boardId || ""] || 5)));

const getBoardAccuracyPoints = (
  boardId: string | undefined,
  ratings: BoardAccuracyRatings,
) => getBoardAccuracyStars(boardId, ratings) * 20;

function AccuracyStars({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} dari 5 bintang`}>
      {Array.from({ length: 5 }, (_, index) => {
        const star = index + 1;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled || !onChange}
            onClick={() => onChange?.(star)}
            className={onChange ? "rounded p-0.5 transition hover:bg-amber-500/10" : "p-0.5"}
            aria-label={`Beri ${star} bintang`}
          >
            <Star
              size={15}
              className={star <= value ? "text-amber-500" : "text-slate-300"}
              fill={star <= value ? "currentColor" : "none"}
            />
          </button>
        );
      })}
    </span>
  );
}

type AvicennaCategoryStats = {
  entries: number;
  favoritePoints?: number;
  favorite_points?: number;
  dates?: string[];
  missingDates?: string[];
  missing_dates?: string[];
  logs?: { date?: string; behavior?: string; favorite?: boolean }[];
};
type AvicennaMemberSummary = {
  id: string;
  name: string;
  department?: { name?: string | null };
  categories: Record<string, AvicennaCategoryStats>;
};
type AvicennaReportSummary = {
  categories: string[];
  roles: { members: AvicennaMemberSummary[] }[];
};

const priorityWeights: Record<string, number> = {
  low: 1,
  medium: 3,
  high: 5,
};

const formatPoints = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

const getAchievement = (achieved: number, allocated: number) =>
  allocated > 0 ? Math.min(100, (achieved / allocated) * 100) : 0;

const getWeightedKpiAchievement = (
  wigAchieved: number,
  wigAllocated: number,
  programAchieved: number,
  programAllocated: number,
) => {
  const wigScore = getAchievement(wigAchieved, wigAllocated);
  const programScore = getAchievement(programAchieved, programAllocated);
  if (wigAllocated > 0 && programAllocated > 0)
    return wigScore * 0.7 + programScore * 0.3;
  if (wigAllocated > 0) return wigScore;
  if (programAllocated > 0) return programScore;
  return 0;
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

const avatarColors = [
  "from-indigo-500 to-violet-600",
  "from-cyan-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-fuchsia-500 to-purple-600",
];

const avatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
};

const getAvicennaStats = (
  categories: Record<string, AvicennaCategoryStats>,
  category: string,
) =>
  categories[category] ||
  Object.entries(categories).find(
    ([key]) => key.toLowerCase() === category.toLowerCase(),
  )?.[1] || { entries: 0, favoritePoints: 0 };
const getAvicennaFavoritePoints = (stats: AvicennaCategoryStats) =>
  Number(stats.favoritePoints ?? stats.favorite_points ?? 0);
const getAvicennaDiscipline = (
  categories: Record<string, AvicennaCategoryStats>,
  category: string,
) => {
  const stats = getAvicennaStats(categories, category);
  const logged = (stats.dates || []).length;
  const missing = (stats.missingDates || stats.missing_dates || []).length;
  const expected = logged + missing;
  return { logged, expected };
};

const addWigBreakdown = (
  breakdown: WigBreakdown[],
  board: AssessmentBoard,
  allocatedPoints: number,
  achievedPoints: number,
) => {
  const wigId = board.kpi?.id || board.kpi_id || board.kpiId;
  if (!wigId) return;
  const existing = breakdown.find((item) => item.id === wigId);
  if (existing) {
    existing.allocatedPoints += allocatedPoints;
    existing.achievedPoints += achievedPoints;
    existing.progress =
      existing.allocatedPoints > 0
        ? Math.min(
            100,
            (existing.achievedPoints / existing.allocatedPoints) * 100,
          )
        : 0;
    const existingBoard = existing.boards.find((item) => item.id === board.id);
    if (existingBoard) {
      existingBoard.allocatedPoints += allocatedPoints;
      existingBoard.achievedPoints += achievedPoints;
      existingBoard.progress =
        existingBoard.allocatedPoints > 0
          ? Math.min(
              100,
              (existingBoard.achievedPoints / existingBoard.allocatedPoints) *
                100,
            )
          : 0;
    } else {
      existing.boards.push({
        id: board.id,
        name: board.title || "Board tanpa nama",
        allocatedPoints,
        achievedPoints,
        progress:
          allocatedPoints > 0
            ? Math.min(100, (achievedPoints / allocatedPoints) * 100)
            : 0,
      });
    }
    return;
  }

  breakdown.push({
    id: wigId,
    name: board.kpi?.title || "WIG tanpa nama",
    allocatedPoints,
    achievedPoints,
    progress:
      allocatedPoints > 0
        ? Math.min(100, (achievedPoints / allocatedPoints) * 100)
        : 0,
    boards: [
      {
        id: board.id,
        name: board.title || "Board tanpa nama",
        allocatedPoints,
        achievedPoints,
        progress:
          allocatedPoints > 0
            ? Math.min(100, (achievedPoints / allocatedPoints) * 100)
            : 0,
      },
    ],
  });
};

function WigBreakdownList({ items }: { items: WigBreakdown[] }) {
  if (items.length === 0) return null;

  const [isOpen, setIsOpen] = useState(true);
  const [openWigs, setOpenWigs] = useState<Set<string>>(new Set());

  return (
    <div
      className="mt-3 space-y-2 border-t border-slate-400/20 pt-3"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-[10px] font-semibold uppercase tracking-wide text-textSecondary transition hover:bg-slate-500/10"
        aria-expanded={isOpen}
      >
        <span>Detail WIG</span>
        <ChevronDown
          size={14}
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen &&
        items.map((item) => {
          const isWigOpen = openWigs.has(item.id);
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() =>
                  setOpenWigs((current) => {
                    const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
                className="flex w-full items-center justify-between gap-3 text-left text-[11px] text-textSecondary"
                aria-expanded={isWigOpen}
              >
                <span className="min-w-0 truncate" title={item.name}>
                  {item.name}
                </span>
                <span className="flex shrink-0 items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
                  {item.progress.toFixed(1)}%{" "}
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${isWigOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>
              <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-slate-400 transition-all dark:bg-slate-500"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
              {isWigOpen && item.boards.length > 0 && (
                <div className="ml-3 mt-2 space-y-2 border-l border-slate-300/70 pl-3 dark:border-slate-600/70">
                  {item.boards.map((board) => (
                    <div key={board.id}>
                      <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-textSecondary">
                        <span className="min-w-0 truncate" title={board.name}>
                          {board.name}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">
                          {board.progress.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                        <div
                          className="h-full rounded-full bg-slate-400/80 transition-all dark:bg-slate-500/80"
                          style={{ width: `${board.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}

function StatPill({
  icon,
  label,
  value,
  tone,
}: {
  icon?: React.ReactNode;
  label: string;
  value: number | string;
  tone: string;
}) {
  return (
    <div className={`rounded-2xl border px-3 py-2.5 ${tone}`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold opacity-80">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold text-textPrimary">{value}</div>
    </div>
  );
}

function AvicennaInlineSummary({
  rowName,
  report,
}: {
  rowName: string;
  report: AvicennaReportSummary | null;
}) {
  if (!report) return null;
  const member = report.roles
    .flatMap((role) => role.members)
    .find(
      (item) => item.name.trim().toLowerCase() === rowName.trim().toLowerCase(),
    );
  if (!member) return null;
  const totalLogs = report.categories.reduce(
    (sum, category) =>
      sum + getAvicennaStats(member.categories, category).entries,
    0,
  );
  const totalFavorites = report.categories.reduce(
    (sum, category) =>
      sum +
      getAvicennaFavoritePoints(getAvicennaStats(member.categories, category)),
    0,
  );
  return (
    <div className="rounded-2xl border border-purple-500/20 bg-purple-500/[0.04] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-semibold text-textSecondary">
          Penilaian Avicenna Way
        </span>
        <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
          {totalLogs} log · {totalFavorites} favorit
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {report.categories.map((category) => {
          const stats = getAvicennaStats(member.categories, category);
          return (
            <div
              key={category}
              className="rounded-xl border border-borderBase bg-bgSecondary px-3 py-2 text-center"
            >
              <div className="text-[11px] font-semibold text-textSecondary">
                {category}
              </div>
              <div className="mt-1 text-sm font-bold text-textPrimary">
                {stats.entries}
              </div>
              <div className="text-[11px] text-purple-500">
                {getAvicennaFavoritePoints(stats)} fav
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-4 text-xs font-semibold text-textSecondary">
        <span>
          Total log aktivitas: <b className="text-textPrimary">{totalLogs}</b>
        </span>
        <span>
          Total favorit: <b className="text-purple-500">{totalFavorites}</b>
        </span>
      </div>
    </div>
  );
}

function ScoreBar({
  value,
  tone = "bg-indigo-500",
}: {
  value: number;
  tone?: string;
}) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-borderBase/70">
      <div
        className={`h-full rounded-full transition-all ${tone}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

type DepartmentTaskDetail = {
  id: string;
  boardId: string;
  title: string;
  category: "WIG" | "Program Kerja";
  wigTitle: string;
  boardTitle: string;
  weight: number;
  occurrenceCount: number;
  doneOccurrences: number;
  status: string;
  duration: string;
};

class ReportPreviewErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Gagal merender preview raport", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white p-6 text-red-600">
          <div>
            <h2 className="text-lg font-bold">Preview raport gagal dimuat</h2>
            <p className="mt-2 text-sm">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const formatReportDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
const getReportDuration = (start?: string | null, end?: string | null) => {
  if (!start || !end) return "Belum lengkap";
  const days = Math.max(
    0,
    Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 86400000),
  );
  return `${days} hari`;
};

const getPerformanceDescription = (score: number) => {
  if (score >= 80) return "Baik";
  if (score >= 60) return "Cukup Baik";
  if (score >= 40) return "Kurang";
  return "Sangat Kurang";
};

function DepartmentReportPreview({
  row,
  tasks,
  boards,
  kpis,
  users,
  avicennaReport,
  scope,
  boardAccuracyRatings,
  onBoardAccuracyChange,
  onClose,
}: {
  row: DepartmentAssessmentRow | AssessmentReportRow;
  tasks: AssessmentTask[];
  boards: AssessmentBoard[];
  kpis: AssessmentKpi[];
  users: AssessmentUser[];
  avicennaReport: AvicennaReportSummary | null;
  scope: "department" | "individual";
  boardAccuracyRatings: BoardAccuracyRatings;
  onBoardAccuracyChange: (boardId: string, stars: number) => void;
  onClose: () => void;
}) {
  const boardById = new Map(
    (Array.isArray(boards) ? boards : []).map((board) => [board.id, board]),
  );
  const boardByTaskId = new Map(
    (Array.isArray(boards) ? boards : []).flatMap((board) =>
      (Array.isArray(board.tasks) ? board.tasks : []).map(
        (task) => [task.id, board] as const,
      ),
    ),
  );
  const kpiById = new Map(
    (Array.isArray(kpis) ? kpis : []).map((kpi) => [kpi.id, kpi]),
  );
  const userById = new Map(
    (Array.isArray(users) ? users : []).map((user) => [user.id, user]),
  );
  const departmentTasks = (
    Array.isArray(tasks) ? tasks : []
  ).flatMap<DepartmentTaskDetail>((task) => {
    const board =
      boardById.get(task.boardId || task.board_id || task.board?.id || "") ||
      boardByTaskId.get(task.id);
    const isWig = Boolean(
      task.board?.kpi_id || task.board?.kpiId || board?.kpi_id || board?.kpiId,
    );
    const participantIds = Array.from(
      new Set(
        [
          task.picId,
          task.pic_id,
          task.pic?.id,
          ...(Array.isArray(task.collaborators) ? task.collaborators : []).map(
            (collaborator) => collaborator.id,
          ),
        ].filter(Boolean) as string[],
      ),
    );
    const belongs =
      scope === "individual"
        ? participantIds.includes(row.id)
        : isWig
          ? (board?.department?.name || "Tanpa departemen") === row.name
          : participantIds.some(
              (id) =>
                (userById.get(id)?.department?.name || "Tanpa departemen") ===
                row.name,
            );
    if (!belongs) return [];

    const occurrenceCount = Math.max(1, Number(task.recurrenceCount || 1));
    const statuses = Object.values(task.recurrenceStatuses || {});
    const missingOccurrences = Math.max(0, occurrenceCount - statuses.length);
    const doneOccurrences =
      statuses.filter((value) => value === "done").length +
      (task.columnId === "done" ? missingOccurrences : 0);
    const progressOccurrences =
      statuses.filter((value) => value === "progress").length +
      (task.columnId === "progress" ? missingOccurrences : 0);
    const status =
      doneOccurrences === occurrenceCount
        ? "Selesai"
        : progressOccurrences > 0
          ? "Proses"
          : "Belum selesai";
    const boardTasks = Array.isArray(board?.tasks) ? board.tasks : [];
    const priorityWeight =
      priorityWeights[task.priority?.toLowerCase() || "low"] || 1;
    const totalPriorityWeight = boardTasks.reduce(
      (sum, item) =>
        sum +
        (priorityWeights[item.priority?.toLowerCase() || "low"] || 1) *
          Math.max(1, Number(item.recurrenceCount || 1)),
      0,
    );
    const weight =
      totalPriorityWeight > 0 && Number(board?.bobotBoard || 0) > 0
        ? ((priorityWeight * occurrenceCount) / totalPriorityWeight) *
          Number(board?.bobotBoard || 0)
        : priorityWeight * occurrenceCount;
    const start =
      board?.startDate || board?.start_date || task.dueDate || task.due_date;
    const end = task.endDate || task.end_date || task.dueDate || task.due_date;
    return [
      {
        id: task.id,
        boardId: board?.id || task.boardId || task.board_id || "",
        title: task.title,
        category: isWig ? "WIG" : "Program Kerja",
        wigTitle: isWig
          ? board?.kpi?.title ||
            kpiById.get(
              board?.kpi_id ||
                board?.kpiId ||
                task.board?.kpi_id ||
                task.board?.kpiId ||
                "",
            )?.title ||
            "WIG Utama"
          : "-",
        boardTitle: board?.title || task.board?.title || "Lead Measure",
        weight,
        occurrenceCount,
        doneOccurrences,
        status,
        duration: `${formatReportDate(start)} - ${formatReportDate(end)} (${getReportDuration(start, end)})`,
      },
    ];
  });

  const member = avicennaReport?.roles
    .flatMap((role) => role.members)
    .find((item) =>
      scope === "individual"
        ? item.id === row.id ||
          item.name.trim().toLowerCase() === row.name.trim().toLowerCase()
        : item.department?.name === row.name,
    );
  const avicennaCategories = Array.isArray(avicennaReport?.categories)
    ? avicennaReport.categories
    : [];
  const favoriteLogs = avicennaCategories.flatMap((category) => {
    const stats = member
      ? getAvicennaStats(member.categories, category)
      : { entries: 0, favoritePoints: 0, logs: [] };
    return (stats.logs || [])
      .filter((log) => log.favorite)
      .map((log) => ({ category, ...log }));
  });
  const missingAvicennaDates = avicennaCategories.flatMap((category) => {
    const stats = member
      ? getAvicennaStats(member.categories, category)
      : { missingDates: [], missing_dates: [] };
    return (stats.missingDates || stats.missing_dates || []).map((date) => ({
      category,
      date,
    }));
  });
  const completedTasks = departmentTasks.filter(
    (task) => task.status === "Selesai",
  );
  const unfinishedTasks = departmentTasks.filter(
    (task) => task.status !== "Selesai",
  );
  const wigCompletedTasks = completedTasks.filter(
    (task) => task.category === "WIG",
  );
  const programCompletedTasks = completedTasks.filter(
    (task) => task.category === "Program Kerja",
  );
  const wigUnfinishedTasks = unfinishedTasks.filter(
    (task) => task.category === "WIG",
  );
  const programUnfinishedTasks = unfinishedTasks.filter(
    (task) => task.category === "Program Kerja",
  );

  const taskTable = (title: string, items: DepartmentTaskDetail[]) => (
    <div className="mt-5">
      <h4 className="mb-2 text-base font-bold text-textPrimary">{title}</h4>
      <div className="overflow-x-auto rounded-xl border border-borderBase">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-bgGlass text-textSecondary">
            <tr>
              <th className="px-3 py-2">Task</th>
              <th className="px-3 py-2">WIG Utama / Main Project</th>
              <th className="px-3 py-2">Lead Measure / Board</th>
              <th className="px-3 py-2">Bobot</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Waktu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderBase">
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-4 text-center text-textSecondary"
                >
                  Tidak ada pekerjaan.
                </td>
              </tr>
            ) : (
              items.map((task) => (
                <tr key={task.id}>
                  <td className="max-w-[300px] px-3 py-2 font-medium text-textPrimary">
                    {task.title}
                    <div className="text-[10px] text-textSecondary">
                      {task.occurrenceCount} occurrence · {task.doneOccurrences}{" "}
                      selesai
                    </div>
                  </td>
                  <td className="px-3 py-2 text-textSecondary">
                    {task.wigTitle}
                  </td>
                  <td className="px-3 py-2 text-textSecondary">
                    {task.category === "WIG"
                      ? task.boardTitle
                      : "Program Kerja"}
                    <br />
                    {task.category === "WIG" ? "Lead Measure" : task.boardTitle}
                  </td>
                  <td className="px-3 py-2 text-textSecondary">
                    {formatPoints(task.weight)}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        task.status === "Selesai"
                          ? "text-emerald-600"
                          : "text-amber-600"
                      }
                    >
                      {task.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-textSecondary">
                    {task.duration}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const unfinishedCount = unfinishedTasks.reduce(
    (sum, task) => sum + task.occurrenceCount,
    0,
  );
  const reportTotalJobs = departmentTasks.reduce(
    (sum, task) => sum + task.occurrenceCount,
    0,
  );
  const reportDoneJobs = completedTasks.reduce(
    (sum, task) => sum + task.occurrenceCount,
    0,
  );
  const reportProgressJobs = departmentTasks
    .filter((task) => task.status === "Proses")
    .reduce((sum, task) => sum + task.occurrenceCount, 0);
  const peopleCount = "people" in row ? row.people : 1;
  const finalScore =
    "finalScore" in row ? row.finalScore : row.combinedAchievement;
  const performanceDescription = getPerformanceDescription(finalScore);
  const punctualityScore = "punctuality" in row ? row.punctuality : 0;
  const avicennaScore = "avicennaScore" in row ? row.avicennaScore : 0;
  const completedBoardIds = Array.from(
    new Set(completedTasks.map((task) => task.boardId).filter(Boolean)),
  );
  const accuracyScore =
    completedBoardIds.length > 0
      ? completedBoardIds.reduce(
          (sum, boardId) =>
            sum + getBoardAccuracyPoints(boardId, boardAccuracyRatings),
          0,
        ) / completedBoardIds.length
      : 0;
  const printReport = () => {
    const report = document.querySelector(".department-report-print");
    if (!report) return;
    const printWindow = window.open("", "_blank", "width=1100,height=800");
    if (!printWindow) return;
    const clonedReport = report.cloneNode(true) as HTMLElement;
    clonedReport
      .querySelectorAll(".report-no-print")
      .forEach((element) => element.remove());
    printWindow.document.write(
      `<!doctype html><html><head><title>Raport Penilaian - ${row.name}</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Arial,sans-serif;font-size:12px}.department-report-print{width:100%;max-width:none!important;margin:0!important;padding:0!important;background:#fff!important;color:#111!important;box-shadow:none!important;border:0!important;border-radius:0!important}.overflow-x-auto{overflow:visible!important}table{width:100%!important;min-width:0!important;table-layout:fixed!important;border-collapse:collapse}th,td{color:#111!important;border-color:#d1d5db!important;overflow-wrap:anywhere;padding:6px 8px}section,article{break-inside:avoid;page-break-inside:avoid}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}</style></head><body></body></html>`,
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
  };
  const groupedTaskTable = (title: string, items: DepartmentTaskDetail[]) => {
    const groups = Array.from(
      items
        .reduce((map, task) => {
          const key = `${task.category}::${task.boardId || task.boardTitle}`;
          const group = map.get(key) || {
            wigTitle:
              task.category === "Program Kerja"
                ? `Program Kerja · ${task.boardTitle}`
                : task.wigTitle,
            boardTitle: task.boardTitle,
            boardId: task.boardId,
            tasks: [] as DepartmentTaskDetail[],
          };
          group.tasks.push(task);
          map.set(key, group);
          return map;
        }, new Map<string, { wigTitle: string; boardTitle: string; boardId: string; tasks: DepartmentTaskDetail[] }>())
        .values(),
    );

    const isUnfinished = title.includes("Belum Selesai");
    return (
      <div className="print-task-section mt-5">
        <h4 className="print-task-heading mb-2 flex items-center justify-between gap-3 px-4 text-base font-bold text-textPrimary">
          <span>{title}</span>
          {isUnfinished ? (
            <AlertCircle
              size={19}
              className="shrink-0 text-red-600"
              aria-label="Belum selesai"
            />
          ) : (
            <CheckCircle2
              size={19}
              className="shrink-0 text-emerald-600"
              aria-label="Selesai"
            />
          )}
        </h4>
        {groups.length === 0 ? (
          <div className="rounded-xl border border-borderBase px-3 py-4 text-center text-xs text-textSecondary">
            Tidak ada pekerjaan.
          </div>
        ) : (
          groups.map((group) => (
            <div
              key={`${group.boardId}-${group.wigTitle}`}
              className="print-task-card mb-4 overflow-hidden rounded-xl border border-borderBase"
            >
              <div
                className={`${isUnfinished ? "bg-red-500/5 text-red-600" : "bg-indigo-500/5 text-indigo-600"} flex items-center justify-between gap-3 px-4 py-2 text-sm font-semibold leading-5`}
              >
                <div>
                  <div>{group.wigTitle}</div>
                  <div className="text-xs font-normal opacity-80">
                    Board: {group.boardTitle}
                  </div>
                </div>
                {isUnfinished ? (
                  <AlertCircle
                    size={18}
                    className="shrink-0 text-red-600"
                    aria-label="Belum selesai"
                  />
                ) : (
                  <div className="report-no-print flex items-center gap-2">
                    <span className="text-xs font-normal text-textSecondary">
                      Ketelitian {getBoardAccuracyPoints(group.boardId, boardAccuracyRatings)} poin
                    </span>
                    <AccuracyStars
                      value={getBoardAccuracyStars(group.boardId, boardAccuracyRatings)}
                      onChange={(stars) => onBoardAccuracyChange(group.boardId, stars)}
                    />
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[920px] w-full table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[28%]" />
                    <col className="w-[39%]" />
                    <col className="w-[8%]" />
                    <col className="w-[9%]" />
                    <col className="w-[16%]" />
                  </colgroup>
                  <thead className="bg-bgGlass text-textSecondary">
                    <tr>
                      <th className="px-4 py-2">Lead Measure / Board</th>
                      <th className="px-4 py-2">Task</th>
                      <th className="px-4 py-2">Bobot</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderBase">
                    {group.tasks.map((task) => (
                      <tr key={task.id}>
                        <td className="break-words px-4 py-2 text-textSecondary">
                          {task.boardTitle}
                        </td>
                        <td className="break-words px-4 py-2 font-medium text-textPrimary">
                          {task.title}
                          <div className="text-[10px] text-textSecondary">
                            {task.occurrenceCount} occurrence ·{" "}
                            {task.doneOccurrences} selesai
                          </div>
                        </td>
                        <td className="px-4 py-2 text-textSecondary">
                          {formatPoints(task.weight)}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={
                              task.status === "Selesai"
                                ? "text-emerald-600"
                                : "text-amber-600"
                            }
                          >
                            {task.status}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-textSecondary">
                          {task.duration}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };
  return (
    <div
      className="department-report-overlay fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
    >
      <style>{`@page { size: A4 portrait; margin: 12mm; } @media print { html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; } body * { visibility: hidden !important; } .department-report-overlay, .department-report-overlay * { visibility: visible !important; } .department-report-overlay { position: static !important; display: block !important; width: 100% !important; min-height: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; } .department-report-print { position: static !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; background: #fff !important; color: #111 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; } .department-report-print .overflow-x-auto { overflow: visible !important; } .department-report-print table { width: 100% !important; min-width: 0 !important; table-layout: fixed !important; border-collapse: collapse !important; } .department-report-print th, .department-report-print td { color: #111 !important; border-color: #d1d5db !important; overflow-wrap: anywhere !important; } .department-report-print section, .department-report-print article { break-inside: avoid; page-break-inside: avoid; } .department-report-print thead { display: table-header-group; } .department-report-print tr { break-inside: avoid; page-break-inside: avoid; } .report-no-print { display: none !important; } }`}</style>
      <div className="department-report-print mx-auto max-w-6xl rounded-2xl bg-bgPrimary p-6 text-textPrimary shadow-2xl">
        <div className="report-no-print mb-4 flex justify-end gap-2">
          <button
            onClick={printReport}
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
                    Total KPI
                    <div className="mt-1 text-[11px] font-normal text-textSecondary">
                      WIG - {row.wigAchievement.toFixed(1)} / 100%
                      <br />
                      Program Kerja -{" "}
                      {getAchievement(
                        row.programAchievedPoints,
                        row.programAllocatedPoints,
                      ).toFixed(1)}{" "}
                      / 100%
                    </div>
                  </td>
                  <td className="px-4 py-2">50%</td>
                  <td className="px-4 py-2">
                    {(Math.min(100, row.combinedAchievement) * 0.5).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2">
                    {row.combinedAchievement.toFixed(1)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-medium">Ketepatan Waktu</td>
                  <td className="px-4 py-2">30%</td>
                  <td className="px-4 py-2">
                    {(Math.min(100, punctualityScore) * 0.3).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2">{punctualityScore.toFixed(1)}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-medium">
                    Ketelitian
                    <div className="mt-1 text-[11px] font-normal text-textSecondary">
                      Rata-rata {completedBoardIds.length} board selesai
                    </div>
                  </td>
                  <td className="px-4 py-2">Master</td>
                  <td className="px-4 py-2">{accuracyScore.toFixed(1)}%</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <AccuracyStars value={Math.round(accuracyScore / 20)} disabled />
                      <span>{accuracyScore.toFixed(1)}</span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-medium">Budaya Avicenna Way</td>
                  <td className="px-4 py-2">20%</td>
                  <td className="px-4 py-2">
                    {(Math.min(100, avicennaScore) * 0.2).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2">{avicennaScore.toFixed(1)}</td>
                </tr>
              </tbody>
              <tfoot className="bg-bgGlass">
                <tr>
                  <td className="px-4 py-3 text-sm font-semibold uppercase">
                    Nilai Akhir
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold">100%</td>
                  <td className="px-4 py-3 text-sm font-semibold">
                    {finalScore.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold">
                    {finalScore.toFixed(1)} ·{" "}
                    <span className="text-indigo-600">
                      {performanceDescription}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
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
        <section className="print-rincian-title mt-7">
          <div className="border-b-2 border-indigo-500 px-1 pb-2 text-sm font-semibold text-amber-700">
            Rincian Nilai
          </div>
        </section>
        {groupedTaskTable("WIG - Pekerjaan Selesai", wigCompletedTasks)}
        {groupedTaskTable(
          "Program Kerja - Pekerjaan Selesai",
          programCompletedTasks,
        )}
        {groupedTaskTable("WIG - Pekerjaan Belum Selesai", wigUnfinishedTasks)}
        {groupedTaskTable(
          "Program Kerja - Pekerjaan Belum Selesai",
          programUnfinishedTasks,
        )}
        <section className="mt-6">
          <h3 className="text-lg font-bold">Rincian Avicenna Way</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-5">
            {avicennaCategories.map((category) => {
              const stats = member
                ? getAvicennaStats(member.categories, category)
                : { entries: 0, favoritePoints: 0 };
              return (
                <div
                  key={category}
                  className="rounded-xl border border-borderBase p-3"
                >
                  <div className="text-xs text-textSecondary">{category}</div>
                  <div className="mt-1 text-lg font-bold">
                    {stats.entries} log
                  </div>
                  <div className="text-xs text-purple-500">
                    {getAvicennaFavoritePoints(stats)} favorit
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 overflow-x-auto rounded-xl border border-borderBase">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-bgGlass text-textSecondary">
                <tr>
                  <th className="px-3 py-2">Nilai</th>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Log yang mendapat favorit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {favoriteLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-4 text-center text-textSecondary"
                    >
                      Belum ada log yang mendapat favorit.
                    </td>
                  </tr>
                ) : (
                  favoriteLogs.map((log, index) => (
                    <tr key={`${log.category}-${log.date}-${index}`}>
                      <td className="px-3 py-2 font-semibold">
                        {log.category}
                      </td>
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
        </section>
        <section className="mt-5">
          <h4 className="text-base font-bold">
            Tanggal Avicenna Way Belum Diisi
          </h4>
          <div className="mt-3 overflow-x-auto rounded-xl border border-borderBase">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-bgGlass text-textSecondary">
                <tr>
                  <th className="px-3 py-2">Nilai</th>
                  <th className="px-3 py-2">Tanggal belum diisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {missingAvicennaDates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={2}
                      className="px-3 py-4 text-center text-textSecondary"
                    >
                      Tidak ada tanggal yang belum diisi.
                    </td>
                  </tr>
                ) : (
                  missingAvicennaDates.map((item, index) => (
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
        </section>
      </div>
    </div>
  );
}

function AssessmentReportView({
  rows,
  isLoading,
  error,
  searchQuery,
  avicennaReport,
  weights,
  onWeightsChange,
  onPreview,
}: {
  rows: AssessmentReportRow[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  avicennaReport: AvicennaReportSummary | null;
  weights: AssessmentWeights;
  onWeightsChange: (key: keyof AssessmentWeights, value: number) => void;
  onPreview: (row: AssessmentReportRow) => void;
}) {
  const filteredRows = rows.filter((row) =>
    row.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const weightTotal = Object.values(weights).reduce((sum, value) => sum + value, 0);
  const validWeights = weightTotal === 100;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/10">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-100">
              Performance Center
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Rapor Penilaian Individu
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-indigo-100">
              Ringkasan KPI, ketepatan waktu penyelesaian pekerjaan, dan budaya
              Avicenna Way untuk setiap pegawai.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-indigo-100 backdrop-blur-sm">
            Periode penilaian aktif
            <br />
            <span className="font-semibold text-white">
              Data berjalan dari sistem
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-borderBase bg-bgSecondary p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold text-textPrimary">Master Bobot Komponen</h3>
            <p className="mt-1 text-xs text-textSecondary">
              Atur persentase komponen yang digunakan untuk menghitung Nilai Akhir.
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${validWeights ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"}`}>
            Total {weightTotal}% {validWeights ? "· Valid" : "· Harus 100%"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([
            ["kpi", "KPI", "indigo"],
            ["punctuality", "Ketepatan Waktu", "amber"],
            ["accuracy", "Ketelitian", "emerald"],
            ["avicenna", "Avicenna Way", "purple"],
          ] as const).map(([key, label, color]) => (
            <label key={key} className="rounded-xl border border-borderBase p-3">
              <span className="text-xs font-semibold text-textSecondary">{label}</span>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weights[key]}
                  onChange={(event) => onWeightsChange(key, Number(event.target.value))}
                  className={`w-full rounded-lg border border-${color}-500/30 bg-bgPrimary px-3 py-2 text-sm font-bold text-textPrimary outline-none focus:ring-2 focus:ring-${color}-500/30`}
                />
                <span className="text-sm text-textSecondary">%</span>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4 text-sm text-textSecondary">
        <div className="flex items-start gap-3">
          <Info size={18} className="mt-0.5 shrink-0 text-indigo-500" />
          <p className="leading-6">
            <span className="font-semibold text-textPrimary">
              Komposisi nilai akhir:
            </span>{" "}
            KPI (WIG 70% + Program Kerja 30%) {weights.kpi}% · Ketepatan Waktu {weights.punctuality}% ·
            Ketelitian {weights.accuracy}% · Avicenna Way {weights.avicenna}%. Pekerjaan yang belum selesai tidak menambah nilai
            ketepatan waktu.
          </p>
        </div>
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-textSecondary">
          <Loader2 size={20} className="mr-2 animate-spin" /> Memuat rapor
          penilaian...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-500">
          {error}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 py-20 text-center text-textSecondary">
          Tidak ada pegawai yang sesuai filter.
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-borderBase bg-bgSecondary shadow-sm">
          <div className="border-b border-borderBase p-5">
            <h3 className="text-lg font-bold text-textPrimary">
              Ringkasan Nilai
            </h3>
            <p className="mt-1 text-xs text-textSecondary">
              KPI mencakup capaian WIG dan Program Kerja.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-[1120px] w-full text-left text-sm">
              <thead className="border-b border-borderBase bg-bgGlass text-xs text-textSecondary">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Pekerjaan</th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      KPI (WIG + Program Kerja)
                      <span className="font-normal text-indigo-500">{weights.kpi}%</span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Ketepatan Waktu
                      <span className="font-normal text-amber-500">{weights.punctuality}%</span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Ketelitian
                      <span className="font-normal text-emerald-500">{weights.accuracy}%</span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Avicenna Way
                      <span className="font-normal text-purple-500">{weights.avicenna}%</span>
                    </span>
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Nilai Akhir
                  </th>
                  <th className="report-no-print px-4 py-3 text-center font-semibold">
                    Raport
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-bgGlass/40">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-textPrimary">
                        {row.name}
                      </div>
                      <div className="mt-1 text-xs text-textSecondary">
                        {row.role?.name || "Pegawai"} ·{" "}
                        {row.department?.name || "Tanpa departemen"}
                      </div>
                    </td>
                    <td className="w-[170px] px-4 py-4">
                      <div className="text-xl font-bold text-textPrimary">
                        {row.wigJobs + row.programJobs}
                      </div>
                      <div className="mt-1 space-y-0.5 text-[11px] text-textSecondary">
                        <div>
                          Task WIG:{" "}
                          <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                            {row.wigJobs}
                          </span>
                        </div>
                        <div>
                          Task Program Kerja:{" "}
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {row.programJobs}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="w-[250px] px-4 py-4">
                      <div className="text-xs text-textSecondary">
                        {row.combinedAchievement.toFixed(1)}%
                      </div>
                      <ScoreBar value={row.combinedAchievement} />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        WIG {row.wigAchievement.toFixed(1)}% · Program Kerja{" "}
                        {(row.programAllocatedPoints > 0
                          ? Math.min(
                              100,
                              (row.programAchievedPoints /
                                row.programAllocatedPoints) *
                                100,
                            )
                          : 0
                        ).toFixed(1)}
                        %
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="text-xs text-textSecondary">
                        {row.punctuality.toFixed(1)}%
                      </div>
                      <ScoreBar value={row.punctuality} tone="bg-amber-500" />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        {row.punctualityCompleted}/{row.punctualityTotal}{" "}
                        occurrence tepat waktu
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="inline-flex items-center gap-1 text-amber-500">
                        <AccuracyStars value={Math.round(row.accuracy / 20)} disabled />
                      </div>
                      <ScoreBar value={row.accuracy} tone="bg-emerald-500" />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        {row.accuracy.toFixed(1)} poin rata-rata board selesai
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="inline-flex items-center gap-1 text-amber-500">
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            size={13}
                            fill={
                              index < Math.round(row.avicennaScore / 20)
                                ? "currentColor"
                                : "none"
                            }
                          />
                        ))}
                      </div>
                      <ScoreBar
                        value={row.avicennaScore}
                        tone="bg-purple-500"
                      />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        Disiplin {row.avicennaDiscipline.toFixed(1)}% · Favorit{" "}
                        {row.avicennaFavoriteScore.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-textSecondary">
                        {row.avicennaFavorites} favorit · skor akhir{" "}
                        {row.avicennaScore.toFixed(1)}%
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                        {row.finalScore.toFixed(1)}
                      </span>
                      <span className="ml-1 text-xs text-textSecondary">
                        /100
                      </span>
                    </td>
                    <td className="report-no-print px-4 py-4 text-center">
                      <button
                        onClick={() => onPreview(row)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10"
                      >
                        <Eye size={14} /> Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {avicennaReport && (
        <div className="text-xs text-textSecondary">
          Nilai Avicenna Way dihitung dari total favorit pada kategori yang
          tersedia ({avicennaReport.categories.length} kategori).
        </div>
      )}
    </div>
  );
}

export default function AssessmentDashboardPage() {
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState<AssessmentUser[]>([]);
  const [boards, setBoards] = useState<AssessmentBoard[]>([]);
  const [kpis, setKpis] = useState<AssessmentKpi[]>([]);
  const [allTasks, setAllTasks] = useState<AssessmentTask[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"points" | "achievement" | "jobs">(
    "points",
  );
  const [activeTab, setActiveTab] = useState<
    "individual" | "department" | "report"
  >(searchParams.get("view") === "individual" ? "individual" : "department");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [avicennaReport, setAvicennaReport] =
    useState<AvicennaReportSummary | null>(null);
  const [boardAccuracyRatings, setBoardAccuracyRatings] =
    useState<BoardAccuracyRatings>(() => {
      try {
        const stored = window.localStorage.getItem(BOARD_ACCURACY_STORAGE_KEY);
        return stored ? (JSON.parse(stored) as BoardAccuracyRatings) : {};
      } catch {
        return {};
      }
    });
  const [assessmentWeights, setAssessmentWeights] =
    useState<AssessmentWeights>(() => {
      try {
        const stored = window.localStorage.getItem(
          ASSESSMENT_WEIGHTS_STORAGE_KEY,
        );
        return stored
          ? { ...DEFAULT_ASSESSMENT_WEIGHTS, ...JSON.parse(stored) }
          : DEFAULT_ASSESSMENT_WEIGHTS;
      } catch {
        return DEFAULT_ASSESSMENT_WEIGHTS;
      }
    });
  const [assessmentNotes, setAssessmentNotes] = useState<Record<string, string>>(
    () => {
      try {
        const stored = window.localStorage.getItem(ASSESSMENT_NOTES_STORAGE_KEY);
        return stored ? (JSON.parse(stored) as Record<string, string>) : {};
      } catch {
        return {};
      }
    },
  );
  const [reportPreview, setReportPreview] = useState<{
    row: DepartmentAssessmentRow | AssessmentReportRow;
    scope: "department" | "individual";
  } | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    Promise.all([
      cachedGet<any[]>("/users?department_scope=1"),
      cachedGet<any[]>("/boards?department_scope=1"),
      cachedGet<any[]>("/kpis?department_scope=1&compact=1"),
      cachedGet<any[]>("/tasks?department_scope=1&compact=1"),
    ])
      .then(([usersResponse, boardsResponse, kpisResponse, tasksResponse]) => {
        if (!active) return;
        const loadedUsers = Array.isArray(usersResponse.data)
          ? usersResponse.data
          : [];
        const loadedBoards = Array.isArray(boardsResponse.data)
          ? boardsResponse.data
          : [];
        const loadedKpis = Array.isArray(kpisResponse.data)
          ? kpisResponse.data
          : [];
        const loadedTasks = Array.isArray(tasksResponse.data)
          ? tasksResponse.data
          : [];
        const collaboratorUsers = loadedBoards.flatMap(
          (board: AssessmentBoard) =>
            (board.tasks || []).flatMap((task) => task.collaborators || []),
        );
        const allUsers = new Map<string, AssessmentUser>();
        [...loadedUsers, ...collaboratorUsers].forEach(
          (user: AssessmentUser) => {
            if (user?.id) allUsers.set(user.id, user);
          },
        );
        setUsers(Array.from(allUsers.values()));
        setBoards(loadedBoards);
        setKpis(loadedKpis);
        setAllTasks(loadedTasks);
      })
      .catch(() => {
        if (active) setError("Data penilaian belum dapat dimuat.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    cachedGet<AvicennaReportSummary>("/avicenna-way/report", 30_000)
      .then((response) => {
        if (active && response.data?.roles) setAvicennaReport(response.data);
      })
      .catch(() => {
        if (active) setAvicennaReport(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo<AssessmentRow[]>(() => {
    const calculations = new Map<
      string,
      Omit<AssessmentRow, keyof AssessmentUser>
    >();

    users.forEach((user) => {
      calculations.set(user.id, {
        totalJobs: 0,
        newJobs: 0,
        progressJobs: 0,
        doneJobs: 0,
        allocatedPoints: 0,
        achievedPoints: 0,
        achievement: 0,
        wigAllocatedPoints: 0,
        wigAchievedPoints: 0,
        wigBreakdown: [],
        programAllocatedPoints: 0,
        programAchievedPoints: 0,
        combinedAllocatedPoints: 0,
        combinedAchievedPoints: 0,
        wigAchievement: 0,
        combinedAchievement: 0,
      });
    });

    // Samakan struktur Detail WIG dengan tab Departemen, tetapi tetap
    // menghitung progres berdasarkan kontribusi personal masing-masing user.
    kpis.forEach((kpi) => {
      const kpiDepartmentId =
        kpi.departmentId || kpi.department_id || kpi.department?.id;
      if (!kpiDepartmentId) return;
      users.forEach((user) => {
        if (user.department?.id !== kpiDepartmentId) return;
        const current = calculations.get(user.id);
        if (!current || current.wigBreakdown.some((item) => item.id === kpi.id))
          return;
        current.wigBreakdown.push({
          id: kpi.id,
          name: kpi.title || "WIG tanpa nama",
          allocatedPoints: 0,
          achievedPoints: 0,
          progress: 0,
          boards: [],
        });
      });
    });

    boards.forEach((board) => {
      const tasks = board.tasks || [];
      const boardDepartmentId =
        board.departmentId || board.department_id || board.department?.id;
      if (board.kpi_id || board.kpiId) {
        users.forEach((user) => {
          if (!boardDepartmentId || user.department?.id !== boardDepartmentId)
            return;
          const current = calculations.get(user.id);
          if (current) addWigBreakdown(current.wigBreakdown, board, 0, 0);
        });
      }
      const boardWeight = Number(board.bobotBoard || 0);
      const totalPriorityWeight = tasks.reduce(
        (sum, task) =>
          sum +
          (priorityWeights[task.priority?.toLowerCase() || "low"] || 1) *
            Math.max(1, Number(task.recurrenceCount || 1)),
        0,
      );

      tasks.forEach((task) => {
        const participantIds = Array.from(
          new Set(
            [
              task.picId,
              ...(task.collaborators || []).map(
                (collaborator) => collaborator.id,
              ),
            ].filter(Boolean) as string[],
          ),
        );
        if (participantIds.length === 0) return;

        const status = task.columnId || "new";
        const priorityWeight =
          priorityWeights[task.priority?.toLowerCase() || "low"] || 1;
        const occurrenceCount = Math.max(1, Number(task.recurrenceCount || 1));
        const occurrenceStatusValues = Object.values(
          task.recurrenceStatuses || {},
        );
        const missingOccurrences = Math.max(
          0,
          occurrenceCount - occurrenceStatusValues.length,
        );
        const doneOccurrences =
          occurrenceStatusValues.filter((value) => value === "done").length +
          (status === "done" ? missingOccurrences : 0);
        const progressOccurrences =
          occurrenceStatusValues.filter((value) => value === "progress")
            .length + (status === "progress" ? missingOccurrences : 0);
        const newOccurrences = Math.max(
          0,
          occurrenceCount - doneOccurrences - progressOccurrences,
        );
        // Jika bobot program belum diisi, pekerjaan tetap memiliki bobot
        // berdasarkan prioritasnya (Low=1, Medium=3, High=5).
        const taskPoints =
          totalPriorityWeight > 0
            ? boardWeight > 0
              ? ((priorityWeight * occurrenceCount) / totalPriorityWeight) *
                boardWeight
              : priorityWeight * occurrenceCount
            : 0;

        // Setiap peserta menerima bobot penuh yang sama; bobot tidak dibagi.
        const participantTaskPoints = taskPoints;
        participantIds.forEach((participantId) => {
          if (!calculations.has(participantId)) {
            calculations.set(participantId, {
              totalJobs: 0,
              newJobs: 0,
              progressJobs: 0,
              doneJobs: 0,
              allocatedPoints: 0,
              achievedPoints: 0,
              achievement: 0,
              wigAllocatedPoints: 0,
              wigAchievedPoints: 0,
              wigBreakdown: [],
              programAllocatedPoints: 0,
              programAchievedPoints: 0,
              combinedAllocatedPoints: 0,
              combinedAchievedPoints: 0,
              wigAchievement: 0,
              combinedAchievement: 0,
            });
          }
          const row = calculations.get(participantId)!;
          row.totalJobs += occurrenceCount;
          row.allocatedPoints += participantTaskPoints;
          row.doneJobs += doneOccurrences;
          row.progressJobs += progressOccurrences;
          row.newJobs += newOccurrences;
          row.achievedPoints +=
            participantTaskPoints * (doneOccurrences / occurrenceCount);
          if (board.kpi_id || board.kpiId) {
            row.wigAllocatedPoints += participantTaskPoints;
            const achievedTaskPoints =
              participantTaskPoints * (doneOccurrences / occurrenceCount);
            row.wigAchievedPoints += achievedTaskPoints;
            addWigBreakdown(
              row.wigBreakdown,
              board,
              participantTaskPoints,
              achievedTaskPoints,
            );
          } else {
            row.programAllocatedPoints += participantTaskPoints;
            row.programAchievedPoints +=
              participantTaskPoints * (doneOccurrences / occurrenceCount);
          }
        });
      });
    });

    return users
      .map((user) => {
        const calculated = calculations.get(user.id)!;
        return {
          ...user,
          ...calculated,
          achievement: getWeightedKpiAchievement(
            calculated.wigAchievedPoints,
            calculated.wigAllocatedPoints,
            calculated.programAchievedPoints,
            calculated.programAllocatedPoints,
          ),
          combinedAllocatedPoints: calculated.allocatedPoints,
          combinedAchievedPoints: calculated.achievedPoints,
          wigAchievement:
            calculated.wigAllocatedPoints > 0
              ? Math.min(
                  100,
                  (calculated.wigAchievedPoints /
                    calculated.wigAllocatedPoints) *
                    100,
                )
              : 0,
          wigBreakdown: calculated.wigBreakdown.sort(
            (a, b) => b.achievedPoints - a.achievedPoints,
          ),
          combinedAchievement: getWeightedKpiAchievement(
            calculated.wigAchievedPoints,
            calculated.wigAllocatedPoints,
            calculated.programAchievedPoints,
            calculated.programAllocatedPoints,
          ),
        };
      })
      .sort((a, b) => {
        if (sortBy === "achievement") return b.achievement - a.achievement;
        if (sortBy === "jobs") return b.totalJobs - a.totalJobs;
        return b.achievedPoints - a.achievedPoints;
      });
  }, [boards, kpis, sortBy, users]);

  const reportRows = useMemo<AssessmentReportRow[]>(
    () =>
      rows
        .map((row) => {
          let wigJobs = 0;
          let programJobs = 0;
          let punctualityTotal = 0;
          let punctualityCompleted = 0;
          const completedBoardIds = new Set<string>();

          const boardById = new Map(boards.map((board) => [board.id, board]));
          allTasks.forEach((task) => {
            const board = boardById.get(
              task.boardId || task.board_id || task.board?.id || "",
            );
            const isWig = Boolean(
              task.board?.kpi_id ||
              task.board?.kpiId ||
              board?.kpi_id ||
              board?.kpiId,
            );
            const participantIds = Array.from(
              new Set(
                [
                  task.picId,
                  task.pic_id,
                  task.pic?.id,
                  ...(task.collaborators || []).map(
                    (collaborator) => collaborator.id,
                  ),
                ].filter(Boolean) as string[],
              ),
            );
            if (!participantIds.includes(row.id)) return;

            const occurrenceCount = Math.max(
              1,
              Number(task.recurrenceCount || 1),
            );
            if (isWig) wigJobs += occurrenceCount;
            else programJobs += occurrenceCount;

            const statuses = Object.values(task.recurrenceStatuses || {});
            const missingOccurrences = Math.max(
              0,
              occurrenceCount - statuses.length,
            );
            const doneOccurrences =
              statuses.filter((value) => value === "done").length +
              (task.columnId === "done" ? missingOccurrences : 0);
            const taskBoardId = task.boardId || task.board_id || board?.id || "";
            if (doneOccurrences === occurrenceCount && taskBoardId) {
              completedBoardIds.add(taskBoardId);
            }
            const dueDate = task.dueDate || task.due_date;
            if (!dueDate) return;
            const endDate = task.endDate || task.end_date;
            punctualityTotal += occurrenceCount;
            if (
              doneOccurrences > 0 &&
              endDate &&
              new Date(endDate).getTime() <= new Date(dueDate).getTime()
            ) {
              punctualityCompleted += doneOccurrences;
            }
          });

          const punctuality =
            punctualityTotal > 0
              ? Math.min(100, (punctualityCompleted / punctualityTotal) * 100)
              : 0;
          const accuracy =
            completedBoardIds.size > 0
              ? Array.from(completedBoardIds).reduce(
                  (sum, boardId) =>
                    sum + getBoardAccuracyPoints(boardId, boardAccuracyRatings),
                  0,
                ) / completedBoardIds.size
              : 0;
          const member = avicennaReport?.roles
            .flatMap((role) => role.members)
            .find(
              (item) =>
                item.id === row.id ||
                item.name.trim().toLowerCase() ===
                  row.name.trim().toLowerCase(),
            );
          const avicennaStats =
            avicennaReport?.categories.map((category) =>
              getAvicennaDiscipline(member?.categories || {}, category),
            ) || [];
          const avicennaLogged = avicennaStats.reduce(
            (sum, item) => sum + item.logged,
            0,
          );
          const avicennaExpected = avicennaStats.reduce(
            (sum, item) => sum + item.expected,
            0,
          );
          const avicennaDiscipline =
            avicennaExpected > 0
              ? Math.min(100, (avicennaLogged / avicennaExpected) * 100)
              : 0;
          const avicennaFavorites =
            avicennaReport?.categories.reduce(
              (sum, category) =>
                sum +
                getAvicennaFavoritePoints(
                  getAvicennaStats(member?.categories || {}, category),
                ),
              0,
            ) || 0;
          const favoriteMaximum = Math.max(
            1,
            (avicennaReport?.categories.length || 5) * 5,
          );
          const avicennaFavoriteScore = Math.min(
            100,
            (avicennaFavorites / favoriteMaximum) * 100,
          );
          const avicennaScore =
            avicennaDiscipline * 0.7 + avicennaFavoriteScore * 0.3;

          return {
            ...row,
            wigJobs,
            programJobs,
            punctuality,
            punctualityCompleted,
            punctualityTotal,
            accuracy,
            avicennaFavorites,
            avicennaDiscipline,
            avicennaFavoriteScore,
            avicennaScore,
            finalScore:
              row.combinedAchievement * (assessmentWeights.kpi / 100) +
              punctuality * (assessmentWeights.punctuality / 100) +
              accuracy * (assessmentWeights.accuracy / 100) +
              avicennaScore * (assessmentWeights.avicenna / 100),
          };
        })
        .sort(
          (a, b) =>
            b.finalScore - a.finalScore ||
            b.combinedAchievement - a.combinedAchievement,
        ),
    [allTasks, assessmentWeights, avicennaReport, boardAccuracyRatings, boards, rows],
  );

  const updateBoardAccuracy = (boardId: string, stars: number) => {
    setBoardAccuracyRatings((current) => {
      const next = { ...current, [boardId]: stars };
      try {
        window.localStorage.setItem(
          BOARD_ACCURACY_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch {
        // Keep the in-memory value if browser storage is unavailable.
      }
      return next;
    });
  };

  const updateAssessmentWeight = (
    key: keyof AssessmentWeights,
    value: number,
  ) => {
    const next = {
      ...assessmentWeights,
      [key]: Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0)),
    };
    setAssessmentWeights(next);
    try {
      window.localStorage.setItem(
        ASSESSMENT_WEIGHTS_STORAGE_KEY,
        JSON.stringify(next),
      );
    } catch {
      // Keep the settings in memory if browser storage is unavailable.
    }
  };

  const departments = useMemo(
    () =>
      Array.from(
        new Set(users.map((user) => user.department?.name).filter(Boolean)),
      ) as string[],
    [users],
  );

  const filteredRows = rows.filter((row) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      row.name.toLowerCase().includes(query) ||
      (row.email || "").toLowerCase().includes(query);
    const rowDepartmentName = row.department?.name || "Tanpa departemen";
    const matchesDepartment =
      departmentFilter === "all" || rowDepartmentName === departmentFilter;
    return matchesSearch && matchesDepartment;
  });
  const reportRowById = new Map(reportRows.map((row) => [row.id, row]));

  const updateAssessmentNote = (userId: string, note: string) => {
    setAssessmentNotes((current) => {
      const next = { ...current, [userId]: note };
      try {
        window.localStorage.setItem(
          ASSESSMENT_NOTES_STORAGE_KEY,
          JSON.stringify(next),
        );
      } catch {
        // Keep the note in memory if browser storage is unavailable.
      }
      return next;
    });
  };

  const totals = rows.reduce(
    (summary, row) => ({
      jobs: summary.jobs + row.totalJobs,
      done: summary.done + row.doneJobs,
      achieved: summary.achieved + row.achievedPoints,
    }),
    { jobs: 0, done: 0, achieved: 0 },
  );

  const departmentRows = useMemo<DepartmentAssessmentRow[]>(() => {
    const userDepartments = new Map(
      users.map((user) => [user.id, user.department]),
    );
    const calculations = new Map<
      string,
      Omit<
        DepartmentAssessmentRow,
        | "id"
        | "name"
        | "achievement"
        | "people"
        | "wigAchievement"
        | "combinedAchievement"
      > & { peopleIds: Set<string> }
    >();
    const names = new Map<string, string>();

    // Semua Main Project/WIG harus tampil sesuai departemen pemiliknya,
    // termasuk WIG yang belum memiliki board atau task.
    kpis.forEach((kpi) => {
      const departmentId =
        kpi.departmentId || kpi.department_id || kpi.department?.id;
      if (!departmentId) return;
      const current = calculations.get(departmentId) || {
        peopleIds: new Set<string>(),
        totalJobs: 0,
        newJobs: 0,
        progressJobs: 0,
        doneJobs: 0,
        allocatedPoints: 0,
        achievedPoints: 0,
        wigAllocatedPoints: 0,
        wigAchievedPoints: 0,
        wigBreakdown: [],
        programAllocatedPoints: 0,
        programAchievedPoints: 0,
        combinedAllocatedPoints: 0,
        combinedAchievedPoints: 0,
      };
      if (!current.wigBreakdown.some((item) => item.id === kpi.id)) {
        current.wigBreakdown.push({
          id: kpi.id,
          name: kpi.title || "WIG tanpa nama",
          allocatedPoints: 0,
          achievedPoints: 0,
          progress: 0,
          boards: [],
        });
      }
      calculations.set(departmentId, current);
      names.set(departmentId, kpi.department?.name || "Tanpa departemen");
    });

    boards.forEach((board) => {
      const tasks = board.tasks || [];
      const isWigBoard = Boolean(board.kpi_id || board.kpiId);
      const boardWeight = Number(board.bobotBoard || 0);
      const totalPriorityWeight = tasks.reduce(
        (sum, task) =>
          sum +
          (priorityWeights[task.priority?.toLowerCase() || "low"] || 1) *
            Math.max(1, Number(task.recurrenceCount || 1)),
        0,
      );

      // Tampilkan semua WIG milik departemen, termasuk yang belum memiliki
      // task/PIC sehingga progres awalnya tetap terlihat sebagai 0%.
      const boardDepartmentId =
        board.departmentId || board.department_id || board.department?.id;
      if (isWigBoard && boardDepartmentId) {
        const current = calculations.get(boardDepartmentId) || {
          peopleIds: new Set<string>(),
          totalJobs: 0,
          newJobs: 0,
          progressJobs: 0,
          doneJobs: 0,
          allocatedPoints: 0,
          achievedPoints: 0,
          wigAllocatedPoints: 0,
          wigAchievedPoints: 0,
          wigBreakdown: [],
          programAllocatedPoints: 0,
          programAchievedPoints: 0,
          combinedAllocatedPoints: 0,
          combinedAchievedPoints: 0,
        };
        addWigBreakdown(current.wigBreakdown, board, 0, 0);
        calculations.set(boardDepartmentId, current);
        names.set(
          boardDepartmentId,
          board.department?.name || "Tanpa departemen",
        );
      }

      tasks.forEach((task) => {
        const participantIds = Array.from(
          new Set(
            [
              task.picId,
              ...(task.collaborators || []).map(
                (collaborator) => collaborator.id,
              ),
            ].filter(Boolean) as string[],
          ),
        );
        if (participantIds.length === 0) return;

        const priorityWeight =
          priorityWeights[task.priority?.toLowerCase() || "low"] || 1;
        const occurrenceCount = Math.max(1, Number(task.recurrenceCount || 1));
        const occurrenceStatusValues = Object.values(
          task.recurrenceStatuses || {},
        );
        const missingOccurrences = Math.max(
          0,
          occurrenceCount - occurrenceStatusValues.length,
        );
        const doneOccurrences =
          occurrenceStatusValues.filter((value) => value === "done").length +
          (task.columnId === "done" ? missingOccurrences : 0);
        const progressOccurrences =
          occurrenceStatusValues.filter((value) => value === "progress")
            .length + (task.columnId === "progress" ? missingOccurrences : 0);
        const newOccurrences = Math.max(
          0,
          occurrenceCount - doneOccurrences - progressOccurrences,
        );
        const taskPoints =
          totalPriorityWeight > 0
            ? boardWeight > 0
              ? ((priorityWeight * occurrenceCount) / totalPriorityWeight) *
                boardWeight
              : priorityWeight * occurrenceCount
            : 0;

        // Setiap peserta menerima bobot penuh yang sama; bobot tidak dibagi.
        const participantTaskPoints = taskPoints;
        participantIds.forEach((participantId) => {
          const taskDepartment = userDepartments.get(participantId);
          // PIC dan collaborator masing-masing dihitung pada departemennya.
          const boardDepartmentId = board.departmentId || board.department_id;
          // WIG mengikuti departemen pemilik Main Project, bukan departemen PIC/collaborator.
          // Dengan begitu WIG milik departemen lain tidak ikut terbawa ke kartu departemen ini.
          const departmentId = isWigBoard
            ? boardDepartmentId || taskDepartment?.id || "unassigned"
            : taskDepartment?.id || boardDepartmentId || "unassigned";
          const departmentName = isWigBoard
            ? board.department?.name ||
              taskDepartment?.name ||
              "Tanpa departemen"
            : taskDepartment?.name ||
              board.department?.name ||
              "Tanpa departemen";
          const current = calculations.get(departmentId) || {
            peopleIds: new Set<string>(),
            totalJobs: 0,
            newJobs: 0,
            progressJobs: 0,
            doneJobs: 0,
            allocatedPoints: 0,
            achievedPoints: 0,
            wigAllocatedPoints: 0,
            wigAchievedPoints: 0,
            wigBreakdown: [],
            programAllocatedPoints: 0,
            programAchievedPoints: 0,
            combinedAllocatedPoints: 0,
            combinedAchievedPoints: 0,
          };
          current.peopleIds.add(participantId);
          current.totalJobs += occurrenceCount;
          current.newJobs += newOccurrences;
          current.progressJobs += progressOccurrences;
          current.doneJobs += doneOccurrences;
          if (isWigBoard) {
            current.wigAllocatedPoints += participantTaskPoints;
            const achievedTaskPoints =
              participantTaskPoints * (doneOccurrences / occurrenceCount);
            current.wigAchievedPoints += achievedTaskPoints;
            addWigBreakdown(
              current.wigBreakdown,
              board,
              participantTaskPoints,
              achievedTaskPoints,
            );
          } else {
            current.allocatedPoints += participantTaskPoints;
            current.achievedPoints +=
              participantTaskPoints * (doneOccurrences / occurrenceCount);
            current.programAllocatedPoints += participantTaskPoints;
            current.programAchievedPoints +=
              participantTaskPoints * (doneOccurrences / occurrenceCount);
          }
          calculations.set(departmentId, current);
          names.set(departmentId, departmentName);
        });
      });
    });

    return Array.from(calculations.entries())
      .map(([id, calculated]) => ({
        id,
        name: names.get(id) || "Tanpa departemen",
        people: calculated.peopleIds.size,
        totalJobs: calculated.totalJobs,
        newJobs: calculated.newJobs,
        progressJobs: calculated.progressJobs,
        doneJobs: calculated.doneJobs,
        allocatedPoints:
          calculated.wigAllocatedPoints + calculated.allocatedPoints,
        achievedPoints:
          calculated.wigAchievedPoints + calculated.achievedPoints,
        achievement: getWeightedKpiAchievement(
          calculated.wigAchievedPoints,
          calculated.wigAllocatedPoints,
          calculated.programAchievedPoints,
          calculated.programAllocatedPoints,
        ),
        wigAllocatedPoints: calculated.wigAllocatedPoints,
        wigAchievedPoints: calculated.wigAchievedPoints,
        programAllocatedPoints: calculated.programAllocatedPoints,
        programAchievedPoints: calculated.programAchievedPoints,
        combinedAllocatedPoints:
          calculated.wigAllocatedPoints + calculated.allocatedPoints,
        combinedAchievedPoints:
          calculated.wigAchievedPoints + calculated.achievedPoints,
        wigAchievement:
          calculated.wigAllocatedPoints > 0
            ? Math.min(
                100,
                (calculated.wigAchievedPoints / calculated.wigAllocatedPoints) *
                  100,
              )
            : 0,
        wigBreakdown: calculated.wigBreakdown.sort(
          (a, b) => b.achievedPoints - a.achievedPoints,
        ),
        combinedAchievement: getWeightedKpiAchievement(
          calculated.wigAchievedPoints,
          calculated.wigAllocatedPoints,
          calculated.programAchievedPoints,
          calculated.programAllocatedPoints,
        ),
      }))
      .sort((a, b) => b.combinedAchievedPoints - a.combinedAchievedPoints);
  }, [boards, kpis, users]);

  const filteredDepartmentRows = departmentRows.filter((row) =>
    row.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const departmentTotals = departmentRows.reduce(
    (summary, row) => ({
      departments: summary.departments + 1,
      jobs: summary.jobs + row.totalJobs,
      done: summary.done + row.doneJobs,
      achieved: summary.achieved + row.achievedPoints,
    }),
    { departments: 0, jobs: 0, done: 0, achieved: 0 },
  );
  const departmentMetrics = useMemo(() => {
    const grouped = new Map<string, { punctuality: number; accuracy: number; count: number }>();
    reportRows.forEach((reportRow) => {
      const departmentName = reportRow.department?.name || "Tanpa departemen";
      const current = grouped.get(departmentName) || {
        punctuality: 0,
        accuracy: 0,
        count: 0,
      };
      current.punctuality += reportRow.punctuality;
      current.accuracy += reportRow.accuracy;
      current.count += 1;
      grouped.set(departmentName, current);
    });
    return new Map(
      Array.from(grouped.entries()).map(([name, value]) => [name, {
        punctuality: value.count ? value.punctuality / value.count : 0,
        accuracy: value.count ? value.accuracy / value.count : 0,
      }]),
    );
  }, [reportRows]);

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
                <div className="mt-1 text-2xl font-bold">{rows.length}</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Pekerjaan</div>
                <div className="mt-1 text-2xl font-bold">{totals.jobs}</div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Bobot Diraih</div>
                <div className="mt-1 text-2xl font-bold">
                  {formatPoints(totals.achieved)}
                </div>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="text-xs text-indigo-100">Departemen</div>
                <div className="mt-1 text-2xl font-bold">
                  {departmentTotals.departments}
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
          <>
            <section className="rounded-2xl border border-borderBase bg-bgSecondary/70 p-4 shadow-sm">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-sm">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
                  />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari nama pegawai..."
                    className="w-full rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-9 pr-4 text-sm text-textPrimary outline-none transition focus:border-indigo-500"
                  />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative">
                    <span className="sr-only">Departemen</span>
                    <select
                      value={departmentFilter}
                      onChange={(event) =>
                        setDepartmentFilter(event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-3 pr-9 text-sm text-textPrimary outline-none focus:border-indigo-500 sm:w-52"
                    >
                      <option value="all">Semua Departemen</option>
                      {departments.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary"
                    />
                  </label>
                  <label className="relative">
                    <span className="sr-only">Urutkan</span>
                    <select
                      value={sortBy}
                      onChange={(event) =>
                        setSortBy(event.target.value as typeof sortBy)
                      }
                      className="w-full appearance-none rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-3 pr-9 text-sm text-textPrimary outline-none focus:border-indigo-500 sm:w-52"
                    >
                      <option value="points">Bobot diraih tertinggi</option>
                      <option value="achievement">
                        Ketercapaian tertinggi
                      </option>
                      <option value="jobs">Jumlah pekerjaan terbanyak</option>
                    </select>
                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary"
                    />
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4 text-sm text-textSecondary">
              <div className="flex items-start gap-3">
                <Info size={18} className="mt-0.5 shrink-0 text-indigo-500" />
                <p className="leading-6">
                  <span className="font-semibold text-textPrimary">
                    Rumus KPI:
                  </span>{" "}
                  Low = 1, Medium = 3, High = 5. Poin pekerjaan dihitung
                  proporsional terhadap Bobot Board, lalu hanya pekerjaan
                  berstatus Selesai yang masuk ke Bobot Diraih. Ketercapaian =
                  Bobot Diraih ÷ Total Bobot Pekerjaan × 100%.
                </p>
              </div>
            </section>

            {isLoading ? (
              <div className="flex items-center justify-center py-20 text-textSecondary">
                <Loader2 size={20} className="mr-2 animate-spin" /> Memuat
                penilaian...
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-500">
                {error}
              </div>
            ) : filteredRows.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 py-20 text-center text-textSecondary">
                Tidak ada pegawai yang sesuai filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {filteredRows.map((row, index) => {
                  const color = avatarColor(row.name);
                  const reportMetrics = reportRowById.get(row.id);
                  return (
                    <article
                      key={row.id}
                      className="group overflow-hidden rounded-3xl border border-borderBase bg-bgSecondary p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400/40 hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-4">
                          <div
                            className={`relative shrink-0 rounded-2xl bg-gradient-to-br ${color} p-1 shadow-lg`}
                          >
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-white/80 bg-bgSecondary text-lg font-bold text-textPrimary">
                              <span
                                className={`bg-gradient-to-br ${color} bg-clip-text text-transparent`}
                              >
                                {getInitials(row.name)}
                              </span>
                            </div>
                            {index === 0 &&
                              sortBy === "points" &&
                              row.achievedPoints > 0 && (
                                <div className="absolute -right-2 -top-2 rounded-full border-2 border-bgSecondary bg-amber-400 p-1 text-amber-950">
                                  <Award size={13} />
                                </div>
                              )}
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate text-lg font-bold text-textPrimary">
                              {row.name}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-textSecondary">
                              <span className="inline-flex items-center gap-1">
                                <UserRound size={12} />{" "}
                                {row.role?.name || "Pegawai"}
                              </span>
                              <span className="h-1 w-1 rounded-full bg-textSecondary/50" />
                              <span>
                                {row.department?.name || "Tanpa departemen"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="flex items-baseline justify-end gap-2 text-lg font-bold text-indigo-600 dark:text-indigo-400">
                            <span>Bobot Diraih</span>
                            <span className="text-indigo-500">
                              {formatPoints(row.achievedPoints)}
                            </span>
                            <span>
                              | KPI Diraih {row.combinedAchievement.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <StatPill
                          icon={<BriefcaseBusiness size={13} />}
                          label="Jumlah Pekerjaan"
                          value={row.totalJobs}
                          tone="border-slate-500/20 bg-slate-500/5 text-slate-500"
                        />
                        <StatPill
                          icon={<XCircle size={13} />}
                          label="Pekerjaan Baru"
                          value={row.newJobs}
                          tone="border-blue-500/20 bg-blue-500/5 text-blue-500"
                        />
                        <StatPill
                          icon={<Clock3 size={13} />}
                          label="Pekerjaan Proses"
                          value={row.progressJobs}
                          tone="border-amber-500/20 bg-amber-500/5 text-amber-500"
                        />
                        <StatPill
                          icon={<CheckCircle2 size={13} />}
                          label="Pekerjaan Selesai"
                          value={row.doneJobs}
                          tone="border-emerald-500/20 bg-emerald-500/5 text-emerald-500"
                        />
                      </div>

                      <div className="mt-5 space-y-3">
                        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Progres Bobot WIG
                            </span>
                            <span className="font-bold text-cyan-600 dark:text-cyan-400">
                              {row.wigAchievement.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all"
                              style={{ width: `${row.wigAchievement}%` }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.wigAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.wigAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                          <WigBreakdownList items={row.wigBreakdown} />
                        </div>
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Progres Bobot Program Kerja
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {(row.programAllocatedPoints > 0
                                ? Math.min(
                                    100,
                                    (row.programAchievedPoints /
                                      row.programAllocatedPoints) *
                                      100,
                                  )
                                : 0
                              ).toFixed(1)}
                              %
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all"
                              style={{
                                width: `${row.programAllocatedPoints > 0 ? Math.min(100, (row.programAchievedPoints / row.programAllocatedPoints) * 100) : 0}%`,
                              }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.programAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.programAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                        </div>
                        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Gabungan WIG + Program Kerja
                            </span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {row.combinedAchievement.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${color} transition-all`}
                              style={{ width: `${row.combinedAchievement}%` }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.combinedAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.combinedAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                        </div>
                        <AvicennaInlineSummary
                          rowName={row.name}
                          report={avicennaReport}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-textSecondary">
                                Penilaian Ketepatan Waktu
                              </span>
                              <span className="font-bold text-amber-600">
                                {reportMetrics?.punctuality.toFixed(1) || "0.0"}%
                              </span>
                            </div>
                            <div className="mt-3">
                              <ScoreBar
                                value={reportMetrics?.punctuality || 0}
                                tone="bg-amber-500"
                              />
                            </div>
                            <div className="mt-2 text-[11px] text-textSecondary">
                              {reportMetrics?.punctualityCompleted || 0}/
                              {reportMetrics?.punctualityTotal || 0} occurrence tepat waktu
                            </div>
                          </div>
                          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-textSecondary">
                                Penilaian Ketelitian
                              </span>
                              <span className="font-bold text-emerald-600">
                                {(reportMetrics?.accuracy || 0).toFixed(1)} poin
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-1">
                              <AccuracyStars
                                value={Math.round((reportMetrics?.accuracy || 0) / 20)}
                                disabled
                              />
                            </div>
                            <div className="mt-2 text-[11px] text-textSecondary">
                              Rata-rata rating seluruh board selesai
                            </div>
                          </div>
                        </div>
                        <label className="block rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                          <span className="text-xs font-semibold text-textSecondary">
                            Deskripsi Catatan Penilaian
                          </span>
                          <textarea
                            value={assessmentNotes[row.id] || ""}
                            onChange={(event) =>
                              updateAssessmentNote(row.id, event.target.value)
                            }
                            rows={3}
                            placeholder="Tulis catatan penilaian untuk pegawai ini..."
                            className="mt-2 w-full resize-y rounded-xl border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary outline-none transition focus:border-indigo-500"
                          />
                        </label>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : activeTab === "report" ? (
          <AssessmentReportView
            rows={reportRows}
            isLoading={isLoading}
            error={error}
            searchQuery={searchQuery}
            avicennaReport={avicennaReport}
            weights={assessmentWeights}
            onWeightsChange={updateAssessmentWeight}
            onPreview={(row) => setReportPreview({ row, scope: "individual" })}
          />
        ) : (
          <>
            <section className="rounded-2xl border border-borderBase bg-bgSecondary/70 p-4 shadow-sm">
              <div className="relative w-full lg:max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
                />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari departemen..."
                  className="w-full rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-9 pr-4 text-sm text-textPrimary outline-none transition focus:border-cyan-500"
                />
              </div>
            </section>

            {isLoading ? (
              <div className="flex items-center justify-center py-20 text-textSecondary">
                <Loader2 size={20} className="mr-2 animate-spin" /> Memuat
                penilaian departemen...
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-500">
                {error}
              </div>
            ) : filteredDepartmentRows.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 py-20 text-center text-textSecondary">
                Belum ada data penilaian departemen.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {filteredDepartmentRows.map((row, index) => {
                  const color = avatarColors[index % avatarColors.length];
                  return (
                    <article
                      key={row.id}
                      onClick={() => {
                        setActiveTab("individual");
                        setDepartmentFilter(row.name);
                        setSearchQuery("");
                      }}
                      className="cursor-pointer overflow-hidden rounded-3xl border border-borderBase bg-bgSecondary p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-400/40 hover:shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-4">
                          <div
                            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-lg font-bold text-white shadow-lg`}
                          >
                            {getInitials(row.name)}
                          </div>
                          <div className="min-w-0">
                            <h2 className="truncate text-lg font-bold text-textPrimary">
                              {row.name}
                            </h2>
                            <div className="mt-1 text-xs text-textSecondary">
                              {row.people} pegawai terlibat · Klik untuk melihat
                              penilaian individual
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="flex items-baseline justify-end gap-2 text-lg font-bold text-cyan-600 dark:text-cyan-400">
                            <span>Bobot Diraih</span>
                            <span className="text-cyan-500">
                              {formatPoints(row.combinedAchievedPoints)}
                            </span>
                            <span>
                              | KPI Diraih {row.combinedAchievement.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <StatPill
                          icon={<BriefcaseBusiness size={13} />}
                          label="Jumlah Pekerjaan"
                          value={row.totalJobs}
                          tone="border-slate-500/20 bg-slate-500/5 text-slate-500"
                        />
                        <StatPill
                          icon={<XCircle size={13} />}
                          label="Pekerjaan Baru"
                          value={row.newJobs}
                          tone="border-blue-500/20 bg-blue-500/5 text-blue-500"
                        />
                        <StatPill
                          icon={<Clock3 size={13} />}
                          label="Pekerjaan Proses"
                          value={row.progressJobs}
                          tone="border-amber-500/20 bg-amber-500/5 text-amber-500"
                        />
                        <StatPill
                          icon={<CheckCircle2 size={13} />}
                          label="Pekerjaan Selesai"
                          value={row.doneJobs}
                          tone="border-emerald-500/20 bg-emerald-500/5 text-emerald-500"
                        />
                      </div>
                      <div className="mt-5 space-y-3">
                        <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Progres Bobot WIG
                            </span>
                            <span className="font-bold text-cyan-600 dark:text-cyan-400">
                              {row.wigAchievement.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all"
                              style={{ width: `${row.wigAchievement}%` }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.wigAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.wigAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                          <WigBreakdownList items={row.wigBreakdown} />
                        </div>
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Progres Bobot Program Kerja
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {(row.programAllocatedPoints > 0
                                ? Math.min(
                                    100,
                                    (row.programAchievedPoints /
                                      row.programAllocatedPoints) *
                                      100,
                                  )
                                : 0
                              ).toFixed(1)}
                              %
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all"
                              style={{
                                width: `${row.programAllocatedPoints > 0 ? Math.min(100, (row.programAchievedPoints / row.programAllocatedPoints) * 100) : 0}%`,
                              }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.programAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.programAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                        </div>
                        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">
                              Gabungan WIG + Program Kerja
                            </span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {row.combinedAchievement.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${color} transition-all`}
                              style={{ width: `${row.combinedAchievement}%` }}
                            />
                          </div>
                          <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                            <span>
                              {formatPoints(row.combinedAchievedPoints)} poin
                              tercapai
                            </span>
                            <span>
                              {formatPoints(row.combinedAllocatedPoints)} poin
                              dialokasikan
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">Penilaian Ketepatan Waktu</span>
                            <span className="font-bold text-amber-600">{(departmentMetrics.get(row.name)?.punctuality || 0).toFixed(1)}%</span>
                          </div>
                          <div className="mt-2"><AccuracyStars value={Math.round((departmentMetrics.get(row.name)?.punctuality || 0) / 20)} disabled /></div>
                        </div>
                        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-textSecondary">Penilaian Ketelitian</span>
                            <span className="font-bold text-emerald-600">{(departmentMetrics.get(row.name)?.accuracy || 0).toFixed(1)} poin</span>
                          </div>
                          <div className="mt-2"><AccuracyStars value={Math.round((departmentMetrics.get(row.name)?.accuracy || 0) / 20)} disabled /></div>
                        </div>
                      </div>
                      <label className="mt-3 block rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                        <span className="text-xs font-semibold text-textSecondary">Catatan Penilaian</span>
                        <textarea
                          value={assessmentNotes[`department:${row.id}`] || ""}
                          onChange={(event) => updateAssessmentNote(`department:${row.id}`, event.target.value)}
                          rows={3}
                          placeholder="Tulis catatan penilaian departemen..."
                          className="mt-2 w-full resize-y rounded-xl border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary outline-none transition focus:border-indigo-500"
                        />
                      </label>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
        {reportPreview && (
          <ReportPreviewErrorBoundary>
            <DepartmentReportPreview
              row={reportPreview.row}
              tasks={allTasks}
              boards={boards}
              kpis={kpis}
              users={users}
              avicennaReport={avicennaReport}
              scope={reportPreview.scope}
              boardAccuracyRatings={boardAccuracyRatings}
              onBoardAccuracyChange={updateBoardAccuracy}
              onClose={() => setReportPreview(null)}
            />
          </ReportPreviewErrorBoundary>
        )}
      </div>
    </div>
  );
}
