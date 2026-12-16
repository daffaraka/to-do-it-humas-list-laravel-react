import React from "react";
import { Edit, Trash2, Calendar, Target } from "lucide-react";
import { getDaysRemaining, formatWeight } from "../lib/utils";
import { computeBoardAchievement } from "../lib/boardAchievement";
import { InfoPopover } from "./common/InfoPopover";

interface KpiBoardCardProps {
  board: any;
  user: any;
  isAdmin: boolean;
  kpiUserId: string | number;
  navigate: (path: string) => void;
  onEdit: (board: any, e: React.MouseEvent) => void;
  onDelete: (boardId: string | number, e: React.MouseEvent) => void;
  isDeleting?: boolean;
}

export function KpiBoardCard({
  board,
  user,
  isAdmin,
  kpiUserId,
  navigate,
  onEdit,
  onDelete,
  isDeleting = false,
}: KpiBoardCardProps) {
  const tasks = board.tasks || [];
  const todoTasks = tasks.filter((t: any) => t.columnId === "new").length;
  const progressTasks = tasks.filter(
    (t: any) => t.columnId === "progress",
  ).length;
  const doneTasks = tasks.filter((t: any) => t.columnId === "done").length;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        navigate(`/board/${board.id}`);
      }}
      className={`rounded-xl p-4 sm:p-5 border shadow-sm hover:shadow-lg hover:shadow-black/10 dark:hover:shadow-black/50 cursor-pointer group flex flex-col min-h-[140px] sm:min-h-[160px] relative ${
        board.userId === user?.id
          ? "bg-blue-200 dark:bg-blue-900/60 border-blue-400 dark:border-blue-600 hover:border-gray-800 dark:hover:border-gray-300"
          : "bg-bgSecondary border-border/30 hover:border-gray-800 dark:hover:border-gray-400"
      }`}
    >
      {(isAdmin || board.userId === user?.id || kpiUserId === user?.id) && (
        <div className="absolute top-2 right-2 flex gap-0.5 opacity-80 sm:opacity-40 group-hover:opacity-100 transition-all z-10">
          <button
            onClick={(e) => onEdit(board, e)}
            className="p-1 text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 hover:ring-2 hover:ring-amber-500/50 rounded-md transition-all"
            title="Edit Board"
          >
            <Edit size={14} />
          </button>
          <button
            onClick={(e) => onDelete(board.id, e)}
            disabled={isDeleting}
            className="p-1 text-red-500 hover:text-red-600 hover:bg-red-500/10 hover:ring-2 hover:ring-red-500/50 rounded-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="Hapus Board"
          >
            {isDeleting ? (
              <div className="w-3.5 h-3.5 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
          </button>
        </div>
      )}
      <div className="mb-3 flex-1 mt-4 sm:mt-0">
        <h5 className="font-semibold text-sm sm:text-base text-textPrimary group-hover:text-indigo-500 transition-all mb-1 line-clamp-2 leading-tight pr-12">
          {board.title}
        </h5>
        {(board.description ||
          (board.bobotBoard !== undefined && board.bobotBoard !== null)) && (
          <div className="flex flex-wrap items-center gap-2 mt-2 mb-1">
            {board.description && (
              <InfoPopover
                triggerLabel="Deskripsi"
                triggerClassName="bg-gray-900 hover:bg-black text-white dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200 text-[10px]"
              >
                {board.description}
              </InfoPopover>
            )}

            {board.bobotBoard !== undefined && board.bobotBoard !== null && (
              <span className="inline-flex items-center px-2 py-1 rounded-md text-xs tracking-wider bg-emerald-700/80 text-white dark:bg-green-500 shadow-sm border border-green-700 dark:border-green-600">
                Bobot: {formatWeight(board.bobotBoard)} poin
              </span>
            )}

            {(board.achievement !== undefined ||
              board.score !== undefined ||
              tasks.length > 0) && (() => {
              const stats = computeBoardAchievement(tasks);
              const achievement =
                tasks.length > 0
                  ? stats.achievement
                  : Math.round(Number(board.achievement ?? 0));
              
              return (
                <InfoPopover
                  triggerLabel={`Ketercapaian: ${achievement}%`}
                  showIcon={false}
                  triggerClassName="bg-blue-600 hover:bg-blue-700 text-white shadow-sm border border-blue-700 text-xs"
                >
                  <div className="font-bold border-b border-gray-700 dark:border-gray-300 pb-1 mb-2">
                    Detail Pekerjaan
                  </div>
                  <div className="flex justify-between mb-1">
                    <span>Low (Bobot 1):</span>
                    <span className="font-semibold">{stats.lowCount}</span>
                  </div>
                  <div className="flex justify-between mb-1">
                    <span>Medium (Bobot 3):</span>
                    <span className="font-semibold">{stats.medCount}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span>High (Bobot 5):</span>
                    <span className="font-semibold">{stats.highCount}</span>
                  </div>
                  <div className="font-bold border-t border-gray-700 dark:border-gray-300 pt-2 mt-1">
                    Formula Ketercapaian:
                  </div>
                  <div className="text-[10px] text-gray-300 dark:text-gray-600 font-mono mt-1 text-center bg-black/20 dark:bg-black/5 p-1.5 rounded">
                    ({stats.completedScore} / {stats.maxScore}) × 100%
                  </div>
                </InfoPopover>
              );
            })()}
          </div>
        )}
        <p className="text-[10px] text-indigo-400 mt-2 font-medium">
          Oleh: {board.user?.name || "Sistem"}
        </p>

        {(board.startDate || board.targetDate) && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {board.startDate && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-medium bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400 border border-gray-200 dark:border-white/10">
                <Calendar size={10} />
                {new Date(board.startDate).toLocaleDateString("id-ID")}
              </span>
            )}
            {board.targetDate && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-medium bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400 border border-gray-200 dark:border-white/10">
                <Target size={10} />
                {new Date(board.targetDate).toLocaleDateString("id-ID")}
                {(() => {
                  const r = getDaysRemaining(board.targetDate);
                  return (
                    <span
                      className={`ml-0.5 ${r.isOverdue ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-500"}`}
                    >
                      ({r.text})
                    </span>
                  );
                })()}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center mt-auto">
        <div className="bg-bgPrimary rounded-lg p-1.5 shadow-sm border border-black/[0.02] dark:border-white/[0.02]">
          <div className="text-[10px] text-textSecondary mb-0.5 font-medium tracking-wider">
            TODO
          </div>
          <div className="font-bold text-textPrimary text-sm">{todoTasks}</div>
        </div>
        <div className="bg-bgPrimary rounded-lg p-1.5 shadow-sm border border-black/[0.02] dark:border-white/[0.02]">
          <div className="text-[10px] text-textSecondary mb-0.5 font-medium tracking-wider">
            PROG
          </div>
          <div className="font-bold text-amber-500 text-sm">
            {progressTasks}
          </div>
        </div>
        <div className="bg-bgPrimary rounded-lg p-1.5 shadow-sm border border-black/[0.02] dark:border-white/[0.02]">
          <div className="text-[10px] text-textSecondary mb-0.5 font-medium tracking-wider">
            DONE
          </div>
          <div className="font-bold text-emerald-500 text-sm">{doneTasks}</div>
        </div>
      </div>



      {board.prioritas && (
        <div className="mt-2">
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${
              board.prioritas === "high"
                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200 dark:border-red-800/50"
                : board.prioritas === "medium"
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50"
                  : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800/50"
            }`}
          >
            {board.prioritas === "high"
              ? "Prioritas Tinggi"
              : board.prioritas === "medium"
                ? "Prioritas Sedang"
                : "Prioritas Rendah"}
          </span>
        </div>
      )}
    </div>
  );
}
