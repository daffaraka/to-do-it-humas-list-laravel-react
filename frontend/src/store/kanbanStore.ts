"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Card, ColumnId, Department, ActiveDepartmentType, Board, CardLabel } from '../types';
import { AVAILABLE_LABELS } from '../types';
import api, { cachedGet } from '../lib/api';

export type ViewMode = 'kanban' | 'calendar';

let globalLabels: CardLabel[] = []; // Store fetched labels for the formatter to use

const formatTasksWithLabels = (tasks: any[]) => {
  return tasks.map(task => ({
    ...task,
    labels: (task.labels || []).map((tl: any) => {
      if (tl.name && tl.color) return tl;
      const labelId = tl.label_id || tl.id;
      const found = globalLabels.find(l => l.id === labelId) || AVAILABLE_LABELS.find(l => l.id === labelId);
      return found || { id: labelId, name: 'Unknown', color: 'bg-gray-400 text-white' };
    })
  }));
};

let fetchDepartmentsPromise: Promise<void> | null = null;
let fetchBoardsPromise: Promise<void> | null = null;
let fetchCardsPromises: Record<string, Promise<void> | undefined> = {};
let fetchAllCardsPromise: Promise<void> | null = null;
let fetchCardsByDateRangePromise: Promise<void> | null = null;
let fetchMyJobsPromise: Promise<void> | null = null;

interface KanbanState {
  departments: Department[];
  boards: Board[];
  activeBoardId: string | null;
  cards: Card[];
  myJobs: Card[];
  searchQuery: string;
  filterLabel: string | null;
  filterPic: string | null;
  filterPriority: string | null;
  activeDepartment: ActiveDepartmentType;
  viewMode: ViewMode;
  isDarkMode: boolean;
  isLoading: boolean;
  isBoardsLoading: boolean;
  isCardsLoading: boolean;
  isMyJobsLoading: boolean;
  error: string | null;
  labels: CardLabel[];
  
