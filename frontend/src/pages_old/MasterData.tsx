"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Users,
  Briefcase,
  UserPlus,
  Shield,
  Target,
  FolderTree,
  Tag,
} from "lucide-react";
import { MasterDataModal } from "../components/modal/MasterDataModal";
import api, { cachedGet } from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useNavigate } from "react-router-dom";

export function MasterData() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<
    | "users"
    | "departments"
    | "roles"
    | "kpis"
    | "kategori-program-kerja"
    | "task-weights"
    | "labels"
  >("users");
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role?.name?.toLowerCase() === "admin";

  useEffect(() => {
    if (isAdmin) setActiveTab("users");
  }, [isAdmin]);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const endpoint = activeTab === "kpis" ? "/kpis?compact=1" : `/${activeTab}`;
      const response = await cachedGet<any[]>(endpoint);
      setData(response.data);
    } catch (err: any) {
      setError(err.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Yakin ingin menghapus data ini?")) return;
    try {
      await api.delete(`/${activeTab}/${id}`);
      fetchData();
    } catch (err: any) {
      alert(
        err.response?.data?.message || err.message || "Gagal menghapus data",
      );
    }
  };

  // Open modal function
  const handleAdd = () => {
    if (activeTab === "task-weights") return; // Cannot add new weights
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-bgPrimary p-6 sm:p-10">
      <div className="max-w-[1920px] mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="p-2 hover:bg-bgGlass rounded-lg transition-colors text-textSecondary hover:text-textPrimary"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-textPrimary">
                Master Data
              </h1>
              <p className="text-textSecondary text-sm">
                Kelola pengguna, departemen, jabatan, dan WIG
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-borderBase pb-4 overflow-x-auto">
          <button
              onClick={() => setActiveTab("users")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${activeTab === "users" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "text-textSecondary hover:bg-bgGlass"}`}
            >
              <Users size={16} /> Users
          </button>
          <button
              onClick={() => setActiveTab("departments")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${activeTab === "departments" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "text-textSecondary hover:bg-bgGlass"}`}
            >
              <Briefcase size={16} /> Departments
          </button>
          <button
              onClick={() => setActiveTab("roles")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${activeTab === "roles" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "text-textSecondary hover:bg-bgGlass"}`}
            >
              <Shield size={16} /> Roles
          </button>
          <button
            onClick={() => setActiveTab("kpis")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${activeTab === "kpis" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "text-textSecondary hover:bg-bgGlass"}`}
          >
            <Target size={16} /> WIG
          </button>
          <button
            onClick={() => setActiveTab("kategori-program-kerja")}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm transition-colors relative whitespace-nowrap
                    ${activeTab === "kategori-program-kerja" ? "text-indigo-600" : "text-textSecondary hover:text-textPrimary"}`}
          >
            <FolderTree size={18} />
            Kategori Program
            {activeTab === "kategori-program-kerja" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-t-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("task-weights")}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm transition-colors relative whitespace-nowrap
                    ${activeTab === "task-weights" ? "text-indigo-600" : "text-textSecondary hover:text-textPrimary"}`}
          >
            <Target size={18} />
            Bobot Pekerjaan
            {activeTab === "task-weights" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-t-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("labels")}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm transition-colors relative whitespace-nowrap
                    ${activeTab === "labels" ? "text-indigo-600" : "text-textSecondary hover:text-textPrimary"}`}
          >
            <Tag size={18} />
            Label
            {activeTab === "labels" && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-t-full" />
            )}
          </button>
        </div>

        {loading ? (
          <div className="text-center text-textSecondary py-10">Memuat...</div>
        ) : error ? (
          <div className="text-center text-red-500 py-10">{error}</div>
        ) : (
          <div className="bg-bgSecondary rounded-2xl border border-borderBase overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-borderLight">
              <h2 className="text-lg font-semibold text-textPrimary capitalize">
                Data {activeTab.replace("-", " ")}
              </h2>
              {(isAdmin || activeTab === "kpis") && activeTab !== "task-weights" && (
                <button
                  onClick={handleAdd}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm text-sm"
                >
                  <UserPlus size={18} />
                  Tambah Data
                </button>
              )}
            </div>
            <div className="overflow-x-auto w-full">
              <table className="w-full min-w-[1000px] text-left text-sm text-textSecondary whitespace-nowrap">
                <thead className="bg-bgGlass text-textPrimary">
                  <tr>
                    {activeTab === "users" ? (
                      <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider w-1/4">
                        Akses Data
                      </th>
                    ) : null}
                    {activeTab === "task-weights" ? (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Level
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Bobot (Nilai)
                        </th>
                      </>
                    ) : activeTab === "labels" ? (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Nama Label
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Warna
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Preview
                        </th>
                      </>
                    ) : (
                      <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Nama / Judul
                      </th>
                    )}
                    {activeTab === "kpis" && (
                      <>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Departemen
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                          Target Selesai
                        </th>
                      </>
                    )}
                    {activeTab === "roles" && (
                      <th className="px-6 py-4 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Departemen yang dapat dilihat
                      </th>
                    )}
                    {isAdmin && <th className="px-6 py-4 font-medium text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderBase">
                  {data.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-bgGlass transition-colors"
                    >
                      {activeTab === "task-weights" ? (
                        <>
                          <td className="px-6 py-4 text-textPrimary font-medium max-w-[200px] truncate capitalize">
                            {item.level}
                          </td>
                          <td className="px-6 py-4 text-textSecondary">
                            {item.weight}
                          </td>
                        </>
                      ) : activeTab === "labels" ? (
                        <>
                          <td className="px-6 py-4 text-sm font-medium text-textPrimary">
                            {item.name}
                          </td>
                          <td className="px-6 py-4 text-sm text-textSecondary">
                            <code>{item.color}</code>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 text-xs rounded-full ${item.color}`}>
                              {item.name}
                            </span>
                          </td>
                        </>
                      ) : (
                        <td className="px-6 py-4 text-sm font-medium text-textPrimary max-w-[200px] truncate">
                          {activeTab === "kpis" ? item.title : item.name}
                        </td>
                      )}
                      {activeTab === "roles" && (
                        <td className="px-6 py-4 max-w-[420px] whitespace-normal">
                          {(item.viewDepartments || item.view_departments)?.length ? (item.viewDepartments || item.view_departments).map((department: any) => department.name).join(", ") : <span className="text-textSecondary">Belum dipilih</span>}
                        </td>
                      )}
                      {activeTab === "users" && (
                        <td className="px-6 py-4">{item.email}</td>
                      )}
                      {activeTab === "users" && (
                        <td className="px-6 py-4 max-w-[360px] whitespace-normal">
                          {(item.role?.viewDepartments || item.role?.view_departments)?.length
                            ? (item.role.viewDepartments || item.role.view_departments).map((department: any) => department.name).join(", ")
                            : item.department?.name || <span className="text-textSecondary">Belum dipilih</span>}
                        </td>
                      )}
                      {activeTab === "users" && (
                        <td className="px-6 py-4">{item.role?.name}</td>
                      )}
                      {activeTab === "kpis" && (
                        <td className="px-6 py-4 max-w-[300px] truncate">
                          {item.description}
                        </td>
                      )}
                      {activeTab === "kpis" && (
                        <td className="px-6 py-4 max-w-[200px] truncate">
                          {item.kategori_program?.name || "-"}
                        </td>
                      )}
                      {activeTab === "kpis" && (
                        <td className="px-6 py-4">
                          {item.department?.name || "-"}
                        </td>
                      )}
                      {activeTab === "kpis" && (
                        <td className="px-6 py-4">
                          {item.targetDate
                            ? new Date(item.targetDate).toLocaleDateString(
                                "id-ID",
                              )
                            : "-"}
                        </td>
                      )}
                      {isAdmin && <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="px-3 py-1.5 bg-white dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-medium border border-indigo-200 dark:border-indigo-500/30 rounded-lg shadow-sm hover:bg-indigo-50 dark:hover:bg-indigo-500/20 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="px-3 py-1.5 bg-white dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-medium border border-red-200 dark:border-red-500/30 rounded-lg shadow-sm hover:bg-red-50 dark:hover:bg-red-500/20 focus:outline-none focus:ring-2 focus:ring-red-500/50 transition-all"
                        >
                          Hapus
                        </button>
                      </td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.length === 0 && (
              <div className="text-center py-10 text-textSecondary">
                Tidak ada data.
              </div>
            )}
          </div>
        )}
      </div>

      {isModalOpen && (
        <MasterDataModal
          type={activeTab}
          initialData={editingItem}
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingItem(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
