import { useState, useEffect, useCallback } from "react";
import api, { cachedGet } from "@/lib/api";
import { useKanban } from "@/store/kanbanStore";
import { useTaskWeightStore } from "@/store/taskWeightStore";
import {
  MASTER_TABS,
  type MasterRecord,
  type MasterTabConfig,
  type MasterTabId,
} from "./masterDataTypes";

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

export function useMasterData(activeTab: MasterTabId) {
  const [data, setData] = useState<MasterRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fetchDepartments = useKanban((state) => state.fetchDepartments);
  const fetchLabels = useKanban((state) => state.fetchLabels);
  const fetchBoards = useKanban((state) => state.fetchBoards);
  const fetchWeights = useTaskWeightStore((state) => state.fetchWeights);

  const tabConfig: MasterTabConfig =
    MASTER_TABS.find((tab) => tab.id === activeTab) || MASTER_TABS[0];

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
    setLoading(true);
    setError("");
    try {
      const response = await cachedGet<MasterRecord[]>(tabConfig.endpoint);
      setData(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(extractErrorMessage(err, "Gagal memuat data"));
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [tabConfig.endpoint]);

  useEffect(() => {
    fetchData();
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

  const refreshAfterMutation = useCallback(async () => {
    await syncSharedStores();
    await fetchData();
  }, [fetchData, syncSharedStores]);

  return {
    tabConfig,
    data,
    loading,
    error,
    fetchData,
    deleteItem,
    refreshAfterMutation,
  };
}
