import { Link } from "react-router-dom";
import type { ColumnDef, RowData } from "@tanstack/react-table";
import { formatWeight } from "../../lib/utils";
import {
  DepartmentBadgeList,
  LabelPreviewBadge,
  MasterRowActions,
  PriorityBadge,
  TaskStatusBadge,
} from "./MasterDataCells";
import {
  formatMasterDate,
  getRoleViewDepartments,
  type MasterBoardItem,
  type MasterCategoryItem,
  type MasterDepartmentItem,
  type MasterFacetFilter,
  type MasterKpiItem,
  type MasterLabelItem,
  type MasterRecord,
  type MasterRoleItem,
  type MasterTabId,
  type MasterTableFeatures,
  type MasterTaskItem,
  type MasterTaskWeightItem,
  type MasterUserItem,
} from "./masterDataTypes";

interface ColumnFactoryOptions<T extends MasterRecord> {
  isAdmin: boolean;
  allowDelete: boolean;
  onEdit: (item: T) => void;
  onDelete: (id: string) => void;
}

type MasterColDef<T extends RowData> = ColumnDef<
  MasterTableFeatures,
  T,
  unknown
>;

function createIndexColumn<T extends MasterRecord>(): MasterColDef<T> {
  return {
    id: "rowNumber",
    header: "No",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row, table }) => {
      const { pageIndex, pageSize } = table.store.state.pagination;
      const visibleIndex = table
        .getRowModel()
        .rows.findIndex((item) => item.id === row.id);
      return (
        <span className="text-xs font-medium text-textSecondary">
          {pageIndex * pageSize + Math.max(visibleIndex, 0) + 1}
        </span>
      );
    },
  };
}

function getRowViewHref(tabId: MasterTabId, item: MasterRecord): string | undefined {
  if (tabId === "boards") {
    return `/board/${item.id}`;
  }
  return undefined;
}

function createActionColumn<T extends MasterRecord>(
  tabId: MasterTabId,
  { allowDelete, onEdit, onDelete }: Omit<ColumnFactoryOptions<T>, "isAdmin">,
): MasterColDef<T> {
  return {
    id: "actions",
    header: "Aksi",
    enableSorting: false,
    enableHiding: false,
    meta: { align: "right" } as Record<string, unknown>,
    cell: ({ row }) => (
      <MasterRowActions
        item={row.original}
        allowDelete={allowDelete}
        viewHref={getRowViewHref(tabId, row.original)}
        editLabel={tabId === "tasks" ? "Detail" : "Edit"}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    ),
  };
}

function buildUserColumns(): MasterColDef<MasterUserItem>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama",
      cell: ({ row }) => (
        <span className="font-medium text-textPrimary">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-textSecondary">{row.original.email}</span>
      ),
    },
    {
      id: "department",
      header: "Departemen",
      accessorFn: (row) => {
        const selected = row.viewDepartments || row.view_departments || [];
        const names = selected.map((department) => department.name);
        if (row.department?.name && !names.includes(row.department.name)) {
          names.unshift(row.department.name);
        }
        return names.join(", ") || "-";
      },
      filterFn: "equalsString",
      cell: ({ row }) => {
        const selected = row.original.viewDepartments || row.original.view_departments || [];
        const names = selected.map((department) => department.name);
        if (row.original.department?.name && !names.includes(row.original.department.name)) {
          names.unshift(row.original.department.name);
        }
        return <DepartmentBadgeList names={names} fallback="-" />;
      },
    },
    {
      id: "role",
      header: "Jabatan (Role)",
      accessorFn: (row) => row.role?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="inline-flex rounded-md bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "access",
      header: "Akses Departemen",
      accessorFn: (row) => {
        const viewDepts = getRoleViewDepartments(row.role);
        if (viewDepts.length > 0) return viewDepts.map((d) => d.name).join(", ");
        if ((row.role?.name || "").toLowerCase() === "admin") {
          return "Semua Departemen";
        }
        return row.department?.name || "";
      },
      cell: ({ row }) => {
        const viewDepts = getRoleViewDepartments(row.original.role).map(
          (d) => d.name,
        );
        const isAdminRole =
          (row.original.role?.name || "").toLowerCase() === "admin";
        if (viewDepts.length === 0 && isAdminRole) {
          return (
            <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Semua Departemen
            </span>
          );
        }
        const fallback = row.original.department?.name || "Belum diatur";
        return <DepartmentBadgeList names={viewDepts} fallback={fallback} />;
      },
    },
  ];
}

