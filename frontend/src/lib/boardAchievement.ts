export interface BoardAchievementStats {
  lowCount: number;
  medCount: number;
  highCount: number;
  completedScore: number;
  maxScore: number;
  achievement: number;
}

const PRIORITY_WEIGHTS: Record<string, number> = {
  high: 5,
  medium: 3,
  low: 1,
};

function getPriorityWeight(priority?: string | null): number {
  const normalized = (priority ?? "low").toLowerCase().trim();
  return PRIORITY_WEIGHTS[normalized] ?? 1;
}

function getOccurrenceCounts(task: any): { total: number; done: number } {
  const total = Math.max(
    1,
    Number(task.recurrenceCount ?? task.recurrence_count ?? 1),
  );
  const columnId = task.columnId ?? task.column_id;

  if (!task.recurrence) {
    return { total, done: columnId === "done" ? 1 : 0 };
  }

  const doneCount = task.doneRecurrenceCount ?? task.done_recurrence_count;
  if (doneCount !== undefined && doneCount !== null) {
    return { total, done: Math.min(total, Math.max(0, Number(doneCount))) };
  }

  const statuses = task.recurrenceStatuses ?? task.recurrence_statuses;
  if (statuses && typeof statuses === "object") {
    const entries = Object.values(statuses);
    const explicitDone = entries.filter((entry: any) =>
      typeof entry === "object" && entry !== null
        ? entry.status === "done"
        : entry === "done",
    ).length;
    const missing = Math.max(0, total - entries.length);
    return {
      total,
      done: Math.min(total, explicitDone + (columnId === "done" ? missing : 0)),
    };
  }

  return { total, done: columnId === "done" ? total : 0 };
}

/**
 * Compute priority-weighted board achievement percentage (0-100, rounded integer).
 */
export function computeBoardAchievement(tasks: any[] = []): BoardAchievementStats {
  let lowCount = 0;
  let medCount = 0;
  let highCount = 0;
  let completedScore = 0;
  let maxScore = 0;

  for (const task of tasks) {
    const priority = (task.priority ?? "low").toLowerCase().trim();
    const weight = getPriorityWeight(priority);
    const { total, done } = getOccurrenceCounts(task);

    if (priority === "high") highCount += total;
    else if (priority === "medium") medCount += total;
    else lowCount += total;

    maxScore += weight * total;
    completedScore += weight * done;
  }

  const achievement =
    maxScore > 0 ? Math.round((completedScore / maxScore) * 100) : 0;

  return {
    lowCount,
    medCount,
    highCount,
    completedScore,
    maxScore,
    achievement,
  };
}