  // Actions
  fetchLabels: () => Promise<void>;
  fetchDepartments: () => Promise<void>;
  fetchBoards: () => Promise<void>;
  createBoard: (title: string, description?: string, kpiId?: string, startDate?: string, targetDate?: string, departmentId?: string, kategoriProgramId?: string, kondisiAktual?: string, targetAkhirTahun?: string, outputAkhir?: string, prioritas?: string, bobot?: number | string) => Promise<void>;
  updateBoard: (id: string, updates: Partial<Board>) => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
  setActiveBoardId: (boardId: string | null) => void;
  fetchCards: (boardId: string) => Promise<void>;
  fetchAllCards: (compact?: boolean) => Promise<void>;
  fetchCardsByDateRange: (startDate: string, endDate: string) => Promise<void>;
  fetchMyJobs: () => Promise<void>;
  addCard: (title: string, columnId: ColumnId, extraData?: Partial<Card>) => Promise<void>;
  updateCard: (id: string, updates: Partial<Card>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  moveCard: (cardId: string, toColumnId: ColumnId, saveToDb?: boolean, rollbackCards?: Card[]) => Promise<void>;
  reorderCards: (activeId: string, overId: string, rollbackCards?: Card[], forceSaveActive?: boolean) => Promise<void>;
  restoreCards: (cards: Card[]) => void;
  setSearchQuery: (query: string) => void;
  setFilterLabel: (labelId: string | null) => void;
  setFilterPic: (picId: string | null) => void;
  setFilterPriority: (priority: string | null) => void;
  setActiveDepartment: (department: ActiveDepartmentType) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleDarkMode: () => void;
  getFilteredCards: (columnId: ColumnId) => Card[];
}

export const useKanban = create<KanbanState>()(
  persist(
    (set, get) => ({
      departments: [],
      boards: [],
      activeBoardId: null,
      cards: [],
      myJobs: [],
      searchQuery: '',
      filterLabel: null,
      filterPic: null,
      filterPriority: null,
      activeDepartment: 'All',
      viewMode: 'kanban',
      isDarkMode: false,
      isLoading: false,
      isBoardsLoading: false,
      isCardsLoading: false,
      isMyJobsLoading: false,
      error: null,
      labels: [],

      fetchLabels: async () => {
        try {
          const response = await cachedGet<CardLabel[]>('/labels');
          globalLabels = response.data;
          set({ labels: response.data });
        } catch (err) {
          console.error('Failed to fetch labels', err);
        }
      },

      fetchDepartments: async () => {
        if (fetchDepartmentsPromise) {
          await fetchDepartmentsPromise;
          return;
        }

        fetchDepartmentsPromise = cachedGet<Department[]>('/departments')
          .then((response) => {
            const departments = response.data;
            const currentActive = get().activeDepartment;
            if (currentActive !== 'all' && !departments.some((d: any) => d.id === currentActive)) {
              set({ departments, activeDepartment: 'all' });
            } else {
              set({ departments });
            }
          })
          .catch((err) => {
            console.error('Failed to fetch departments', err);
          })
          .finally(() => {
            fetchDepartmentsPromise = null;
          });

        await fetchDepartmentsPromise;
      },

      fetchBoards: async () => {
        if (fetchBoardsPromise) {
          await fetchBoardsPromise;
          return;
        }

        set({ isBoardsLoading: true, error: null });
        fetchBoardsPromise = cachedGet<Board[]>('/boards')
          .then((response) => {
            set({ boards: response.data, isBoardsLoading: false });
          })
          .catch((err: any) => {
            set({ error: err.message, isBoardsLoading: false });
          })
          .finally(() => {
            fetchBoardsPromise = null;
          });

        await fetchBoardsPromise;
      },

      createBoard: async (title, description, kpiId, startDate, targetDate, departmentId, kategoriProgramId, kondisiAktual, targetAkhirTahun, outputAkhir, prioritas, bobot) => {
        try {
          const payload: any = { title };
          if (description) payload.description = description;
          if (kpiId) payload.kpi_id = kpiId;
          if (startDate) payload.startDate = startDate;
          if (targetDate) payload.targetDate = targetDate;
          if (departmentId) payload.departmentId = departmentId;
          if (kategoriProgramId) payload.kategoriProgramId = kategoriProgramId;
          if (kondisiAktual) payload.kondisiAktual = kondisiAktual;
          if (targetAkhirTahun) payload.targetAkhirTahun = targetAkhirTahun;
          if (outputAkhir) payload.outputAkhir = outputAkhir;
          if (prioritas) payload.prioritas = prioritas;
          if (bobot !== undefined && bobot !== "") payload.bobotBoard = bobot;
          const response = await api.post('/boards', payload);
          set((state) => ({ boards: [response.data, ...state.boards] }));
        } catch (err: any) {
          console.error('Failed to create board', err);
        }
      },

      deleteBoard: async (id) => {
        try {
          await api.delete(`/boards/${id}`);
          set((state) => ({ 
            boards: state.boards.filter(b => b.id !== id),
            cards: state.cards.filter(c => c.boardId !== id)
          }));
        } catch (err) {
          console.error('Failed to delete board', err);
          throw err;
        }
      },

      updateBoard: async (id, updates) => {
        try {
          const response = await api.patch(`/boards/${id}`, updates);
          set((state) => ({
            boards: state.boards.map(b => b.id === id ? { ...b, ...response.data } : b)
          }));
        } catch (err) {
          console.error('Failed to update board', err);
          throw err;
        }
      },

      setActiveBoardId: (boardId) => {
        set({ activeBoardId: boardId });
      },

      fetchCards: async (boardId: string) => {
        const existingPromise = fetchCardsPromises[boardId];
        if (existingPromise) {
          await existingPromise;
          return;
        }

        set({ isLoading: true, isCardsLoading: true, error: null });
        fetchCardsPromises[boardId] = cachedGet<any[]>(`/tasks?boardId=${boardId}`)
          .then((response) => {
            set({ cards: formatTasksWithLabels(response.data), isLoading: false, isCardsLoading: false });
          })
          .catch((err: any) => {
            set({ error: err.message, isLoading: false, isCardsLoading: false });
          })
          .finally(() => {
            delete fetchCardsPromises[boardId];
          });
          
        await fetchCardsPromises[boardId];
      },

      fetchCardsByDateRange: async (startDate: string, endDate: string) => {
        if (fetchCardsByDateRangePromise) {
          await fetchCardsByDateRangePromise;
          return;
        }

        set({ isLoading: true, isCardsLoading: true, error: null });
        fetchCardsByDateRangePromise = cachedGet<any[]>(`/tasks?start_date=${startDate}&end_date=${endDate}`)
          .then((response) => {
            set({ cards: formatTasksWithLabels(response.data), isLoading: false, isCardsLoading: false });
          })
          .catch((err: any) => {
            set({ error: err.message, isLoading: false, isCardsLoading: false });
          })
          .finally(() => {
            fetchCardsByDateRangePromise = null;
          });
          
        await fetchCardsByDateRangePromise;
      },

      fetchAllCards: async (compact = false) => {
        if (fetchAllCardsPromise) {
          await fetchAllCardsPromise;
          return;
        }

        const endpoint = compact ? '/tasks?compact=1' : '/tasks';
        set({ isLoading: true, isCardsLoading: true, error: null });
        fetchAllCardsPromise = cachedGet<any[]>(endpoint)
          .then((response) => {
            set({ cards: formatTasksWithLabels(response.data), isLoading: false, isCardsLoading: false });
          })
          .catch((err: any) => {
            set({ error: err.message, isLoading: false, isCardsLoading: false });
          })
          .finally(() => {
            fetchAllCardsPromise = null;
          });
          
        await fetchAllCardsPromise;
      },

      fetchMyJobs: async () => {
        if (fetchMyJobsPromise) {
          await fetchMyJobsPromise;
          return;
        }

        set({ isMyJobsLoading: true, error: null });
        fetchMyJobsPromise = cachedGet<any[]>('/tasks/my-jobs')
          .then((response) => {
            set({ myJobs: formatTasksWithLabels(response.data), isMyJobsLoading: false });
          })
          .catch((err: any) => {
            set({ error: err.message, isMyJobsLoading: false });
          })
          .finally(() => {
            fetchMyJobsPromise = null;
          });
          
        await fetchMyJobsPromise;
      },

      addCard: async (title, columnId, extraData) => {
        try {
          const activeBoardId = get().activeBoardId;
          if (!activeBoardId) return;

          const targetDepartmentId = extraData?.departmentId || (get().activeDepartment === 'all' ? get().departments[0]?.id : get().activeDepartment);
          const response = await api.post('/tasks', {
            title,
            columnId,
            boardId: activeBoardId,
            departmentId: targetDepartmentId,
            ...extraData,
          });
          set((state) => ({ cards: [...state.cards, response.data] }));
        } catch (err: any) {
          console.error('Failed to add card', err);
        }
      },

      updateCard: async (id, updates) => {
        // Optimistic UI update
        const previousCards = get().cards;
        set((state) => ({
          cards: state.cards.map((card) =>
            card.id === id ? { ...card, ...updates, updatedAt: new Date().toISOString() } as Card : card
          ),
        }));

        try {
          const apiUpdates = { ...updates } as any;
          if (apiUpdates.labels) {
            apiUpdates.label_ids = apiUpdates.labels.map((l: any) => l.id);
            delete apiUpdates.labels;
          }
          await api.patch(`/tasks/${id}`, apiUpdates);
        } catch (err: any) {
          console.error('Failed to update card', err);
          // Revert on failure
          set({ cards: previousCards });
        }
      },

      deleteCard: async (id) => {
        const previousCards = get().cards;
        set((state) => ({
          cards: state.cards.filter((card) => card.id !== id),
        }));

        try {
          await api.delete(`/tasks/${id}`);
        } catch (err: any) {
          console.error('Failed to delete card', err);
          set({ cards: previousCards });
        }
      },

      moveCard: async (cardId, toColumnId, saveToDb = true, rollbackCards) => {
        const previousCards = get().cards;
        const card = previousCards.find((c) => c.id === cardId);
        if (!card) return;
        
        if (card.columnId === toColumnId && !saveToDb) return;

        const targetCards = previousCards.filter(
          (c) => c.columnId === toColumnId && c.boardId === card.boardId && c.id !== cardId
        );
        const newPosition = targetCards.length;

        set((state) => ({
          cards: state.cards.map((c) => {
            if (c.id === cardId) {
              const now = new Date().toISOString();
              return { 
                ...c, 
                columnId: toColumnId, 
                position: newPosition, 
                updatedAt: now,
                ...(toColumnId === 'new' && { new_date: now }),
                ...(toColumnId === 'progress' && { proses_date: now }),
                ...(toColumnId === 'done' && { end_date: now }),
              };
            }
            return c;
          }),
        }));

        if (saveToDb) {
          try {
            await api.patch(`/tasks/${cardId}`, { columnId: toColumnId, position: newPosition });
          } catch (err: any) {
            console.error('Failed to move card', err);
            set({ cards: rollbackCards ?? previousCards });
          }
        }
      },

      reorderCards: async (activeId, overId, rollbackCards, forceSaveActive = false) => {
        const previousCards = get().cards;
        const activeCard = previousCards.find((c) => c.id === activeId);
        const overCard = previousCards.find((c) => c.id === overId);
        if (!activeCard || !overCard) return;

        const columnId = overCard.columnId;
        const columnCards = previousCards
          .filter((c) => c.columnId === columnId && c.boardId === activeCard.boardId)
          .sort((a, b) => a.position - b.position);

        const activeIdx = columnCards.findIndex((c) => c.id === activeId);
        const overIdx = columnCards.findIndex((c) => c.id === overId);

        if (activeIdx === -1 || overIdx === -1) return;

        const reordered = [...columnCards];
        const [moved] = reordered.splice(activeIdx, 1);
        reordered.splice(overIdx, 0, moved);

        const updatedPositions = new Map<string, number>();
        const changedCards = new Set<string>();
        
        reordered.forEach((card, idx) => {
          updatedPositions.set(card.id, idx);
          if (card.position !== idx) {
            changedCards.add(card.id);
          }
        });

        if (forceSaveActive && updatedPositions.has(activeId)) {
          changedCards.add(activeId);
        }

        set((state) => ({
          cards: state.cards.map((card) => {
            if (updatedPositions.has(card.id)) {
              const now = new Date().toISOString();
              const isMovedActive = forceSaveActive && card.id === activeId;
              return {
                ...card,
                columnId,
                position: updatedPositions.get(card.id)!,
                ...(isMovedActive && {
                  updatedAt: now,
                  ...(columnId === 'new' && { new_date: now }),
                  ...(columnId === 'progress' && { proses_date: now }),
                  ...(columnId === 'done' && { end_date: now }),
                }),
              };
            }
            return card;
          }),
        }));

        try {
          if (changedCards.size > 0) {
            await api.post('/tasks/reorder', {
              columnId,
              items: Array.from(changedCards).map((id) => ({
                id,
                position: updatedPositions.get(id)!,
              })),
            });
          }
        } catch (err: any) {
          console.error('Failed to reorder cards', err);
          set({ cards: rollbackCards ?? previousCards });
        }
      },

      restoreCards: (cards) => set({ cards }),

      setSearchQuery: (query) => set({ searchQuery: query }),
      setFilterLabel: (labelId) => set({ filterLabel: labelId }),
      setFilterPic: (picId) => set({ filterPic: picId }),
      setFilterPriority: (priority) => set({ filterPriority: priority }),
      setActiveDepartment: (department) => set({ activeDepartment: department }),
      setViewMode: (mode) => set({ viewMode: mode }),
      toggleDarkMode: () => {
        const nextMode = !get().isDarkMode;
        set({ isDarkMode: nextMode });
        if (nextMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      },

      getFilteredCards: (columnId) => {
        const { cards, searchQuery, filterLabel, filterPic, filterPriority } = get();
        return cards
          .filter((card) => {
            if (card.columnId !== columnId) return false;
            
            if (searchQuery) {
              const q = searchQuery.toLowerCase();
              if (
                !card.title.toLowerCase().includes(q) &&
                !card.description.toLowerCase().includes(q)
              ) {
                return false;
              }
            }
            if (filterLabel) {
              if (!card.labels.some((l) => l.id === filterLabel)) {
                return false;
              }
            }
            if (filterPic) {
              const cardPicId = card.pic && typeof card.pic === 'object' ? (card.pic as any).id : typeof card.pic === 'string' ? card.pic : (card as any).picId || (card as any).pic_id;
              if (cardPicId !== filterPic) {
                return false;
              }
            }
            if (filterPriority) {
              if (card.priority !== filterPriority) {
                return false;
              }
            }
            return true;
          })
          .sort((a, b) => a.position - b.position);
      },
    }),
    {
      name: 'kanban-ui-settings',
      partialize: (state) => ({ 
        isDarkMode: state.isDarkMode,
        viewMode: state.viewMode,
        activeDepartment: state.activeDepartment,
        activeBoardId: state.activeBoardId
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (state.isDarkMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      }
    }
  )
);
