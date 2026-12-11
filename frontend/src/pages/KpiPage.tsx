import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { KpiDashboard } from "@/pages_old/KpiDashboard";
import { KpiDepartmentOverview } from "@/components/KpiDepartmentOverview";
import { useKpiStore } from "@/store/kpiStore";
import { useKanban } from "@/store/kanbanStore";
import { cachedGet } from "@/lib/api";
import { useShallow } from "zustand/react/shallow";

export default function KpiPage() {
  const { departmentId } = useParams<{ departmentId?: string }>();
  const navigate = useNavigate();
  const selectedDepartmentId = departmentId || null;
  const [users, setUsers] = useState<any[]>([]);
  const [isOverviewLoading, setIsOverviewLoading] = useState(true);
  const { kpis, fetchKpis } = useKpiStore(
    useShallow((state) => ({
      kpis: state.kpis,
      fetchKpis: state.fetchKpis,
    })),
  );
  const { boards, departments, fetchBoards, fetchDepartments } = useKanban(
    useShallow((state) => ({
      boards: state.boards,
      departments: state.departments,
      fetchBoards: state.fetchBoards,
      fetchDepartments: state.fetchDepartments,
    })),
  );

  useEffect(() => {
    setIsOverviewLoading(true);
    Promise.all([
      fetchKpis(),
      fetchBoards(),
      fetchDepartments(),
      cachedGet<any[]>("/users").then((response) => setUsers(Array.isArray(response.data) ? response.data : [])),
    ]).finally(() => setIsOverviewLoading(false));
  }, [fetchBoards, fetchDepartments, fetchKpis]);

  const handleSelectDepartment = (nextDepartmentId: string) => {
    navigate(`/kpi/${nextDepartmentId}`);
  };

  if (selectedDepartmentId) {
    const selectedDepartment =
      selectedDepartmentId === "all"
        ? { id: "all", name: "Semua Departemen" }
        : departments.find((department) => department.id === selectedDepartmentId);
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-borderBase bg-bgPrimary px-4 py-3 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1920px] items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("/kpi")}
              className="inline-flex items-center gap-2 rounded-xl border border-borderBase bg-bgSecondary px-3 py-2 text-sm font-semibold text-textSecondary transition hover:border-indigo-400 hover:text-indigo-500"
            >
              <ArrowLeft size={16} />
              Klasifikasi Departemen
            </button>
            <span className="hidden text-sm font-semibold text-textSecondary sm:block">
              {selectedDepartment?.name || "Dashboard KPI"}
            </span>
          </div>
        </div>
        <KpiDashboard
          viewType="all"
          initialDepartmentId={selectedDepartmentId}
          onDepartmentChange={handleSelectDepartment}
        />
      </div>
    );
  }

  return (
    <KpiDepartmentOverview
      departments={departments}
      kpis={kpis}
      boards={boards}
      users={users}
      isLoading={isOverviewLoading}
      onSelectDepartment={handleSelectDepartment}
    />
  );
}