function buildKpiColumns(): MasterColDef<MasterKpiItem>[] {
  return [
    {
      accessorKey: "title",
      header: "Judul WIG",
      cell: ({ row }) => (
        <span className="block max-w-[240px] font-medium text-textPrimary">
          {row.original.title}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Deskripsi",
      accessorFn: (row) => row.description || "-",
      cell: ({ row }) => (
        <p
          title={row.original.description || undefined}
          className="line-clamp-2 max-w-[320px] whitespace-normal text-xs text-textSecondary"
        >
          {row.original.description || "-"}
        </p>
      ),
    },
    {
      id: "department",
      header: "Departemen",
      accessorFn: (row) => row.department?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap text-textPrimary">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "bobotKpi",
      header: "Bobot WIG",
      accessorFn: (row) => Number(row.bobotKpi ?? 100),
      cell: ({ getValue }) => (
        <span className="rounded-md bg-bgPrimary px-2 py-0.5 text-xs font-semibold text-textPrimary">
          {String(getValue())}%
        </span>
      ),
    },
    {
      id: "targetDate",
      header: "Target Selesai",
      accessorFn: (row) => row.targetDate || "",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-textSecondary">
          {formatMasterDate(row.original.targetDate)}
        </span>
      ),
    },
    {
      id: "wigMeasurement",
      header: "Ukuran WIG",
      accessorFn: (row) => `${row.baselineValue ?? "-"} → ${row.targetValue ?? "-"} ${row.measurementUnit || ""}`,
      cell: ({ row }) => (
        <div className="whitespace-nowrap text-xs text-textSecondary">
          <div>Awal: <span className="font-semibold text-textPrimary">{row.original.baselineValue ?? "-"}</span></div>
          <div>Target: <span className="font-semibold text-textPrimary">{row.original.targetValue ?? "-"}</span> {row.original.measurementUnit || ""}</div>
        </div>
      ),
    },
  ];
}

function buildBoardColumns(): MasterColDef<MasterBoardItem>[] {
  return [
    {
      accessorKey: "title",
      header: "Judul Board",
      cell: ({ row }) => (
        <div className="max-w-[240px]">
          <Link
            to={`/board/${row.original.id}`}
            className="font-medium text-textPrimary hover:text-indigo-500"
          >
            {row.original.title}
          </Link>
          {row.original.kpi?.title && (
            <div className="truncate text-xs text-textSecondary">
              WIG: {row.original.kpi.title}
            </div>
          )}
        </div>
      ),
    },
    {
      id: "kategoriProgram",
      header: "Kategori",
      accessorFn: (row) => row.kategoriProgram?.name || "-",
      cell: ({ getValue }) => (
        <span className="text-textSecondary">{String(getValue())}</span>
      ),
    },
    {
      id: "pic",
      header: "PIC",
      accessorFn: (row) => row.user?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap font-medium text-textPrimary">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "department",
      header: "Departemen",
      accessorFn: (row) => row.department?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap text-textPrimary">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "startDate",
      header: "Mulai",
      accessorFn: (row) => row.startDate || "",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-textSecondary">
          {formatMasterDate(row.original.startDate)}
        </span>
      ),
    },
    {
      id: "targetDate",
      header: "Target",
      accessorFn: (row) => row.targetDate || "",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-textSecondary">
          {formatMasterDate(row.original.targetDate)}
        </span>
      ),
    },
    {
      id: "prioritas",
      header: "Prioritas",
      accessorFn: (row) => row.prioritas || "low",
      cell: ({ row }) => <PriorityBadge priority={row.original.prioritas} />,
    },
    {
      id: "bobotBoard",
      header: "Bobot / Skor",
      accessorFn: (row) => Number(row.score ?? 0),
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-textPrimary">
          <strong>{row.original.score ?? 0}</strong> /{" "}
          {formatWeight(row.original.bobotBoard)} poin
        </span>
      ),
    },
  ];
}

