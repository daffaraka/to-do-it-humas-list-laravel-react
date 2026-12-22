"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import DatePicker from "react-datepicker";
import { id } from "date-fns/locale";
import { format } from "date-fns";
import { X, Type, FileText, User, Calendar, Briefcase, Users, Tag, Repeat2 } from "lucide-react";
import type { ColumnId } from "../../types";
import { useKanban } from "../../store/kanbanStore";
import { useShallow } from "zustand/react/shallow";
import api, { cachedGet } from "../../lib/api";
import { useEffect } from "react";
import { getRecurrenceEnd } from "@/lib/recurrence";

interface CreateTaskModalProps {
  columnId: ColumnId;
  onClose: () => void;
}

export function CreateTaskModal({ columnId, onClose }: CreateTaskModalProps) {
  const { addCard, labels } = useKanban(
    useShallow((state) => ({
      addCard: state.addCard,
      labels: state.labels,
    })),
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("low");
  const [requestDate, setRequestDate] = useState<Date | null>(null);
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [recurrence, setRecurrence] = useState<"daily" | "weekly" | "monthly" | null>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [collabSearchQuery, setCollabSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    cachedGet<any[]>("/users/collaborators").then((res) => {
      setUsers(res.data);
    }).catch(console.error);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Validasi Front-end
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "Nama tugas wajib diisi";
    if (!description.trim()) newErrors.description = "Deskripsi wajib diisi";
    if (!requestDate) newErrors.requestDate = "Tanggal mulai wajib diisi";
    if (!dueDate) newErrors.dueDate = "Target tanggal wajib diisi";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrors({});

    try {
      const activeBoardId = useKanban.getState().activeBoardId;
      const targetDepartmentId =
        useKanban.getState().activeDepartment === "all"
          ? useKanban.getState().departments[0]?.id
          : useKanban.getState().activeDepartment;

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("columnId", columnId);
      if (activeBoardId) formData.append("boardId", activeBoardId);
      if (targetDepartmentId)
        formData.append("departmentId", targetDepartmentId);
      formData.append("priority", priority);
      if (description) formData.append("description", description);
      if (requestDate)
        formData.append("requestDate", format(requestDate, "yyyy-MM-dd"));
      if (dueDate) formData.append("dueDate", format(dueDate, "yyyy-MM-dd"));
      if (recurrence) formData.append("recurrence", recurrence);
      if (attachment) formData.append("attachment", attachment);
      collaboratorIds.forEach((id) => formData.append("collaborator_ids[]", id));
      selectedLabels.forEach((id) => formData.append("label_ids[]", id));

      // Let Axios/browser set the multipart boundary automatically. Setting
      // Content-Type manually can cause Laravel to miss fields such as
      // recurrence on some browsers.
      const { data } = await api.post("/tasks", formData);
      
      const formattedData = {
        ...data,
        labels: selectedLabels.map(id => labels.find(l => l.id === id)).filter(Boolean),
        collaborators: users.filter(user => collaboratorIds.includes(user.id)),
      };
      
      useKanban.setState((state) => ({ cards: [...state.cards, formattedData] }));

      onClose();
    } catch (err: any) {
      console.error("Failed to add card", err);
      if (err.response?.data?.errors) {
        const apiErrors: Record<string, string> = {};
        Object.keys(err.response.data.errors).forEach(key => {
          apiErrors[key] = err.response.data.errors[key][0];
        });
        setErrors(apiErrors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        className="bg-bgPrimary w-full max-w-3xl max-h-[95vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-black/[0.05] dark:border-white/[0.05] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
          <h2 className="text-xl font-bold text-textPrimary flex items-center gap-2">
            Tugas Baru
          </h2>
          <button
            onClick={onClose}
            className="p-2 bg-black/[0.05] dark:bg-white/[0.05] rounded-full text-textSecondary hover:text-textPrimary hover:bg-black/[0.1] dark:hover:bg-white/[0.1] transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 pb-[10%] flex flex-col overflow-y-auto custom-scrollbar"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4 sm:space-y-5">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Type size={14} className="text-indigo-400" />
                  Nama Tugas <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title) setErrors({...errors, title: ''});
                  }}
                  placeholder="Contoh: Perbaikan jaringan lantai 2"
                  className={`w-full bg-white border dark:bg-bgSecondary rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 transition-all placeholder-textSecondary ${errors.title ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 dark:border-borderBase focus:border-gray-400 focus:ring-gray-200'}`}
                />
                {errors.title && <p className="text-red-500 text-xs mt-1 animate-in slide-in-from-top-1">{errors.title}</p>}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <FileText size={14} className="text-indigo-400" />
                  Deskripsi Pekerjaan <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (errors.description) setErrors({...errors, description: ''});
                  }}
                  placeholder="Tambahkan detail..."
                  className={`w-full bg-white border dark:bg-bgSecondary rounded-xl px-4 py-3 text-sm text-textPrimary min-h-[140px] focus:outline-none focus:ring-2 resize-none transition-all placeholder-textSecondary ${errors.description ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 dark:border-borderBase focus:border-gray-400 focus:ring-gray-200'}`}
                />
                {errors.description && <p className="text-red-500 text-xs mt-1 animate-in slide-in-from-top-1">{errors.description}</p>}
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Briefcase size={14} className="text-orange-400" />
                  Prioritas <span className="text-red-400">*</span>
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all cursor-pointer"
                >
                  <option value="high">High (Bobot 5)</option>
                  <option value="medium">Medium (Bobot 3)</option>
                  <option value="low">Low (Bobot 1)</option>
                </select>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Request Date with native dark mode support via style */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                    <Calendar size={14} className="text-indigo-400" />
                    Tanggal Mulai <span className="text-red-400">*</span>
                  </label>
                  <DatePicker
                    selected={requestDate}
                    onChange={(date: any) => {
                      setRequestDate(date);
                      if (errors.requestDate) setErrors({...errors, requestDate: ''});
                    }}
                    dateFormat="dd/MM/yyyy"
                    locale={id}
                    placeholderText="dd/mm/yyyy"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                    className={`w-full bg-white border dark:bg-bgSecondary rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 transition-all placeholder-textSecondary ${errors.requestDate ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 dark:border-borderBase focus:border-gray-400 focus:ring-gray-200'}`}
                  />
                  {errors.requestDate && <p className="text-red-500 text-xs mt-1 animate-in slide-in-from-top-1">{errors.requestDate}</p>}
                </div>

                {/* Due Date (Tanggal Selesai) */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                    <Calendar size={14} className="text-emerald-400" />
                    Target Tanggal <span className="text-red-400">*</span>
                  </label>
                  <DatePicker
                    selected={dueDate}
                    onChange={(date: any) => {
                      setDueDate(date);
                      if (errors.dueDate) setErrors({...errors, dueDate: ''});
                    }}
                    dateFormat="dd/MM/yyyy"
                    locale={id}
                    placeholderText="dd/mm/yyyy"
                    showMonthDropdown
                    showYearDropdown
                    dropdownMode="select"
                    className={`w-full bg-white border dark:bg-bgSecondary rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 transition-all placeholder-textSecondary ${errors.dueDate ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : 'border-gray-200 dark:border-borderBase focus:border-gray-400 focus:ring-gray-200'}`}
                  />
                  {errors.dueDate && <p className="text-red-500 text-xs mt-1 animate-in slide-in-from-top-1">{errors.dueDate}</p>}
                </div>
              </div>

              {/* Recurrence */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Repeat2 size={14} className="text-violet-400" />
                  Pengulangan Pekerjaan
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ["daily", "Harian"],
                    ["weekly", "Mingguan"],
                    ["monthly", "Bulanan"],
                  ] as const).map(([value, label]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${recurrence === value ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-300" : "border-borderBase bg-bgSecondary text-textSecondary hover:border-violet-400"}`}
                    >
                      <input
                        type="checkbox"
                        checked={recurrence === value}
                        onChange={() => {
                          const nextRecurrence = recurrence === value ? null : value;
                          setRecurrence(nextRecurrence);
                          if (nextRecurrence && requestDate && (!dueDate || dueDate <= requestDate)) {
                            setDueDate(getRecurrenceEnd(requestDate, dueDate, nextRecurrence));
                          }
                        }}
                        className="rounded text-violet-500 focus:ring-violet-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-textSecondary">Mulai dari Tanggal Mulai dan berulang sampai Target Tanggal.</p>
              </div>

              {/* Attachment */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <FileText size={14} className="text-blue-400" />
                  Lampiran (Opsional)
                </label>
                <input
                  type="file"
                  onChange={(e) =>
                    setAttachment(e.target.files ? e.target.files[0] : null)
                  }
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-2 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  accept=".jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf"
                />
              </div>

              {/* Jenis Pekerjaan (Labels) */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Tag size={14} className="text-pink-400" />
                  Jenis Pekerjaan (Label)
                </label>
                <div className="flex flex-wrap gap-2">
                  {labels.map(label => {
                    const isSelected = selectedLabels.includes(label.id);
                    return (
                      <button
                        key={label.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedLabels(selectedLabels.filter(id => id !== label.id));
                          } else {
                            setSelectedLabels([...selectedLabels, label.id]);
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all ${label.color} ${
                          isSelected ? 'opacity-100 ring-2 ring-offset-2 ring-indigo-500/30' : 'opacity-40 hover:opacity-80'
                        }`}
                      >
                        {label.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collaborators */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Users size={14} className="text-indigo-400" />
                  Anggota Tim (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Cari anggota tim..."
                  value={collabSearchQuery}
                  onChange={(e) => setCollabSearchQuery(e.target.value)}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-md px-3 py-1.5 text-sm text-textPrimary mb-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <div className="bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-2 max-h-[140px] overflow-y-auto custom-scrollbar">
                  {users.filter(u => u.name.toLowerCase().includes(collabSearchQuery.toLowerCase())).map(user => (
                    <label key={user.id} className="flex items-center gap-2 py-1.5 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] rounded px-2">
                      <input
                        type="checkbox"
                        checked={collaboratorIds.includes(user.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCollaboratorIds([...collaboratorIds, user.id]);
                          } else {
                            setCollaboratorIds(collaboratorIds.filter(id => id !== user.id));
                          }
                        }}
                        className="rounded text-indigo-500 focus:ring-indigo-500 border-gray-300 bg-white"
                      />
                      <span className="text-sm text-textPrimary">{user.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-borderBase shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm font-medium text-textSecondary bg-white border-2 border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-bgGlass hover:text-textPrimary rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-7 py-2.5 text-sm font-medium text-white bg-indigo-500 hover:bg-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed shadow-md transition-all flex items-center justify-center min-w-[140px] cursor-pointer rounded-xl"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Menyimpan...
                </>
              ) : (
                "Buat Tugas"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
