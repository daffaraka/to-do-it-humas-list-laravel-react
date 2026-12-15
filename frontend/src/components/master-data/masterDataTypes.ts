import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
} from "@tanstack/react-table";

export const masterTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns,
  sortFns,
});

export type MasterTableFeatures = typeof masterTableFeatures;

export type MasterTabId =
  | "users"
  | "departments"
  | "roles"
  | "kpis"
  | "kategori-program-kerja"
  | "task-weights"
  | "labels"
  | "boards"
  | "tasks";

export interface MasterDepartmentRef {
  id: string;
  name: string;
}

export interface MasterRoleRef {
  id: string;
  name: string;
  viewDepartments?: MasterDepartmentRef[];
  view_departments?: MasterDepartmentRef[];
}

export interface MasterUserItem {
  id: string;
  name: string;
  email: string;
  departmentId?: string;
  roleId?: string;
  department?: MasterDepartmentRef | null;
  viewDepartments?: MasterDepartmentRef[];
  view_departments?: MasterDepartmentRef[];
  role?: MasterRoleRef | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterDepartmentItem {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterRoleItem {
  id: string;
  name: string;
  viewDepartments?: MasterDepartmentRef[];
  view_departments?: MasterDepartmentRef[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterKpiItem {
  id: string;
  title: string;
  description?: string | null;
  departmentId?: string;
  department?: MasterDepartmentRef | null;
  userId?: string;
  targetDate?: string | null;
  baselineValue?: number | string | null;
  targetValue?: number | string | null;
  measurementUnit?: string | null;
  bobotKpi?: number | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterCategoryItem {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterTaskWeightItem {
  id: string;
  level: "low" | "medium" | "high" | string;
  weight: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterLabelItem {
  id: string;
  name: string;
  color: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterBoardItem {
  id: string;
  title: string;
  description?: string | null;
  userId: string;
  user?: { id: string; name: string } | null;
  departmentId: string;
  department?: MasterDepartmentRef | null;
  kpiId?: string | null;
  kpi?: { id: string; title: string; bobotKpi?: number | string | null } | null;
  kategoriProgramId?: string | null;
  kategoriProgram?: { id: string; name: string } | null;
  startDate?: string | null;
  targetDate?: string | null;
  kondisiAktual?: string | null;
  targetAkhirTahun?: string | null;
  outputAkhir?: string | null;
  prioritas?: string | null;
  bobotBoard?: number | string | null;
  score?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MasterTaskItem {
  id: string;
  title: string;
  description?: string;
  documentLink?: string;
  picId?: string;
  pic?: {
    id: string;
    name: string;
    role?: { id: string; name: string } | null;
    department?: MasterDepartmentRef | null;
  } | null;
  boardId: string;
  board?: { id: string; title: string; departmentId?: string } | null;
  departmentId: string;
  department?: MasterDepartmentRef | null;
  columnId: "new" | "progress" | "done";
  priority: "low" | "medium" | "high";
  position?: number;
  requestDate?: string | null;
  dueDate?: string | null;
  endDate?: string | null;
  recurrence?: "daily" | "weekly" | "monthly" | null;
  recurrenceCount?: number;
  recurrenceStatuses?: Record<string, "new" | "progress" | "done"> | null;
  labels?: MasterLabelItem[];
  checklist?: { id: string; text: string; completed: boolean }[];
  collaborators?: { id: string; name: string }[];
  createdAt?: string;
  updatedAt?: string;
}

export type MasterRecord =
  | MasterUserItem
  | MasterDepartmentItem
  | MasterRoleItem
  | MasterKpiItem
  | MasterCategoryItem
  | MasterTaskWeightItem
  | MasterLabelItem
  | MasterBoardItem
  | MasterTaskItem;

export interface MasterTabConfig {
  id: MasterTabId;
  label: string;
  title: string;
  endpoint: string;
  searchPlaceholder: string;
  allowCreate: boolean;
  allowDelete: boolean;
  enableDateFilter?: boolean;
  serverSide?: boolean;
}

export interface MasterServerQuery {
  page: number;
  perPage: number;
  search: string;
  picId: string;
  departmentId: string;
  dateFrom: string;
  dateTo: string;
  sortBy: string;
  sortDir: "asc" | "desc";
}

export interface PaginatedResponse<T> {
  data: T[];
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
}

export interface MasterFilterOption {
  label: string;
  value: string;
}

export interface MasterFacetFilter {
  columnId: string;
  label: string;
  options: MasterFilterOption[];
}

export interface MasterDateRange {
  from: string;
  to: string;
}

export const MASTER_TABS: MasterTabConfig[] = [
  {
    id: "users",
    label: "Users",
    title: "Data Pengguna",
    endpoint: "/users",
    searchPlaceholder: "Cari nama, email, departemen, atau role...",
    allowCreate: true,
    allowDelete: true,
  },
  {
    id: "departments",
    label: "Departments",
    title: "Data Departemen",
    endpoint: "/departments",
    searchPlaceholder: "Cari nama departemen...",
    allowCreate: true,
    allowDelete: true,
  },
  {
    id: "roles",
    label: "Roles",
    title: "Data Jabatan (Role)",
    endpoint: "/roles",
    searchPlaceholder: "Cari role atau departemen akses...",
    allowCreate: true,
    allowDelete: true,
  },
  {
    id: "kpis",
    label: "WIG",
    title: "Data WIG (KPI)",
    endpoint: "/kpis?compact=1",
    searchPlaceholder: "Cari judul WIG, deskripsi, atau departemen...",
    allowCreate: true,
    allowDelete: true,
  },
  {
    id: "boards",
    label: "Board",
    title: "Data Board (Non WIG / Program Kerja)",
    endpoint: "/boards?owned_only=1",
    searchPlaceholder: "Cari judul board, WIG, PIC, atau departemen...",
    allowCreate: true,
    allowDelete: true,
    enableDateFilter: true,
  },
  {
    id: "tasks",
    label: "Task",
    title: "Data Task (Pekerjaan)",
    endpoint: "/tasks",
    searchPlaceholder: "Cari judul task, board, PIC, atau departemen...",
    allowCreate: false,
    allowDelete: true,
    enableDateFilter: true,
    serverSide: true,
  },
  {
    id: "kategori-program-kerja",
    label: "Kategori Program",
    title: "Data Kategori Non WIG (Program Kerja)",
    endpoint: "/kategori-program-kerja",
    searchPlaceholder: "Cari nama kategori program...",
    allowCreate: true,
    allowDelete: true,
  },
  {
    id: "task-weights",
    label: "Bobot Pekerjaan",
    title: "Data Bobot Pekerjaan",
    endpoint: "/task-weights",
    searchPlaceholder: "Cari level bobot...",
    allowCreate: false,
    allowDelete: false,
  },
  {
    id: "labels",
    label: "Label",
    title: "Data Label",
    endpoint: "/labels",
    searchPlaceholder: "Cari nama label atau class warna...",
    allowCreate: true,
    allowDelete: true,
  },
];

export function isMasterTabId(value: string | null): value is MasterTabId {
  if (!value) return false;
  return MASTER_TABS.some((tab) => tab.id === value);
}

export function formatMasterDate(value?: string | null): string {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function normalizeDateOnly(value?: string | null): string {
  if (!value) return "";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function getRoleViewDepartments(
  role?: MasterRoleRef | null,
): MasterDepartmentRef[] {
  if (!role) return [];
  return role.viewDepartments || role.view_departments || [];
}
