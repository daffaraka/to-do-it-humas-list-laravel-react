import React from "react";
import {
  Target,
  Briefcase,
  Filter,
  ChevronDown,
  Search,
  X,
} from "lucide-react";

interface DashboardFilterProps {
  activeTab: "wig" | "program_kerja";
  setActiveTab: (tab: "wig" | "program_kerja") => void;
  filterDepartment: string;
  setFilterDepartment: (deptId: string) => void;
  isDeptDropdownOpen: boolean;
  setIsDeptDropdownOpen: (isOpen: boolean) => void;
  searchKpi: string;
  setSearchKpi: (query: string) => void;
  departments: any[];
}

export function DashboardFilter({
  activeTab,
  setActiveTab,
  filterDepartment,
  setFilterDepartment,
  isDeptDropdownOpen,
  setIsDeptDropdownOpen,
  searchKpi,
  setSearchKpi,
  departments,
}: DashboardFilterProps) {
  return (
    <>
      <div className="mb-5 grid w-full grid-cols-2 rounded-xl border border-gray-200 bg-gray-100 p-1.5 shadow-inner dark:border-white/10 dark:bg-bgSecondary/60 sm:mb-7 sm:inline-flex sm:w-fit">
        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-center text-xs font-bold transition-all duration-200 sm:gap-2 sm:px-6 sm:py-2.5 sm:text-sm md:px-8 md:text-base ${
            activeTab === "wig"
              ? "bg-white text-indigo-600 shadow-sm ring-1 ring-black/5 dark:bg-bgPrimary dark:text-indigo-400 dark:ring-white/10"
              : "text-textSecondary opacity-85 hover:bg-gray-200/60 hover:text-textPrimary hover:opacity-100 dark:hover:bg-white/5"
          }`}
          onClick={() => setActiveTab("wig")}
        >
          <Target
            size={16}
            className={`shrink-0 ${activeTab === "wig" ? "text-indigo-500" : "opacity-70"}`}
          />
          <span className="truncate">WIG (Main Project)</span>
        </button>
        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-center text-xs font-bold transition-all duration-200 sm:gap-2 sm:px-6 sm:py-2.5 sm:text-sm md:px-8 md:text-base ${
            activeTab === "program_kerja"
              ? "bg-white text-indigo-600 shadow-sm ring-1 ring-black/5 dark:bg-bgPrimary dark:text-indigo-400 dark:ring-white/10"
              : "text-textSecondary opacity-85 hover:bg-gray-200/60 hover:text-textPrimary hover:opacity-100 dark:hover:bg-white/5"
          }`}
          onClick={() => setActiveTab("program_kerja")}
        >
          <Briefcase
            size={16}
            className={`shrink-0 ${
              activeTab === "program_kerja" ? "text-indigo-500" : "opacity-70"
            }`}
          />
          <span className="truncate">Non WIG (Program Kerja)</span>
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {activeTab === "wig" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsDeptDropdownOpen(!isDeptDropdownOpen)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-sm transition-all sm:w-auto sm:justify-start ${
                  filterDepartment !== "all"
                    ? "border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-400"
                    : "border-gray-200 bg-white text-textSecondary hover:bg-gray-50 hover:text-textPrimary dark:border-borderBase dark:bg-bgSecondary dark:hover:bg-bgGlassHover"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Filter size={16} className="shrink-0" />
                  <span className="truncate">
                    {filterDepartment === "all"
                      ? "Semua Departemen"
                      : departments.find((d) => d.id === filterDepartment)?.name ||
                        "Departemen"}
                  </span>
                </span>
                <ChevronDown
                  size={14}
                  className={`shrink-0 transition-transform ${isDeptDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isDeptDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsDeptDropdownOpen(false)}
                  />
                  <div className="custom-scrollbar absolute left-0 z-50 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-xl dark:border-borderBase dark:bg-bgSecondary sm:w-64">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterDepartment("all");
                        setIsDeptDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                        filterDepartment === "all"
                          ? "bg-indigo-50 font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
                          : "text-textPrimary hover:bg-gray-50 dark:hover:bg-bgGlass"
                      }`}
                    >
                      Semua Departemen
                    </button>
                    {departments.map((dept) => (
                      <button
                        type="button"
                        key={dept.id}
                        onClick={() => {
                          setFilterDepartment(dept.id);
                          setIsDeptDropdownOpen(false);
                        }}
                        className={`w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm transition-colors dark:border-white/[0.05] ${
                          filterDepartment === dept.id
                            ? "bg-indigo-50 font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
                            : "text-textPrimary hover:bg-gray-50 dark:hover:bg-bgGlass"
                        }`}
                      >
                        {dept.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            {filterDepartment !== "all" && (
              <button
                type="button"
                onClick={() => setFilterDepartment("all")}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-textSecondary transition-colors hover:bg-red-500/10 hover:text-red-500"
              >
                <X size={13} />
                Reset Departemen
              </button>
            )}
          </div>
        )}

        <div className="relative w-full sm:ml-auto sm:max-w-xs md:max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
            size={16}
          />
          <input
            type="text"
            placeholder={
              activeTab === "program_kerja"
                ? "Cari Non WIG (Program Kerja), board..."
                : "Cari project, board..."
            }
            value={searchKpi}
            onChange={(e) => setSearchKpi(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-9 text-sm text-textPrimary placeholder-textSecondary/60 shadow-sm transition-all focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 dark:border-borderBase dark:bg-bgSecondary"
          />
          {searchKpi && (
            <button
              type="button"
              onClick={() => setSearchKpi("")}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary transition-colors hover:text-textPrimary"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
