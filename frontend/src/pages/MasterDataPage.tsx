import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CardModal } from "@/components/modal/CardModal";
import { MasterDataModal } from "@/components/modal/MasterDataModal";
import { MasterBoardModal } from "@/components/master-data/MasterBoardModal";
import { MasterDataTabs } from "@/components/master-data/MasterDataTabs";
import { MasterDataTable } from "@/components/master-data/MasterDataTable";
import {
  getMasterColumns,
  getMasterFacetFilters,
} from "@/components/master-data/MasterDataColumns";
import {
  isMasterTabId,
  type MasterBoardItem,
  type MasterRecord,
  type MasterTabId,
  type MasterTaskItem,
} from "@/components/master-data/masterDataTypes";
import { useMasterData } from "@/components/master-data/useMasterData";
import { useAuthStore } from "@/store/authStore";
import { useKanban } from "@/store/kanbanStore";
import type { Card } from "@/types";

function toTaskCard(task: MasterTaskItem): Card {
  return {
    id: task.id,
    title: task.title,
    description: task.description || "",
    documentLink: task.documentLink || "",
    requestDate: task.requestDate || null,
    pic: (task.pic as unknown as string) || task.picId || "",
    columnId: task.columnId,
    boardId: task.boardId,
    departmentId: task.departmentId,
    department: task.department || undefined,
    position: task.position ?? 0,
    labels: task.labels || [],
    checklist: task.checklist || [],
    dueDate: task.dueDate || null,
    recurrence: task.recurrence || null,
    recurrenceCount: task.recurrenceCount,
    recurrenceStatuses: task.recurrenceStatuses || null,
    priority: task.priority || "low",
    createdAt: task.createdAt || "",
    updatedAt: task.updatedAt || "",
    collaborators: task.collaborators,
  };
}

export default function MasterDataPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: MasterTabId = isMasterTabId(tabParam) ? tabParam : "users";

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterRecord | null>(null);
  const user = useAuthStore((state) => state.user);
  const departments = useKanban((state) => state.departments);
  const isAdmin = user?.role?.name?.toLowerCase() === "admin";

  useEffect(() => {
    if (!isMasterTabId(tabParam)) {
      const next = new URLSearchParams(searchParams);
      next.set("tab", "users");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, tabParam]);

  const {
    tabConfig,
    data,
    serverTotal,
    setServerQuery,
    collaborators,
    loading,
    error,
    fetchData,
    deleteItem,
    fetchTaskDetail,
    refreshAfterMutation,
  } = useMasterData(activeTab);

  const handleSelectTab = useCallback(
    (nextTab: MasterTabId) => {
      setIsModalOpen(false);
      setEditingItem(null);
      const next = new URLSearchParams(searchParams);
      next.set("tab", nextTab);
      setSearchParams(next);
    },
    [searchParams, setSearchParams],
  );

  const handleAdd = useCallback(() => {
    if (!tabConfig.allowCreate) return;
    setEditingItem(null);
    setIsModalOpen(true);
  }, [tabConfig.allowCreate]);

  const handleEdit = useCallback(
    async (item: MasterRecord) => {
      if (activeTab === "tasks") {
        try {
          const detail = await fetchTaskDetail(item.id);
          setEditingItem(detail);
          setIsModalOpen(true);
        } catch {
          alert("Gagal memuat detail task.");
        }
        return;
      }
      setEditingItem(item);
      setIsModalOpen(true);
    },
    [activeTab, fetchTaskDetail],
  );

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const columns = useMemo(
    () =>
      getMasterColumns(activeTab, {
        isAdmin,
        allowDelete: tabConfig.allowDelete,
        onEdit: (item) => void handleEdit(item),
        onDelete: deleteItem,
      }),
    [activeTab, deleteItem, handleEdit, isAdmin, tabConfig.allowDelete],
  );

  const facetFilters = useMemo(
    () =>
      getMasterFacetFilters(activeTab, data, {
        collaborators,
        departments,
      }),
    [activeTab, collaborators, data, departments],
  );

  const canCreate =
    (isAdmin || activeTab === "kpis" || activeTab === "boards") &&
    tabConfig.allowCreate;

  return (
    <div className="flex-1 overflow-y-auto bg-bgPrimary">
      <div className="mx-auto w-full max-w-[1680px] 2xl:max-w-[1920px] min-w-0 space-y-6 px-3 py-5 sm:px-5 sm:py-8 md:px-6 xl:px-8 2xl:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Kembali ke beranda"
            className="rounded-lg p-2 text-textSecondary transition-colors hover:bg-bgGlass hover:text-textPrimary"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-textPrimary sm:text-2xl">
              Master Data
            </h1>
            <p className="text-xs text-textSecondary sm:text-sm">
              Kelola pengguna, departemen, jabatan, WIG, board, task, kategori
              program, bobot, dan label
            </p>
          </div>
        </div>

        <MasterDataTabs activeTab={activeTab} onSelectTab={handleSelectTab} />

        <MasterDataTable
          key={activeTab}
          tabId={activeTab}
          title={tabConfig.title}
          data={data}
          columns={columns}
          loading={loading}
          error={error}
          searchPlaceholder={tabConfig.searchPlaceholder}
          facetFilters={facetFilters}
          enableDateFilter={Boolean(tabConfig.enableDateFilter)}
          serverTotal={tabConfig.serverSide ? (serverTotal ?? 0) : undefined}
          onServerQueryChange={tabConfig.serverSide ? setServerQuery : undefined}
          canCreate={canCreate}
          onAdd={handleAdd}
          onRetry={fetchData}
        />
      </div>

      {isModalOpen && activeTab === "boards" && (
        <MasterBoardModal
          initialData={editingItem as MasterBoardItem | null}
          onClose={closeModal}
          onSuccess={() => {
            closeModal();
            void refreshAfterMutation();
          }}
        />
      )}

      {isModalOpen && activeTab === "tasks" && editingItem && (
        <CardModal
          card={toTaskCard(editingItem as MasterTaskItem)}
          onClose={() => {
            closeModal();
            void refreshAfterMutation();
          }}
        />
      )}

      {isModalOpen &&
        activeTab !== "boards" &&
        activeTab !== "tasks" && (
          <MasterDataModal
            type={activeTab}
            initialData={editingItem}
            onClose={closeModal}
            onSuccess={() => {
              closeModal();
              void refreshAfterMutation();
            }}
          />
        )}
    </div>
  );
}
