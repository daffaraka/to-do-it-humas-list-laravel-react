import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import type { MasterRecord } from "./masterDataTypes";

export function DepartmentBadgeList({
  names,
  fallback,
}: {
  names: string[];
  fallback: string;
}) {
  if (names.length === 0) {
    return <span className="text-xs text-textSecondary">{fallback}</span>;
  }

  return (
    <div className="flex max-w-[340px] flex-wrap gap-1.5">
      {names.map((name) => (
        <span
          key={name}
          className="rounded-md border border-borderBase bg-bgPrimary px-2 py-0.5 text-xs font-medium text-textPrimary"
        >
          {name}
        </span>
      ))}
    </div>
  );
}

export function MasterRowActions<T extends MasterRecord>({
  item,
  allowDelete,
  viewHref,
  editLabel = "Edit",
  onEdit,
  onDelete,
}: {
  item: T;
  allowDelete: boolean;
  viewHref?: string;
  editLabel?: string;
  onEdit: (item: T) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="inline-flex items-center justify-end gap-2">
      {viewHref && (
        <Link
          to={viewHref}
          className="rounded-md border border-borderBase bg-bgPrimary px-3 py-1.5 text-xs font-medium text-textPrimary transition-colors hover:bg-bgGlass"
        >
          Buka
        </Link>
      )}
      <button
        type="button"
        onClick={() => onEdit(item)}
        className="rounded-md border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-400 dark:hover:bg-indigo-500/20"
      >
        {editLabel}
      </button>
      {allowDelete && (
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
        >
          Hapus
        </button>
      )}
    </div>
  );
}

export function LabelPreviewBadge({
  name,
  color,
}: {
  name: string;
  color: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2.5 py-1 text-xs font-medium",
        color,
      )}
    >
      {name}
    </span>
  );
}

const PRIORITY_STYLES: Record<string, string> = {
  high: "bg-red-500/10 text-red-600 dark:text-red-400",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

export function PriorityBadge({ priority }: { priority?: string | null }) {
  const normalized = (priority || "low").toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium capitalize",
        PRIORITY_STYLES[normalized] || "bg-bgPrimary text-textSecondary",
      )}
    >
      {normalized}
    </span>
  );
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  new: {
    label: "New",
    className: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  },
  progress: {
    label: "Progress",
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  done: {
    label: "Selesai",
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export function TaskStatusBadge({ columnId }: { columnId: string }) {
  const cfg = STATUS_CONFIG[columnId] || {
    label: columnId,
    className: "bg-bgPrimary text-textSecondary",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
        cfg.className,
      )}
    >
      {cfg.label}
    </span>
  );
}
