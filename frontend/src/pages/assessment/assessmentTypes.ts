export type AssessmentUser = {
  id: string;
  name: string;
  email?: string;
  role?: { id?: string; name?: string } | null;
  department?: { id?: string; name?: string } | null;
};

export type WigBoardBreakdown = {
  id: string;
  name: string;
  allocatedPoints: number;
  achievedPoints: number;
  progress: number;
};

export type WigBreakdown = {
  id: string;
  name: string;
  allocatedPoints: number;
  achievedPoints: number;
  progress: number;
  boards: WigBoardBreakdown[];
};

export type AssessmentInlineAvicennaSummary = {
  totalLogs: number;
  totalFavorites: number;
  byCategory: {
    category: string;
    entries: number;
    favoritePoints: number;
  }[];
};

export type AssessmentHeroSummary = {
  employees: number;
  jobs: number;
  done: number;
  achievedPoints: number;
  departments: number;
};

export type AssessmentRow = AssessmentUser & {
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
  finalScore: number;
  wigJobs: number;
  programJobs: number;
  punctuality: number;
  punctualityCompleted: number;
  punctualityTotal: number;
  accuracy: number;
  avicennaDiscipline: number;
  note?: string;
  avicennaSummary?: AssessmentInlineAvicennaSummary | null;
};

export type DepartmentAssessmentRow = {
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
  finalScore: number;
  punctuality: number;
  accuracy: number;
  avicennaDiscipline: number;
  note?: string;
};

export type AssessmentReportRow = AssessmentRow & {
  avicennaFavorites: number;
  avicennaDiscipline: number;
  avicennaFavoriteScore: number;
  avicennaScore: number;
  finalScore: number;
};

export type AssessmentWeights = {
  wig: number;
  program: number;
  punctuality: number;
  accuracy: number;
  avicenna: number;
};

export type BoardAccuracyRatings = Record<string, number>;

export type AvicennaCategoryStats = {
  entries: number;
  favoritePoints?: number;
  favorite_points?: number;
  loggedCount?: number;
  logged_count?: number;
  dates?: string[];
  missingDates?: string[];
  missing_dates?: string[];
  logs?: { date?: string; behavior?: string; favorite?: boolean }[];
};

export type AvicennaMemberSummary = {
  id: string;
  name: string;
  department?: { name?: string | null };
  categories: Record<string, AvicennaCategoryStats>;
};

export type DepartmentTaskDetail = {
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

export type AssessmentDepartmentsResponse = {
  summary: AssessmentHeroSummary;
  departments: DepartmentAssessmentRow[];
  canEdit: boolean;
};

export type AssessmentIndividualsResponse = {
  summary: AssessmentHeroSummary;
  departments: string[];
  individuals: AssessmentRow[];
  avicennaCategories: string[];
  availableMonths: string[];
  canEdit: boolean;
};

export type AssessmentReportsResponse = {
  summary: AssessmentHeroSummary;
  rows: AssessmentReportRow[];
  weights: AssessmentWeights;
  categories: string[];
  availableMonths: string[];
  month: string;
  canEdit: boolean;
};

export type AssessmentReportDetailsResponse = {
  tasks: DepartmentTaskDetail[];
  completedBoardIds: string[];
  boardAccuracyRatings: BoardAccuracyRatings;
  weights: AssessmentWeights;
  avicenna: {
    categories: string[];
    availableMonths: string[];
    month: string;
    member?: AvicennaMemberSummary | null;
  };
  canEdit: boolean;
};

export const DEFAULT_ASSESSMENT_WEIGHTS: AssessmentWeights = {
  wig: 35,
  program: 15,
  punctuality: 30,
  accuracy: 0,
  avicenna: 20,
};

export const avatarColors = [
  "from-indigo-500 to-violet-600",
  "from-cyan-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-fuchsia-500 to-purple-600",
];

export const getCurrentYearMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const formatMonthLabel = (value: string) => {
  if (value === "all") return "Semua Bulan";
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(date);
};

export const getBoardAccuracyStars = (
  boardId: string | undefined,
  ratings: BoardAccuracyRatings,
) => Math.min(5, Math.max(1, Number(ratings[boardId || ""] || 5)));

export const getBoardAccuracyPoints = (
  boardId: string | undefined,
  ratings: BoardAccuracyRatings,
) => getBoardAccuracyStars(boardId, ratings) * 20;

export const formatPoints = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);

export const getAchievement = (achieved: number, allocated: number) =>
  allocated > 0 ? Math.min(100, (achieved / allocated) * 100) : 0;

export const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

export const avatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return avatarColors[Math.abs(hash) % avatarColors.length];
};

export const getAvicennaStats = (
  categories: Record<string, AvicennaCategoryStats>,
  category: string,
): AvicennaCategoryStats =>
  categories[category] ||
  Object.entries(categories).find(
    ([key]) => key.toLowerCase() === category.toLowerCase(),
  )?.[1] || { entries: 0, favoritePoints: 0 };

export const getAvicennaFavoritePoints = (stats: AvicennaCategoryStats) =>
  Number(stats.favoritePoints ?? stats.favorite_points ?? 0);

export const getAvicennaDiscipline = (
  categories: Record<string, AvicennaCategoryStats>,
  category: string,
) => {
  const stats = getAvicennaStats(categories, category);
  const logged = stats.loggedCount ?? stats.logged_count ?? (stats.dates || []).length;
  const missing = (stats.missingDates || stats.missing_dates || []).length;
  return { logged, expected: logged + missing };
};

export const formatReportDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

export const getPerformanceDescription = (score: number) => {
  if (score >= 80) return "Baik";
  if (score >= 60) return "Cukup Baik";
  if (score >= 40) return "Kurang";
  return "Sangat Kurang";
};
