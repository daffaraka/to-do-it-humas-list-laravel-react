import { useState, useEffect, useCallback } from "react";
import api, { cachedGet } from "@/lib/api";
import { useKanban } from "@/store/kanbanStore";
import { useTaskWeightStore } from "@/store/taskWeightStore";
import {
  MASTER_TABS,
  type MasterRecord,
  type MasterServerQuery,
  type MasterTabConfig,
  type MasterTabId,
  type MasterTaskItem,
  type PaginatedResponse,
} from "./masterDataTypes";

export const INITIAL_SERVER_QUERY: MasterServerQuery = {
  page: 1,
  perPage: 10,
  search: "",
  picId: "",
  departmentId: "",
  dateFrom: "",
  dateTo: "",
  sortBy: "",
  sortDir: "desc",
};

interface CollaboratorRef {
  id: string;
  name: string;
}

interface ScopedMasterData {
  tab: MasterTabId;
  items: MasterRecord[];
  total?: number;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === "object" && err !== null) {
    const maybeAxios = err as {
      response?: { data?: { message?: string; error?: string } };
      message?: string;
    };
    return (
      maybeAxios.response?.data?.message ||
      maybeAxios.response?.data?.error ||
      maybeAxios.message ||
      fallback
    );
  }
  return fallback;
}

function buildTasksQueryUrl(query: MasterServerQuery): string {
  const params = new URLSearchParams();
  params.set("paginate", "1");
  params.set("owned_only", "1");
  params.set("page", String(query.page));
  params.set("per_page", String(query.perPage));
  if (query.search) params.set("search", query.search);
  if (query.picId) params.set("pic_id", query.picId);
  if (query.departmentId) params.set("department_id", query.departmentId);
  if (query.dateFrom) params.set("date_from", query.dateFrom);
  if (query.dateTo) params.set("date_to", query.dateTo);
  if (query.sortBy) {
    params.set("sort_by", query.sortBy);
    params.set("sort_dir", query.sortDir);
  }
  return `/tasks?${params.toString()}`;
}

export function useMasterData(activeTab: MasterTabId) {
  const [scopedData, setScopedData] = useState<ScopedMasterData>({
    tab: activeTab,
    items: [],
    total: undefined,
  });
  const [serverQuery, setServerQuery] = useState<MasterServerQuery>(
    INITIAL_SERVER_QUERY,
  );
  const [collaborators, setCollaborators] = useState<CollaboratorRef[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fetchDepartments = useKanban((state) => state.fetchDepartments);
  const fetchLabels = useKanban((state) => state.fetchLabels);
  const fetchBoards = useKanban((state) => state.fetchBoards);
  const fetchWeights = useTaskWeightStore((state) => state.fetchWeights);

  const tabConfig: MasterTabConfig =
    MASTER_TABS.find((tab) => tab.id === activeTab) || MASTER_TABS[0];

  useEffect(() => {
    if (activeTab !== "tasks") return;
    setServerQuery(INITIAL_SERVER_QUERY);
    cachedGet<CollaboratorRef[]>("/users/collaborators")
      .then((res) =>
        setCollaborators(Array.isArray(res.data) ? res.data : []),
      )
      .catch(() => setCollaborators([]));
  }, [activeTab]);

  const syncSharedStores = useCallback(async () => {
    if (activeTab === "departments") {
      await fetchDepartments();
    } else if (activeTab === "labels") {
      await fetchLabels();
    } else if (activeTab === "boards") {
      await fetchBoards();
    } else if (activeTab === "task-weights") {
      await fetchWeights();
    }
  }, [activeTab, fetchBoards, fetchDepartments, fetchLabels, fetchWeights]);

  const fetchData = useCallback(async () => {
    let isCancelled = false;
    setLoading(true);
    setError("");
    try {
      if (tabConfig.serverSide) {
        const url = buildTasksQueryUrl(serverQuery);
        const response = await cachedGet<PaginatedResponse<MasterRecord>>(url);
        if (isCancelled) return;
        const payload = response.data;
        setScopedData({
          tab: activeTab,
          items: Array.isArray(payload?.data) ? payload.data : [],
          total: typeof payload?.total === "number" ? payload.total : 0,
        });
      } else {
        const response = await cachedGet<MasterRecord[]>(tabConfig.endpoint);
        if (isCancelled) return;
        setScopedData({
          tab: activeTab,
          items: Array.isArray(response.data) ? response.data : [],
          total: undefined,
        });
      }
    } catch (err) {
      if (isCancelled) return;
      setError(extractErrorMessage(err, "Gagal memuat data"));
      setScopedData({ tab: activeTab, items: [], total: undefined });
    } finally {
      if (!isCancelled) setLoading(false);
    }
    return () => {
      isCancelled = true;
    };
  }, [activeTab, serverQuery, tabConfig.endpoint, tabConfig.serverSide]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void fetchData().then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
    };
  }, [fetchData]);

  const deleteItem = useCallback(
    async (id: string) => {
      if (!tabConfig.allowDelete) return;
      if (!window.confirm("Yakin ingin menghapus data ini?")) return;
      try {
        await api.delete(`/${activeTab}/${id}`);
        await syncSharedStores();
        await fetchData();
      } catch (err) {
        alert(extractErrorMessage(err, "Gagal menghapus data"));
      }
    },
    [activeTab, fetchData, syncSharedStores, tabConfig.allowDelete],
  );

  const fetchTaskDetail = useCallback(
    async (id: string): Promise<MasterTaskItem> => {
      const response = await api.get<MasterTaskItem>(`/tasks/${id}`);
      return response.data;
    },
    [],
  );

  const refreshAfterMutation = useCallback(async () => {
    await syncSharedStores();
    await fetchData();
  }, [fetchData, syncSharedStores]);

  const updateServerQuery = useCallback((next: MasterServerQuery) => {
    setServerQuery((prev) => {
      if (
        prev.page === next.page &&
        prev.perPage === next.perPage &&
        prev.search === next.search &&
        prev.picId === next.picId &&
        prev.departmentId === next.departmentId &&
        prev.dateFrom === next.dateFrom &&
        prev.dateTo === next.dateTo &&
        prev.sortBy === next.sortBy &&
        prev.sortDir === next.sortDir
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const isTabMatched = scopedData.tab === activeTab;

  return {
    tabConfig,
    data: isTabMatched ? scopedData.items : [],
    serverTotal: isTabMatched ? scopedData.total : undefined,
    serverQuery,
    setServerQuery: updateServerQuery,
    collaborators,
    loading: loading || !isTabMatched,
    error: isTabMatched ? error : "",
    fetchData,
    deleteItem,
    fetchTaskDetail,
    refreshAfterMutation,
  };
}