function buildTaskColumns(): MasterColDef<MasterTaskItem>[] {
  return [
    {
      accessorKey: "title",
      header: "Judul Task",
      cell: ({ row }) => (
        <div className="max-w-[240px]">
          <div className="font-medium text-textPrimary">
            {row.original.title}
          </div>
          {row.original.recurrence && (
            <span className="text-[11px] capitalize text-indigo-500">
              Berulang ({row.original.recurrence})
            </span>
          )}
        </div>
      ),
    },
    {
      id: "board",
      header: "Board",
      accessorFn: (row) => row.board?.title || "-",
      cell: ({ row }) =>
        row.original.board ? (
          <Link
            to={`/board/${row.original.boardId}`}
            className="block max-w-[200px] truncate text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {row.original.board.title}
          </Link>
        ) : (
          <span className="text-textSecondary">-</span>
        ),
    },
    {
      id: "pic",
      header: "PIC",
      accessorFn: (row) => row.pic?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap font-medium text-textPrimary">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "department",
      header: "Departemen",
      accessorFn: (row) => row.department?.name || "-",
      filterFn: "equalsString",
      cell: ({ getValue }) => (
        <span className="whitespace-nowrap text-textPrimary">
          {String(getValue())}
        </span>
      ),
    },
    {
      id: "columnId",
      header: "Status",
      accessorFn: (row) => row.columnId,
      cell: ({ row }) => <TaskStatusBadge columnId={row.original.columnId} />,
    },
    {
      id: "priority",
      header: "Prioritas",
      accessorFn: (row) => row.priority || "low",
      cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
    },
    {
      id: "requestDate",
      header: "Tgl Request",
      accessorFn: (row) => row.requestDate || "",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-textSecondary">
          {formatMasterDate(row.original.requestDate)}
        </span>
      ),
    },
    {
      id: "dueDate",
      header: "Tgl Target",
      accessorFn: (row) => row.dueDate || "",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-textSecondary">
          {formatMasterDate(row.original.dueDate)}
        </span>
      ),
    },
  ];
}

function buildRoleColumns(): MasterColDef<MasterRoleItem>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama Role",
      cell: ({ row }) => (
        <span className="font-medium text-textPrimary">
          {row.original.name || "-"}
        </span>
      ),
    },
    {
      id: "viewDepartments",
      header: "Departemen yang Dapat Dilihat",
      accessorFn: (row) =>
        getRoleViewDepartments(row)
          .map((d) => d.name)
          .join(", "),
      cell: ({ row }) => {
        const names = getRoleViewDepartments(row.original).map((d) => d.name);
        const fallback =
          (row.original.name || "").toLowerCase() === "admin"
            ? "Semua Departemen (Admin)"
            : "Belum dipilih";
        return <DepartmentBadgeList names={names} fallback={fallback} />;
      },
    },
  ];
}

function buildTaskWeightColumns(): MasterColDef<MasterTaskWeightItem>[] {
  return [
    {
      accessorKey: "level",
      header: "Level",
      cell: ({ row }) => (
        <span className="inline-flex rounded-md bg-bgPrimary px-2.5 py-1 text-xs font-semibold capitalize text-textPrimary">
          {row.original.level}
        </span>
      ),
    },
    {
      accessorKey: "weight",
      header: "Bobot (Nilai)",
      cell: ({ row }) => (
        <span className="font-semibold text-textPrimary">
          {row.original.weight}
        </span>
      ),
    },
    {
      id: "updatedAt",
      header: "Diperbarui",
      accessorFn: (row) => row.updatedAt || "",
      cell: ({ row }) => (
        <span className="text-textSecondary">
          {formatMasterDate(row.original.updatedAt)}
        </span>
      ),
    },
  ];
}

