import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { KanbanBoard } from '@/components/KanbanBoard';
import { useKanban } from '@/store/kanbanStore';
import { KanbanSkeleton } from '@/components/Skeleton';
import { useShallow } from 'zustand/react/shallow';

export default function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const { fetchCards, isCardsLoading, setActiveBoardId, activeBoardId, fetchBoards } = useKanban(
    useShallow((state) => ({
      fetchCards: state.fetchCards,
      isCardsLoading: state.isCardsLoading,
      setActiveBoardId: state.setActiveBoardId,
      activeBoardId: state.activeBoardId,
      fetchBoards: state.fetchBoards,
    })),
  );

  useEffect(() => {
    if (id) {
      setActiveBoardId(id);
      fetchCards(id);

      const currentBoards = useKanban.getState().boards;
      if (currentBoards.length === 0) {
        fetchBoards();
      }
    }

    return () => {
      setActiveBoardId(null);
    };
  }, [id, setActiveBoardId, fetchCards, fetchBoards]);

  if (isCardsLoading || activeBoardId !== id) {
    return <KanbanSkeleton />;
  }

  return <KanbanBoard />;
}
