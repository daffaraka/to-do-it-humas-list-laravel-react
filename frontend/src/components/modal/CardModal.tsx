"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { createPortal } from "react-dom";
import DatePicker from "react-datepicker";
import { id as dateFnsIdLocale } from "date-fns/locale";
import { format } from "date-fns";
import {
  X,
  Tag,
  Flag,
  CalendarDays,
  CheckSquare,
  Trash2,
  FileText,
  Users,
  History,
  Plus,
  Repeat2,
} from "lucide-react";
import { COLUMNS } from "../../types";
import type { Card, ColumnId } from "../../types";
import { useKanban } from "../../store/kanbanStore";
import { useAuthStore } from "../../store/authStore";
import { useShallow } from "zustand/react/shallow";
import { getRecurrenceEnd } from "@/lib/recurrence";
import { v4 as uuidv4 } from "uuid";
import api, { cachedGet, getStorageUrl } from "../../lib/api";
import type { Comment } from "../../types";

interface CardModalProps {
  card: Card;
  onClose: () => void;
}

export function CardModal({ card, onClose }: CardModalProps) {
  const { updateCard, deleteCard, moveCard, storeLabels } = useKanban(
    useShallow((state) => ({
      updateCard: state.updateCard,
      deleteCard: state.deleteCard,
      moveCard: state.moveCard,
      storeLabels: state.labels,
    })),
  );
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [newChecklistText, setNewChecklistText] = useState("");

  const [activeTab, setActiveTab] = useState<"details" | "comments" | "histories">("details");
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [mentions, setMentions] = useState<string[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>(card.collaborators?.map(c => c.id) || []);
  const [requestDate, setRequestDate] = useState<string | null>(card.requestDate || null);
  const [dueDate, setDueDate] = useState<string | null>(card.dueDate || null);
  const [recurrence, setRecurrence] = useState<"daily" | "weekly" | "monthly" | null>(card.recurrence || null);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [histories, setHistories] = useState<any[]>(card.histories || []);
  const [collabSearchQuery, setCollabSearchQuery] = useState("");

  const currentUser = useAuthStore((state) => state.user);

  const isOwner = useMemo(() => {
    if (!currentUser) return false;
    const picId = typeof card.pic === 'object' && card.pic !== null ? (card.pic as any).id : card.pic;
    if (picId === currentUser.id) return true;
    if (card.collaborators?.some(c => c.id === currentUser.id)) return true;
    return false;
  }, [currentUser, card.pic, card.collaborators]);

  useEffect(() => {
    cachedGet<any[]>("/users/collaborators")
      .then((res) => setUsers(res.data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (activeTab === "comments") {
      api
        .get(`/tasks/${card.id}/comments`)
        .then((res) => setComments(res.data))
        .catch(console.error);
    }
    if (activeTab === "histories") {
      api
        .get(`/tasks/${card.id}`)
        .then((res) => setHistories(res.data.histories || []))
        .catch(console.error);
    }
  }, [activeTab, card.id]);

  useEffect(() => {
    // Keep local state in sync if card props change externally (except when we are editing)
    setRequestDate(card.requestDate || null);
    setDueDate(card.dueDate || null);
    setRecurrence(card.recurrence || null);
  }, [card.requestDate, card.dueDate, card.recurrence]);

  const handleCommentSubmit = async () => {
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/tasks/${card.id}/comments`, {
        text: newComment,
        mentions,
      });
      setComments([...comments, res.data]);
      setNewComment("");
      setMentions([]);
    } catch (error) {
      console.error("Failed to post comment", error);
    }
  };

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNewComment(val);

    const lastWord = val.split(" ").pop() || "";
    if (lastWord.startsWith("@")) {
      setMentionQuery(lastWord.slice(1).toLowerCase());
      setShowMentionDropdown(true);
    } else {
      setShowMentionDropdown(false);
    }
  };

  const handleMentionSelect = (user: any) => {
    const words = newComment.split(" ");
    words.pop();
    const newText =
      (words.length > 0 ? words.join(" ") + " " : "") + `@${user.name} `;
    setNewComment(newText);
    if (!mentions.includes(user.id)) {
      setMentions([...mentions, user.id]);
    }
    setShowMentionDropdown(false);
  };

  const checklist = card.checklist || [];
  const labels = card.labels || [];

  const handleSave = () => {
    if (!isOwner) return;
    updateCard(card.id, { 
      title, 
      description, 
      collaborator_ids: collaboratorIds,
      collaborators: users.filter(u => collaboratorIds.includes(u.id)),
      requestDate,
      dueDate,
      recurrence,
    } as any);
  };

  const handleAddChecklist = (e: KeyboardEvent | MouseEvent) => {
    if (!isOwner) return;
    if (
      (e.type === "keydown" && (e as KeyboardEvent).key === "Enter") ||
      e.type === "click"
    ) {
      if (newChecklistText.trim()) {
        updateCard(card.id, {
          checklist: [
            ...checklist,
            { id: uuidv4(), text: newChecklistText.trim(), completed: false },
          ],
        });
        setNewChecklistText("");
      }
    }
  };

  const toggleChecklist = (itemId: string) => {
    if (!isOwner) return;
    updateCard(card.id, {
      checklist: checklist.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item,
      ),
    });
  };

  const deleteChecklist = (itemId: string) => {
    if (!isOwner) return;
    updateCard(card.id, {
      checklist: checklist.filter((item) => item.id !== itemId),
    });
  };

  const toggleLabel = (labelId: string) => {
    if (!isOwner) return;
    const hasLabel = labels.some((l) => l.id === labelId);
    if (hasLabel) {
      updateCard(card.id, {
        labels: labels.filter((l) => l.id !== labelId),
      });
    } else {
      const labelData = storeLabels.find((l) => l.id === labelId);
      if (labelData) {
        updateCard(card.id, {
          labels: [...labels, labelData],
        });
      }
    }
  };

  const progress =
    checklist.length > 0
      ? Math.round(
          (checklist.filter((c) => c.completed).length / checklist.length) *
            100,
        )
      : 0;

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        className="bg-bgSecondary w-full max-w-3xl max-h-[95vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-borderBase animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-borderBase">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleSave}
            disabled={!isOwner}
            className="flex-1 shadow-xs border border-gray-200 dark:border-gray-200 bg-transparent text-lg sm:text-xl font-semibold text-textPrimary focus:outline-none focus:ring-1 focus:ring-gray-400 rounded-md px-2 py-1 mr-4 disabled:opacity-70"
          />
          <button
            onClick={onClose}
            className="p-2 rounded-full text-textSecondary hover:text-textPrimary hover:bg-bgGlassHover transition-colors shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-borderBase px-4 sm:px-5">
          <button
            onClick={() => setActiveTab("details")}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "details" ? "border-indigo-500 text-indigo-400" : "border-transparent text-textSecondary hover:text-textPrimary"}`}
          >
            Detail Tugas
          </button>
          <button
            onClick={() => setActiveTab("comments")}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "comments" ? "border-indigo-500 text-indigo-400" : "border-transparent text-textSecondary hover:text-textPrimary"}`}
          >
            Komentar
          </button>
          <button
            onClick={() => setActiveTab("histories")}
            className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "histories" ? "border-indigo-500 text-indigo-400" : "border-transparent text-textSecondary hover:text-textPrimary"}`}
          >
            Riwayat
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 flex flex-col md:flex-row gap-6 sm:gap-8">
          {/* Left Column - Main Info */}
          <div className="flex-1 space-y-5 sm:space-y-6">
            {activeTab === "details" ? (
              <>
                <div>
                  <h4 className="text-sm font-medium text-textSecondary mb-2">
                    Deskripsi
                  </h4>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onBlur={handleSave}
                    disabled={!isOwner}
                    placeholder={isOwner ? "Tambahkan deskripsi lebih detail..." : "Tidak ada deskripsi"}
                    className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary min-h-[100px] sm:min-h-[120px] focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 resize-none disabled:opacity-70"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-textSecondary mb-2">
                      Target Tanggal
                    </h4>
                    <DatePicker
                      selected={
                        requestDate ? new Date(requestDate) : null
                      }
                      onChange={(date: any) =>
                        setRequestDate(date ? format(date, "yyyy-MM-dd") : null)
                      }
                      disabled={!isOwner}
                      dateFormat="dd/MM/yyyy"
                      locale={dateFnsIdLocale}
                      placeholderText="dd/mm/yyyy"
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      onKeyDown={(e) => e.preventDefault()}
                      className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 placeholder-textSecondary transition-all disabled:opacity-70"
                    />
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-textSecondary mb-2">
                      Tanggal Selesai
                    </h4>
                    <DatePicker
                      selected={dueDate ? new Date(dueDate) : null}
                      onChange={(date: any) =>
                        setDueDate(date ? format(date, "yyyy-MM-dd") : null)
                      }
                      disabled={!isOwner}
                      dateFormat="dd/MM/yyyy"
                      locale={dateFnsIdLocale}
                      placeholderText="dd/mm/yyyy"
                      showMonthDropdown
                      showYearDropdown
                      dropdownMode="select"
                      onKeyDown={(e) => e.preventDefault()}
                      className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 placeholder-textSecondary transition-all disabled:opacity-70"
                    />
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-textSecondary mb-2">
                    Tautan Dokumen
                  </h4>
                  {card.documentLink ? (
                    <div className="flex items-center gap-3 bg-bgSecondary border border-borderBase p-3 rounded-xl">
                      <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg dark:bg-indigo-500/20 dark:text-indigo-400">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <a
                          href={card.documentLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-indigo-500 hover:text-indigo-400 hover:underline truncate block"
                        >
                          Buka Tautan Dokumen
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-textSecondary italic">Tidak ada dokumen</p>
                  )}
                </div>

                {card.attachment && (
                  <div>
                    <h4 className="text-sm font-medium text-textSecondary mb-2">
                      Lampiran Berkas
                    </h4>
                    <div className="flex items-center gap-3 bg-bgSecondary border border-borderBase p-3 rounded-xl">
                      <div className="p-2 bg-blue-100 text-blue-600 rounded-lg dark:bg-blue-500/20 dark:text-blue-400">
                        <FileText size={20} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p
                          className="text-sm font-medium text-textPrimary truncate"
                          title={card.attachment}
                        >
                          {card.attachment.split("/").pop()}
                        </p>
                        <a
                          href={getStorageUrl(card.attachment)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-500 hover:text-indigo-400 hover:underline"
                        >
                          Buka Lampiran
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <CheckSquare size={18} className="text-textSecondary" />
                    <h4 className="text-sm font-medium text-textPrimary">
                      Checklist
                    </h4>
                  </div>

                  {checklist.length > 0 && (
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-textSecondary mb-1">
                        <span>{progress}% Selesai</span>
                      </div>
                      <div className="h-1.5 bg-bgGlassHover rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 mb-3">
                    {checklist.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center gap-2 sm:gap-3 group"
                      >
                        <button
                          onClick={() => toggleChecklist(item.id)}
                          disabled={!isOwner}
                          className={`w-4 h-4 shrink-0 rounded flex items-center justify-center border transition-colors ${
                            item.completed
                              ? "bg-indigo-500 border-indigo-500 text-white"
                              : "border-textSecondary hover:border-gray-400"
                          } ${!isOwner ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                          {item.completed && (
                            <CheckSquare
                              size={12}
                              className="opacity-0"
                              style={{ display: "none" }}
                            />
                          )}
                          {/* Using HTML checkmark to avoid large icon padding */}
                          {item.completed && (
                            <span className="text-[10px]">✓</span>
                          )}
                        </button>
                        <span
                          className={`flex-1 min-w-[200px] text-sm break-words ${item.completed ? "text-textSecondary line-through" : "text-textPrimary"}`}
                        >
                          {item.text}
                        </span>
                        {isOwner && (
                          <button
                            onClick={() => deleteChecklist(item.id)}
                            className="text-textSecondary hover:text-red-400 md:opacity-0 md:group-hover:opacity-100 transition-opacity p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {isOwner && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mt-3">
                      <textarea
                        value={newChecklistText}
                        onChange={(e) => setNewChecklistText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleAddChecklist(e as any);
                          }
                        }}
                        placeholder="Tambah item baru..."
                        rows={1}
                        className="flex-1 bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 resize-y"
                      />
                      <button
                        onClick={handleAddChecklist}
                        disabled={!newChecklistText.trim()}
                        className="bg-bgGlass hover:bg-bgGlassHover disabled:opacity-50 text-textSecondary p-2 rounded-xl transition-colors flex items-center justify-center"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : activeTab === "comments" ? (
              <div className="flex flex-col h-full space-y-4">
                <div className="flex-1 overflow-y-auto space-y-4 min-h-[300px]">
                  {comments.length === 0 ? (
                    <p className="text-textSecondary text-sm text-center py-8">
                      Belum ada komentar.
                    </p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold shrink-0">
                          {comment.user?.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-textPrimary text-sm">
                              {comment.user?.name}
                            </span>
                            <span className="text-xs text-textSecondary">
                              {new Date(comment.createdAt).toLocaleString(
                                "id-ID",
                              )}
                            </span>
                          </div>
                          <p className="text-sm text-textPrimary mt-1 whitespace-pre-wrap">
                            {comment.text}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="relative pt-4 border-t border-borderBase">
                  {showMentionDropdown && (
                    <div className="absolute bottom-full left-0 mb-1 w-full sm:w-64 bg-bgSecondary border border-borderBase rounded-lg shadow-xl overflow-hidden z-50">
                      {users
                        .filter((u) =>
                          u.name.toLowerCase().includes(mentionQuery),
                        )
                        .map((u) => (
                          <button
                            key={u.id}
                            onClick={() => handleMentionSelect(u)}
                            className="w-full text-left px-4 py-2 text-sm text-textPrimary hover:bg-bgGlass transition-colors flex items-center gap-2"
                          >
                            <div className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs shrink-0">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                            {u.name}
                          </button>
                        ))}
                    </div>
                  )}
                  <textarea
                    value={newComment}
                    onChange={handleCommentChange}
                    placeholder="Tulis komentar... Gunakan @ untuk menyebut seseorang."
                    className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary min-h-[80px] focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 resize-none"
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      onClick={handleCommentSubmit}
                      disabled={!newComment.trim()}
                      className="px-4 py-1.5 bg-indigo-600 border border-indigo-700 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 shadow-sm"
                    >
                      Kirim
                    </button>
                  </div>
                </div>
              </div>
            ) : activeTab === "histories" ? (
              <div className="flex flex-col h-full space-y-4">
                <div className="flex-1 overflow-y-auto space-y-4 min-h-[300px]">
                  {histories.length === 0 ? (
                    <p className="text-textSecondary text-sm text-center py-8">
                      Belum ada riwayat.
                    </p>
                  ) : (
                    <div className="relative border-l border-gray-200 dark:border-borderBase ml-3 space-y-6 pb-4">
                      {histories.map((history) => (
                        <div key={history.id} className="relative pl-6">
                          <span className="absolute -left-2 top-1.5 w-4 h-4 rounded-full bg-indigo-500 border-4 border-white dark:border-bgSecondary"></span>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-textPrimary">
                              {history.user?.name || "System"}
                            </span>
                            <span className="text-sm text-textSecondary mt-0.5">
                              Tugas diubah menjadi <strong className="text-indigo-400 capitalize">{history.action}</strong>
                            </span>
                            <span className="text-xs text-textSecondary mt-1">
                              {new Date(history.created_at || history.createdAt).toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Column - Sidebar */}
          <div className="w-full md:w-56 space-y-5 sm:space-y-6 pt-4 md:pt-0 border-t md:border-t-0 border-borderBase md:pl-2">
            {/* Status Column */}
            <div>
              <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2">
                Status Kolom
              </h4>
              <select
                value={card.columnId}
                disabled={!isOwner}
                onChange={(e) => moveCard(card.id, e.target.value as ColumnId)}
                className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 disabled:opacity-70"
              >
                {COLUMNS.map((col) => (
                  <option
                    key={col.id}
                    value={col.id}
                    className="bg-bgSecondary"
                  >
                    {col.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Labels */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag size={14} className="text-textSecondary" />
                <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider">
                  Label
                </h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {storeLabels.map((label) => {
                  const isActive = labels.some((l) => l.id === label.id);
                  return (
                    <button
                      key={label.id}
                      disabled={!isOwner}
                      onClick={() => toggleLabel(label.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${label.color} ${
                        isActive ? 'opacity-100' : 'opacity-40'
                      } ${isOwner ? 'hover:opacity-80' : 'cursor-default'}`}
                    >
                      {label.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Priority */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Flag size={14} className="text-textSecondary" />
                <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider">
                  Prioritas
                </h4>
              </div>
              <div className="flex gap-2">
                {(["low", "medium", "high"] as const).map((p) => (
                  <button
                    key={p}
                    disabled={!isOwner}
                    onClick={() => updateCard(card.id, { priority: p })}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium uppercase tracking-wide transition-all ${
                      card.priority === p
                        ? p === "high"
                          ? "bg-red-500/20 text-red-400 border border-red-500/50 dark:text-red-300"
                          : p === "medium"
                            ? "bg-indigo-500/20 text-indigo-500 border border-indigo-500/50 dark:text-indigo-300"
                            : "bg-gray-500/20 text-gray-600 border border-gray-500/50 dark:text-gray-400"
                        : `bg-bgGlass text-textSecondary border border-transparent ${isOwner ? 'hover:bg-bgGlassHover' : ''}`
                    } ${!isOwner ? 'cursor-default' : ''}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Due Date */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <CalendarDays size={14} className="text-textSecondary" />
                <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider">
                  Batas Waktu
                </h4>
              </div>
              <DatePicker
                selected={card.dueDate ? new Date(card.dueDate) : null}
                onChange={(date: any) =>
                  updateCard(card.id, {
                    dueDate: date ? format(date, "yyyy-MM-dd") : null,
                  })
                }
                disabled={!isOwner}
                dateFormat="dd/MM/yyyy"
                locale={dateFnsIdLocale}
                placeholderText="dd/mm/yyyy"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                onKeyDown={(e) => e.preventDefault()}
                className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 placeholder-textSecondary transition-all disabled:opacity-70"
              />
            </div>

            {/* Collaborators */}
            {/* Recurrence */}
            <div>
              <div className="flex items-center gap-2 mb-2 mt-4">
                <Repeat2 size={14} className="text-textSecondary" />
                <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider">
                  Pengulangan Pekerjaan
                </h4>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ["daily", "Harian"],
                  ["weekly", "Mingguan"],
                  ["monthly", "Bulanan"],
                ] as const).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${recurrence === value ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-300" : "border-borderBase bg-bgSecondary text-textSecondary"} ${isOwner ? "cursor-pointer hover:border-violet-400" : "cursor-default opacity-70"}`}
                  >
                    <input
                      type="checkbox"
                      disabled={!isOwner}
                      checked={recurrence === value}
                      onChange={() => {
                        const nextRecurrence = recurrence === value ? null : value;
                        setRecurrence(nextRecurrence);
                        if (nextRecurrence && requestDate) {
                          const start = new Date(requestDate);
                          const due = dueDate ? new Date(dueDate) : null;
                          if (!due || due <= start) {
                            setDueDate(format(getRecurrenceEnd(start, due, nextRecurrence), "yyyy-MM-dd"));
                          }
                        }
                      }}
                      className="rounded text-violet-500 focus:ring-violet-500"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-textSecondary">Berulang dari Tanggal Mulai sampai Target Tanggal.</p>
            </div>

            {/* Collaborators */}
            <div>
              <div className="flex items-center gap-2 mb-2 mt-4">
                <Users size={14} className="text-textSecondary" />
                <h4 className="text-xs font-semibold text-textSecondary uppercase tracking-wider">
                  Anggota Tim
                </h4>
              </div>
              {isOwner && (
                <input
                  type="text"
                  placeholder="Cari anggota tim..."
                  value={collabSearchQuery}
                  onChange={(e) => setCollabSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-bgSecondary border border-gray-200 dark:border-borderBase rounded-md px-3 py-1.5 text-sm text-textPrimary mb-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              )}
              <div className="bg-bgSecondary border border-borderBase rounded-xl px-3 py-2 max-h-48 overflow-y-auto custom-scrollbar">
                {users.length === 0 ? (
                  <p className="text-xs text-textSecondary p-1">Memuat pengguna...</p>
                ) : (
                  users.filter(u => u.name.toLowerCase().includes(collabSearchQuery.toLowerCase())).map(user => (
                    <label key={user.id} className={`flex items-center gap-2 py-1.5 ${isOwner ? 'cursor-pointer hover:bg-bgGlass' : 'cursor-default'} rounded px-2`}>
                      <input
                        type="checkbox"
                        checked={collaboratorIds.includes(user.id)}
                        disabled={!isOwner}
                        onChange={(e) => {
                          const newIds = e.target.checked
                            ? [...collaboratorIds, user.id]
                            : collaboratorIds.filter(id => id !== user.id);
                          setCollaboratorIds(newIds);
                          updateCard(card.id, { 
                             collaborator_ids: newIds,
                             collaborators: users.filter(u => newIds.includes(u.id))
                          } as any);
                        }}
                        className="rounded text-indigo-500 focus:ring-indigo-500 border-gray-400 dark:border-gray-600 bg-transparent disabled:opacity-70"
                      />
                      <span className="text-sm text-textPrimary">{user.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        {isOwner ? (
          <div className="p-4 sm:p-5 border-t border-borderBase bg-bgGlass flex gap-3 shrink-0">
            <button
              onClick={() => {
                handleSave();
                onClose();
              }}
              className="flex-[8] flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 border border-indigo-700 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm"
            >
              Simpan
            </button>
            <button
              onClick={() => {
                if (confirm("Hapus tugas ini?")) {
                  deleteCard(card.id);
                  onClose();
                }
              }}
              className="flex-[2] flex items-center justify-center py-2.5 px-4 bg-white border border-red-500 hover:bg-red-50 text-red-500 rounded-xl text-sm font-medium transition-colors"
              title="Hapus Tugas"
            >
              <Trash2 size={16} />
              <span className="hidden sm:inline ml-2">Hapus</span>
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-5 border-t border-borderBase bg-bgGlass flex justify-end gap-3 shrink-0">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-white border border-gray-300 dark:bg-bgSecondary dark:border-borderBase hover:bg-gray-50 dark:hover:bg-bgGlassHover text-textPrimary rounded-xl text-sm font-medium transition-colors"
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