function buildLabelColumns(): MasterColDef<MasterLabelItem>[] {
  return [
    {
      accessorKey: "name",
      header: "Nama Label",
      cell: ({ row }) => (
        <span className="font-medium text-textPrimary">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "color",
      header: "Class Warna",
      cell: ({ row }) => (
        <code className="rounded-md bg-bgPrimary px-2 py-1 text-xs text-textSecondary">
          {row.original.color}
        </code>
      ),
    },
    {
      id: "preview",
      header: "Preview",
      accessorFn: (row) => row.name,
      cell: ({ row }) => (
        <LabelPreviewBadge
          name={row.original.name}
          color={row.original.color}
        />
      ),
    },
  ];
}

function buildSimpleNameColumns<
  T extends MasterDepartmentItem | MasterCategoryItem,
>(headerLabel: string): MasterColDef<T>[] {
  return [
    {
      accessorKey: "name",
      header: headerLabel,
      cell: ({ row }) => (
        <span className="font-medium text-textPrimary">{row.original.name}</span>
      ),
    },
    {
      id: "createdAt",
      header: "Tanggal Dibuat",
      accessorFn: (row) => row.createdAt || "",
      cell: ({ row }) => (
        <span className="text-textSecondary">
          {formatMasterDate(row.original.createdAt)}
        </span>
      ),
    },
  ];
}

export function getMasterColumns(
  tabId: MasterTabId,
  options: ColumnFactoryOptions<MasterRecord>,
): MasterColDef<MasterRecord>[] {
  let specificColumns: MasterColDef<MasterRecord>[] = [];

  if (tabId === "users") {
    specificColumns = buildUserColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "departments") {
    specificColumns = buildSimpleNameColumns<MasterDepartmentItem>(
      "Nama Departemen",
    ) as MasterColDef<MasterRecord>[];
  } else if (tabId === "roles") {
    specificColumns = buildRoleColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "kpis") {
    specificColumns = buildKpiColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "boards") {
    specificColumns = buildBoardColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "tasks") {
    specificColumns = buildTaskColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "kategori-program-kerja") {
    specificColumns = buildSimpleNameColumns<MasterCategoryItem>(
      "Nama Kategori",
    ) as MasterColDef<MasterRecord>[];
  } else if (tabId === "task-weights") {
    specificColumns = buildTaskWeightColumns() as MasterColDef<MasterRecord>[];
  } else if (tabId === "labels") {
    specificColumns = buildLabelColumns() as MasterColDef<MasterRecord>[];
  }

  const columns: MasterColDef<MasterRecord>[] = [
    createIndexColumn<MasterRecord>(),
    ...specificColumns,
  ];

  if (options.isAdmin || tabId === "boards" || tabId === "tasks") {
    columns.push(
      createActionColumn<MasterRecord>(tabId, {
        allowDelete:
          options.allowDelete &&
          (options.isAdmin || tabId === "boards" || tabId === "tasks"),
        onEdit: options.onEdit,
        onDelete: options.onDelete,
      }),
    );
  }

  return columns;
}

function uniqueSortedOptions(values: (string | undefined)[]): {
  label: string;
  value: string;
}[] {
  const unique = Array.from(
    new Set(values.filter((val): val is string => Boolean(val && val !== "-"))),
  ).sort((a, b) => a.localeCompare(b, "id"));

  return unique.map((item) => ({ label: item, value: item }));
}

export function getMasterFacetFilters(
  tabId: MasterTabId,
  data: MasterRecord[],
  extra?: {
    collaborators?: { id: string; name: string }[];
    departments?: { id: string; name: string }[];
  },
): MasterFacetFilter[] {
  if (tabId === "users") {
    const users = data as MasterUserItem[];
    return [
      {
        columnId: "department",
        label: "Departemen",
        options: uniqueSortedOptions(users.map((u) => u.department?.name)),
      },
      {
        columnId: "role",
        label: "Role",
        options: uniqueSortedOptions(users.map((u) => u.role?.name)),
      },
    ];
  }

  if (tabId === "kpis") {
    const kpis = data as MasterKpiItem[];
    return [
      {
        columnId: "department",
        label: "Departemen",
        options: uniqueSortedOptions(kpis.map((k) => k.department?.name)),
      },
    ];
  }

  if (tabId === "boards") {
    const boards = data as MasterBoardItem[];
    return [
      {
        columnId: "pic",
        label: "PIC",
        options: uniqueSortedOptions(boards.map((b) => b.user?.name)),
      },
      {
        columnId: "department",
        label: "Departemen",
        options: uniqueSortedOptions(boards.map((b) => b.department?.name)),
      },
    ];
  }

  if (tabId === "tasks") {
    const picOptions = (extra?.collaborators || [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "id"))
      .map((u) => ({ label: u.name, value: u.id }));
    const deptOptions = (extra?.departments || [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "id"))
      .map((d) => ({ label: d.name, value: d.id }));

    return [
      {
        columnId: "pic",
        label: "PIC",
        options: picOptions,
      },
      {
        columnId: "department",
        label: "Departemen",
        options: deptOptions,
      },
    ];
  }

  return [];
}
