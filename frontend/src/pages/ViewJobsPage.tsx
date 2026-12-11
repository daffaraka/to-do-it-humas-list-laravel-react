import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useKanban } from "@/store/kanbanStore";
import { useShallow } from "zustand/react/shallow";
import { cachedGet } from "@/lib/api";
import {
  Calendar,
  CheckSquare,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { ExportTimelineButton } from "@/components/export-timeline/ExportTimelineButton";

export default function ViewJobsPage() {
  const navigate = useNavigate();
  const { cards, fetchAllCards, isCardsLoading } = useKanban(
    useShallow((state) => ({
      cards: state.cards,
      fetchAllCards: state.fetchAllCards,
      isCardsLoading: state.isCardsLoading,
    })),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedPics, setExpandedPics] = useState<Record<string, boolean>>({});
  const [picMonthFilters, setPicMonthFilters] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetchAllCards(true);
    cachedGet<any[]>('/users').then(res => setUsers(res.data)).catch(console.error);
  }, [fetchAllCards]);

  const filteredCards = useMemo(() => {
    const normalizedQuery = searchQuery.toLowerCase();
    return cards.filter((card: any) => {
      const titleMatch = card.title.toLowerCase().includes(normalizedQuery);
      const picName =
        typeof card.pic === "object" && card.pic !== null
          ? (card.pic as any).name
          : typeof card.pic === "string"
            ? card.pic
            : "";
      const collaboratorNames = Array.isArray(card.collaborators)
        ? card.collaborators.map((collaborator: any) => typeof collaborator === "object" ? collaborator?.name : collaborator).filter(Boolean)
        : [];
      const peopleMatch = [picName, ...collaboratorNames].some((name) => String(name).toLowerCase().includes(normalizedQuery));
      return titleMatch || peopleMatch;
    });
  }, [cards, searchQuery]);

  const filteredGroups = useMemo(() => {
    const groupedCards: Record<string, { userObj: any; cards: any[]; seenIds: Set<string> }> = {};

    users.forEach((user) => {
      groupedCards[user.name] = { userObj: user, cards: [], seenIds: new Set() };
    });

    const addCardToGroup = (name: string, userObj: any, card: any) => {
      if (!groupedCards[name]) {
        groupedCards[name] = { userObj, cards: [], seenIds: new Set() };
      }
      if (!groupedCards[name].seenIds.has(card.id)) {
        groupedCards[name].seenIds.add(card.id);
        groupedCards[name].cards.push(card);
      }
    };

    filteredCards.forEach((card: any) => {
      const picObj = typeof card.pic === "object" && card.pic !== null ? (card.pic as any) : null;
      const picName = picObj ? picObj.name : typeof card.pic === "string" ? card.pic : "Belum Ditugaskan";
      addCardToGroup(picName, picObj, card);

      // Collaborator juga memiliki task ini dalam workload personalnya.
      // Simpan satu kali per orang agar tidak menggandakan hitungan pada user yang sama.
      if (Array.isArray(card.collaborators)) {
        card.collaborators.forEach((collaborator: any) => {
          const collaboratorName = typeof collaborator === "object" ? collaborator?.name : collaborator;
          if (!collaboratorName || collaboratorName === picName) return;
          addCardToGroup(collaboratorName, typeof collaborator === "object" ? collaborator : null, card);
        });
      }
    });

    const normalizedQuery = searchQuery.toLowerCase();
    return Object.entries(groupedCards).filter(([picName, group]) => {
      const picMatch = picName.toLowerCase().includes(normalizedQuery);
      const hasMatchingCards = group.cards.length > 0;
      return picMatch || hasMatchingCards || searchQuery === '';
    });
  }, [filteredCards, searchQuery, users]);

  const toggleExpand = (picName: string) => {
    setExpandedPics((prev) => ({
      ...prev,
      [picName]: !prev[picName],
    }));
  };

  // Professional soft Tailwind colors for avatars
  const getAvatarColor = (name: string) => {
    const colors = [
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
      "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
      "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
      "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
      "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const priorityColors = {
    low: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 font-bold",
    medium:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 font-bold",
    high: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 font-bold",
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
      <div className="mx-auto max-w-[1920px] space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-textPrimary">
            Semua Pekerjaan (View Jobs)
          </h1>
          <p className="text-sm text-textSecondary mt-1">
            Pantau ringkasan dan detail pekerjaan berdasarkan PIC.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
            />
            <input
              type="text"
              placeholder="Cari pekerjaan atau nama PIC..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-bgSecondary border border-gray-200 dark:border-borderBase rounded-xl pl-9 pr-4 py-2 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>
          <ExportTimelineButton />
        </div>
      </div>

      {isCardsLoading ? (
        <div className="flex justify-center items-center py-20">
          <div className="text-textSecondary">Memuat pekerjaan...</div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-bgSecondary/50 rounded-2xl border border-borderBase border-dashed">
          <div className="text-textSecondary mb-2">
            Belum ada hasil yang ditemukan
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filteredGroups.map(
            ([picName, group]: [string, any]) => {
              const basePicCards = group.cards;
              const monthFilter = picMonthFilters[picName] !== undefined ? picMonthFilters[picName] : format(new Date(), 'yyyy-MM');
              const picCards = monthFilter
                ? basePicCards.filter((c: any) => {
                    const d = c.requestDate || c.dueDate || c.createdAt;
                    if (!d) return false;
                    return d.startsWith(monthFilter);
                  })
                : basePicCards;

              const nameParts = picName.trim().split(/\s+/);
              const picInitials =
                nameParts.length >= 2
                  ? (nameParts[0][0] + nameParts[1][0]).toUpperCase()
                  : picName.substring(0, 2).toUpperCase();

              const picObj = group.userObj;
              const roleName = picObj?.role?.name;
              const departmentName = picObj?.department?.name;
              const getOccurrenceCount = (card: any) =>
                Math.max(1, Number(card.recurrenceCount || 1));

              // Badges summarize the PIC's complete workload across all months.
              // The month filter remains available for the expanded task list below.
              const totalJobs = basePicCards.reduce(
                (sum: number, card: any) => sum + getOccurrenceCount(card),
                0,
              );
              const todoCount = basePicCards.reduce(
                (sum: number, card: any) => sum + (card.columnId === "new" ? getOccurrenceCount(card) : 0),
                0,
              );
              const progressCount = basePicCards.reduce(
                (sum: number, card: any) => sum + (card.columnId === "progress" ? getOccurrenceCount(card) : 0),
                0,
              );
              const doneCount = basePicCards.reduce(
                (sum: number, card: any) => sum + (card.columnId === "done" ? getOccurrenceCount(card) : 0),
                0,
              );

              const isExpanded = expandedPics[picName] || false;

              return (
                <div
                  key={picName}
                  className="bg-bgSecondary border border-borderBase p-5 rounded-3xl shadow-sm flex flex-col h-max transition-all duration-300 hover:shadow-md"
                >
                  {/* Person Header (Clickable to toggle) */}
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer group"
                    onClick={() => toggleExpand(picName)}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 shrink-0 rounded-2xl ${getAvatarColor(picName)} flex items-center justify-center text-lg font-bold transform group-hover:scale-105 transition-transform duration-300`}
                      >
                        {picInitials}
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-textPrimary group-hover:text-indigo-600 transition-colors">
                          {picName}
                        </h2>
                        {(roleName || departmentName) && (
                          <div className="flex flex-wrap items-center gap-2 mt-1.5 mb-3">
                            {departmentName && (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-black text-white border border-gray-800 shadow-sm">
                                {departmentName}
                              </span>
                            )}
                            {roleName && (
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-black text-sky-300 border border-gray-800 shadow-sm">
                                {roleName}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-500/20">
                            Total Jobs: {totalJobs}
                          </span>
                          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border border-blue-500/20">
                            To Do: {todoCount}
                          </span>
                          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/20">
                            Progress: {progressCount}
                          </span>
                          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/20">
                            Done: {doneCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-2 bg-bgGlass rounded-lg text-textSecondary group-hover:text-textPrimary transition-colors sm:self-center self-end">
                      {isExpanded ? (
                        <ChevronUp size={20} />
                      ) : (
                        <ChevronDown size={20} />
                      )}
                    </div>
                  </div>

                  {/* Person's Tasks (Expanded View) */}
                  {isExpanded && (
                    <div className="mt-5 pt-5 border-t border-borderBase flex-1 flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="flex justify-end mb-2">
                        <input 
                          type="month"
                          value={picMonthFilters[picName] !== undefined ? picMonthFilters[picName] : format(new Date(), 'yyyy-MM')}
                          onChange={(e) => setPicMonthFilters(prev => ({ ...prev, [picName]: e.target.value }))}
                          onClick={(e) => {
                            try { e.currentTarget.showPicker(); } catch (err) {}
                          }}
                          className="bg-white dark:bg-bgSecondary border-2 border-gray-400 dark:border-gray-500 rounded-lg px-4 py-2 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer min-w-[160px] shadow-sm hover:border-indigo-400 transition-colors"
                          title="Filter berdasarkan bulan"
                        />
                      </div>
                      <div className="space-y-3">
                        {picCards.map((card: any) => {
                        const checklist = card.checklist || [];
                        const completedChecklist = checklist.filter(
                          (item: any) => item.completed,
                        ).length;
                        const pColor =
                          priorityColors[
                            card.priority as keyof typeof priorityColors
                          ] || priorityColors.low;

                        // Status Label Colors
                        const statusColors: Record<string, string> = {
                          new: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
                          progress:
                            "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
                          done: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                        };
                        const sColor =
                          statusColors[card.columnId] || statusColors["new"];
                        const statusText =
                          card.columnId === "new"
                            ? "To Do"
                            : card.columnId === "progress"
                              ? "Progress"
                              : "Done";

                        return (
                          <div
                            key={card.id}
                            onClick={() => {
                              const boardId =
                                card.board_id || card.boardId || card.board?.id;
                              if (boardId) navigate(`/board/${boardId}`);
                            }}
                            className="bg-bgGlass border border-gray-300 dark:border-gray-600 p-4 rounded-xl hover:border-indigo-500/50 transition-colors shadow-sm cursor-pointer hover:shadow-md"
                          >
                            <div className="flex justify-between items-start gap-3 mb-2">
                              <h3 className="text-sm font-semibold text-textPrimary leading-snug line-clamp-2">
                                {card.title}
                              </h3>
                              <div className="flex gap-2 shrink-0">
                                <span
                                  className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-sm ${pColor}`}
                                >
                                  {card.priority}
                                </span>
                                <span
                                  className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${sColor}`}
                                >
                                  {statusText}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mt-3">
                              {checklist.length > 0 && (
                                <div className="text-[11px] font-semibold text-textSecondary bg-bgSecondary border border-borderBase px-2 py-1 rounded-md">
                                  {completedChecklist}/{checklist.length}{" "}
                                  Selesai
                                </div>
                              )}
                              {card.requestDate && (
                                <div
                                  className="text-[11px] font-semibold text-textSecondary bg-bgSecondary border border-borderBase px-2 py-1 rounded-md"
                                  title="Target Tanggal"
                                >
                                  <span className="text-textPrimary mr-1">
                                    Tgt:
                                  </span>
                                  {new Date(
                                    card.requestDate,
                                  ).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </div>
                              )}
                              {card.dueDate && (
                                <div
                                  className="text-[11px] font-semibold text-textSecondary bg-bgSecondary border border-borderBase px-2 py-1 rounded-md"
                                  title="Tanggal Selesai"
                                >
                                  <span className="text-textPrimary mr-1">
                                    Bts:
                                  </span>
                                  {new Date(card.dueDate).toLocaleDateString(
                                    "id-ID",
                                    {
                                      day: "numeric",
                                      month: "short",
                                    },
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  )}
                </div>
              );
            },
          )}
        </div>
      )}
      </div>
    </div>
  );
}
