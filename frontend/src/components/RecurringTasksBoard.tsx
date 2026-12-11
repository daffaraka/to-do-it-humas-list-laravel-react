import { useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, format, getDate, getDay, isWeekend, parseISO, startOfDay } from "date-fns";
import { id } from "date-fns/locale";
import { CalendarDays, CheckCircle2, Clock3, ListChecks, Repeat2, Star } from "lucide-react";
import type { Card, ColumnId } from "@/types";
import { useKanban } from "@/store/kanbanStore";
import { useAuthStore } from "@/store/authStore";
import { getRecurrenceEnd } from "@/lib/recurrence";

const statuses: { id: ColumnId; label: string; icon: typeof ListChecks; classes: string }[] = [
  { id: "new", label: "New", icon: ListChecks, classes: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-300" },
  { id: "progress", label: "Progress", icon: Clock3, classes: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300" },
  { id: "done", label: "Selesai", icon: CheckCircle2, classes: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
];

const BOARD_ACCURACY_STORAGE_KEY = "timepro-board-accuracy-ratings";

const parseTaskDate = (value?: string | null) => {
  if (!value) return null;
  const normalized = value.includes(" ") && !value.includes("T") ? value.replace(" ", "T") : value;
  return startOfDay(normalized.includes("T") ? parseISO(normalized) : new Date(`${normalized}T00:00:00`));
};

const occurrenceDates = (card: Card) => {
  const start = parseTaskDate(card.requestDate);
  if (!start) return [];
  const end = getRecurrenceEnd(start, parseTaskDate(card.dueDate), card.recurrence!);
  const dates: Date[] = [];
  let cursor = start;

  while (cursor <= end) {
    if (
      (card.recurrence === "daily" && !isWeekend(cursor)) ||
      (card.recurrence === "weekly" && getDay(cursor) === getDay(start)) ||
      (card.recurrence === "monthly" && getDate(cursor) === getDate(start))
    ) {
      dates.push(cursor);
    }
    cursor = addDays(cursor, 1);
  }

  return dates;
};

export function RecurringTasksBoard({ cards }: { cards: Card[] }) {
  const updateCard = useKanban((state) => state.updateCard);
  const user = useAuthStore((state) => state.user);
  const [localStatuses, setLocalStatuses] = useState<Record<string, Record<string, any>>>({});
  const [accuracyRatings, setAccuracyRatings] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(BOARD_ACCURACY_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  });

  const recurringCards = useMemo(
    () => cards.filter((card) => Boolean(card.recurrence)),
    [cards],
  );

  const getOccurrenceStatus = (card: Card, date: Date) => {
    const key = format(date, "yyyy-MM-dd");
    const stored = localStatuses[card.id]?.[key] || card.recurrenceStatuses?.[key];
    if (stored && typeof stored === "object") return stored;
    return { status: stored || card.columnId || "new" as ColumnId };
  };

  const getStatus = (card: Card, date: Date): ColumnId =>
    getOccurrenceStatus(card, date).status;

  const isLate = (card: Card, date: Date) => {
    const occurrence = getOccurrenceStatus(card, date);
    if (occurrence.status !== "done") return false;
    if (occurrence.completedAt) {
      return startOfDay(new Date(occurrence.completedAt)).getTime() > date.getTime();
    }
    return startOfDay(new Date()).getTime() > date.getTime();
  };

  const getDeadlineLabel = (card: Card, date: Date) => {
    const status = getStatus(card, date);
    if (status === "done") {
      return isLate(card, date) ? "Selesai terlambat" : "Selesai tepat waktu";
    }
    const days = differenceInCalendarDays(date, startOfDay(new Date()));
    if (days < 0) return `Terlambat ${Math.abs(days)} hari`;
    if (days === 0) return "Batas selesai hari ini";
    return `Target selesai ${format(date, "dd MMM yyyy", { locale: id })}`;
  };

  const getAccuracyStars = (card: Card) =>
    Math.min(5, Math.max(1, Number(accuracyRatings[card.boardId] || 5)));

  const updateAccuracyStars = (card: Card, stars: number) => {
    setAccuracyRatings((current) => {
      const next = { ...current, [card.boardId]: stars };
      try {
        window.localStorage.setItem(BOARD_ACCURACY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Keep the rating in memory if browser storage is unavailable.
      }
      return next;
    });
  };

  const canUpdate = (card: Card) => {
    const currentUserId = String(user?.id || "");
    const picId = String(
      typeof card.pic === "object" && card.pic !== null
        ? (card.pic as any).id || (card.pic as any).user_id || ""
        : card.pic || (card as any).picId || (card as any).pic_id || "",
    );
    const isAdmin = String(user?.role?.name || "").toLowerCase() === "admin";
    const collaboratorIds = [
      ...(card.collaborators || []).map((item: any) =>
        typeof item === "object" ? item.id : item,
      ),
      ...(Array.isArray((card as any).collaboratorIds)
        ? (card as any).collaboratorIds
        : Array.isArray((card as any).collaborator_ids)
          ? (card as any).collaborator_ids
          : []),
    ].map(String);
    const isCollaborator = collaboratorIds.includes(currentUserId);
    return Boolean(currentUserId) && (isAdmin || picId === currentUserId || isCollaborator);
  };

  const setOccurrenceStatus = (card: Card, date: Date, status: ColumnId) => {
    if (!canUpdate(card)) return;
    const key = format(date, "yyyy-MM-dd");
    const previous = getOccurrenceStatus(card, date);
    const nextStatus = status === "done"
      ? { status, completedAt: new Date().toISOString(), note: previous.note }
      : { status, note: previous.note };
    setLocalStatuses((current) => ({
      ...current,
      [card.id]: { ...(current[card.id] || {}), [key]: nextStatus },
    }));
    updateCard(card.id, {
      recurrenceStatuses: {
        ...(card.recurrenceStatuses || {}),
        ...(localStatuses[card.id] || {}),
        [key]: nextStatus,
      },
    });
  };

  const setOccurrenceNote = (card: Card, date: Date, note: string) => {
    if (!canUpdate(card)) return;
    const key = format(date, "yyyy-MM-dd");
    const previous = getOccurrenceStatus(card, date);
    const nextStatus = {
      ...previous,
      note,
    };
    setLocalStatuses((current) => ({
      ...current,
      [card.id]: { ...(current[card.id] || {}), [key]: nextStatus },
    }));
    updateCard(card.id, {
      recurrenceStatuses: {
        ...(card.recurrenceStatuses || {}),
        ...(localStatuses[card.id] || {}),
        [key]: nextStatus,
      },
    });
  };

  if (recurringCards.length === 0) {
    return (
      <div className="relative z-10 flex flex-1 items-center justify-center rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 p-10 text-center text-textSecondary">
        Belum ada pekerjaan dengan pola pengulangan di board ini.
      </div>
    );
  }

  return (
    <div className="relative z-10 grid flex-1 grid-cols-1 gap-5 overflow-y-auto pb-4 xl:grid-cols-2 custom-scrollbar">
      {recurringCards.map((card) => {
        const dates = occurrenceDates(card);
        const completed = dates.filter((date) => getStatus(card, date) === "done").length;
        const picName = typeof card.pic === "object" && card.pic !== null ? (card.pic as any).name : "Tanpa PIC";
        return (
          <article key={card.id} className="overflow-hidden rounded-2xl border border-violet-500/20 bg-bgSecondary shadow-sm">
            <div className="border-b border-borderBase bg-gradient-to-r from-violet-500/10 to-indigo-500/5 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-violet-500">
                    <Repeat2 size={15} />
                    {card.recurrence === "daily" ? "Harian" : card.recurrence === "weekly" ? "Mingguan" : "Bulanan"}
                    <span className="text-textSecondary">• {dates.length} kemunculan</span>
                  </div>
                  <h3 className="text-lg font-bold text-textPrimary">{card.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-textSecondary">{card.description}</p>
                </div>
                <div className="shrink-0 rounded-xl border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-textSecondary">Selesai</div>
                  <div className="text-xl font-black text-violet-500">{completed}/{dates.length}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-textSecondary">
                <span className="inline-flex items-center gap-1 rounded-lg border border-borderBase bg-bgPrimary/60 px-2 py-1"><CalendarDays size={13} /> {format(dates[0], "dd MMM yyyy", { locale: id })}</span>
                <span className="rounded-lg border border-borderBase bg-bgPrimary/60 px-2 py-1">PIC: {picName}</span>
                <span className="rounded-lg border border-borderBase bg-bgPrimary/60 px-2 py-1 uppercase">Bobot: {card.priority}</span>
              </div>
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto p-4 custom-scrollbar">
              {dates.map((date) => {
                const status = getStatus(card, date);
                return (
                  <div key={`${card.id}-${format(date, "yyyy-MM-dd")}`} className="flex flex-col gap-3 rounded-xl border border-borderBase bg-bgPrimary/50 p-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-500">{format(date, "dd")}</div>
                      <div>
                  <label className="mb-1 block text-[11px] font-medium text-violet-600 dark:text-violet-300">
                    Deskripsi Pekerjaan
                    <input
                      type="text"
                      defaultValue={card.description || card.title}
                      onClick={(event) => event.stopPropagation()}
                      onBlur={(event) => {
                        const description = event.currentTarget.value.trim();
                        if (description && description !== card.description) {
                          updateCard(card.id, { description });
                        }
                      }}
                      className="mt-1 block w-full rounded-lg border border-violet-500/25 bg-bgSecondary px-2 py-1 text-xs font-normal text-textPrimary outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                      aria-label="Deskripsi Pekerjaan"
                    />
                  </label>
                  <div className="text-sm font-semibold text-textPrimary">{format(date, "EEEE", { locale: id })}</div>
                        <div className="text-xs text-textSecondary">{format(date, "dd MMMM yyyy", { locale: id })}</div>
                        <div className={`mt-1 text-[11px] font-semibold ${
                          getDeadlineLabel(card, date).startsWith("Terlambat") || getDeadlineLabel(card, date) === "Selesai terlambat"
                            ? "text-red-600 dark:text-red-300"
                            : getDeadlineLabel(card, date) === "Batas selesai hari ini"
                              ? "text-amber-600 dark:text-amber-300"
                              : "text-emerald-600 dark:text-emerald-300"
                        }`}>
                          {getDeadlineLabel(card, date)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isLate(card, date) && (
                        <span className="rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-300">
                          Terlambat
                        </span>
                      )}
                      <div className="flex gap-1.5">
                      {statuses.map(({ id: statusId, label, icon: Icon, classes }) => (
                        <button
                          key={statusId}
                          type="button"
                          disabled={!canUpdate(card)}
                          onClick={() => setOccurrenceStatus(card, date, statusId)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${status === statusId ? classes : "border-borderBase bg-bgSecondary text-textSecondary hover:border-violet-400"} disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          <Icon size={13} />
                          <span className="hidden sm:inline">{label}</span>
                        </button>
                      ))}
                      </div>
                    </div>
                    </div>
                    {status === "done" && (
                      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-borderBase bg-bgSecondary/70 px-2 py-1.5 text-[10px]">
                        <span className="inline-flex items-center gap-1.5 text-textSecondary">
                          Ketepatan Waktu
                          <span className="inline-flex items-center">
                            {Array.from({ length: 5 }, (_, index) => (
                              <Star
                                key={`punctuality-${index}`}
                                size={13}
                                className={index < (isLate(card, date) ? 0 : 5) ? "text-amber-500" : "text-slate-300"}
                                fill={index < (isLate(card, date) ? 0 : 5) ? "currentColor" : "none"}
                              />
                            ))}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-textSecondary">
                          Ketelitian
                          <span className="inline-flex items-center">
                            {Array.from({ length: 5 }, (_, index) => {
                              const star = index + 1;
                              const selected = star <= getAccuracyStars(card);
                              return (
                                <button
                                  key={`accuracy-${index}`}
                                  type="button"
                                  onClick={() => updateAccuracyStars(card, star)}
                                  className="rounded p-0.5 hover:bg-amber-500/10"
                                  aria-label={`Beri ${star} bintang ketelitian`}
                                >
                                  <Star
                                    size={13}
                                    className={selected ? "text-amber-500" : "text-slate-300"}
                                    fill={selected ? "currentColor" : "none"}
                                  />
                                </button>
                              );
                            })}
                          </span>
                          <span className="text-textSecondary">({getAccuracyStars(card) * 20})</span>
                        </span>
                        <label className="basis-full text-textSecondary">
                          <span className="mr-2 font-semibold">Catatan:</span>
                          <input
                            type="text"
                            defaultValue={getOccurrenceStatus(card, date).note || ""}
                            onClick={(event) => event.stopPropagation()}
                            onBlur={(event) =>
                              setOccurrenceNote(card, date, event.currentTarget.value)
                            }
                            disabled={!canUpdate(card)}
                            placeholder="Tulis catatan penilaian..."
                            className="mt-1 w-full rounded-lg border border-borderBase bg-bgPrimary px-2 py-1.5 text-[11px] text-textPrimary outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </div>
  );
}
