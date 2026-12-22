import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import DatePicker from "react-datepicker";
import { format } from "date-fns";
import { id as dateFnsIdLocale } from "date-fns/locale";

interface KpiFormData {
  title: string;
  description: string;
  targetDate: string;
  baselineValue?: number | string | null;
  targetValue?: number | string | null;
  measurementUnit?: string | null;
  bobot_kpi?: number | string;
}

interface KpiModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingKpi: unknown;
  formData: KpiFormData;
  setFormData: (data: KpiFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting?: boolean;
}

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-textPrimary placeholder-textSecondary/50 transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-borderBase dark:bg-bgSecondary sm:px-4 sm:py-3";

const LABEL_CLASS = "mb-1.5 block text-xs font-semibold text-textSecondary sm:mb-2 sm:text-sm";

function parseTargetDate(value?: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function useAutoResizeTextarea(value: string, isOpen: boolean) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!isOpen || !element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value, isOpen]);

  return ref;
}

export function KpiModal({
  isOpen,
  onClose,
  editingKpi,
  formData,
  setFormData,
  onSubmit,
  isSubmitting = false,
}: KpiModalProps) {
  const titleRef = useAutoResizeTextarea(formData.title, isOpen);
  const descriptionRef = useAutoResizeTextarea(formData.description, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4 md:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="kpi-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-full flex-col overflow-hidden rounded-xl border border-black/[0.06] bg-bgPrimary shadow-2xl animate-in fade-in zoom-in-95 duration-200 dark:border-white/[0.08] sm:max-w-xl md:max-w-2xl lg:max-w-3xl xl:max-w-4xl 2xl:max-w-5xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-black/[0.06] bg-black/[0.02] px-4 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02] sm:px-6 sm:py-4">
          <h2 id="kpi-modal-title" className="text-base font-bold text-textPrimary sm:text-lg xl:text-xl">
            {editingKpi ? "Edit KPI" : "Buat KPI Baru"}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-md bg-black/[0.05] p-2 text-textSecondary transition-all hover:bg-black/[0.1] hover:text-textPrimary disabled:opacity-50 dark:bg-white/[0.05] dark:hover:bg-white/[0.1]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6 xl:p-7">
            {/* Row 1: Judul KPI */}
            <div>
              <label className={LABEL_CLASS}>
                Judul KPI <span className="text-red-400">*</span>
              </label>
              <textarea
                ref={titleRef}
                rows={1}
                required
                value={formData.title}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                }}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className={`${INPUT_CLASS} max-h-44 resize-none overflow-y-auto leading-relaxed`}
                placeholder="Contoh: Implementasi Website E-Commerce"
              />
            </div>

            {/* Row 2: Deskripsi Singkat */}
            <div>
              <label className={LABEL_CLASS}>Deskripsi Singkat</label>
              <textarea
                ref={descriptionRef}
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className={`${INPUT_CLASS} min-h-[76px] max-h-64 resize-none overflow-y-auto leading-relaxed`}
                placeholder="Jelaskan tujuan dan ruang lingkup KPI ini..."
              />
            </div>

            {/* Row 3: Nilai Awal & Target Akhir WIG */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>Nilai Awal WIG</label>
                <input
                  type="number"
                  step="any"
                  value={formData.baselineValue ?? ""}
                  onChange={(e) => setFormData({ ...formData, baselineValue: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="Contoh: 75"
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>Target Akhir WIG</label>
                <input
                  type="number"
                  step="any"
                  value={formData.targetValue ?? ""}
                  onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="Contoh: 90"
                />
              </div>
            </div>

            {/* Row 4: Satuan Ukuran, Bobot WIG, & Tanggal Target */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLASS}>Satuan Ukuran</label>
                <input
                  type="text"
                  value={formData.measurementUnit ?? ""}
                  onChange={(e) => setFormData({ ...formData, measurementUnit: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="Contoh: % atau peserta"
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Bobot WIG (%) <span className="text-red-400">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={formData.bobot_kpi ?? ""}
                  onChange={(e) => setFormData({ ...formData, bobot_kpi: e.target.value })}
                  className={INPUT_CLASS}
                  placeholder="Contoh: 100"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <label className={LABEL_CLASS}>
                  Tanggal Target Pencapaian <span className="text-red-400">*</span>
                </label>
                <DatePicker
                  selected={parseTargetDate(formData.targetDate)}
                  onChange={(date: Date | null) =>
                    setFormData({
                      ...formData,
                      targetDate: date ? format(date, "yyyy-MM-dd") : "",
                    })
                  }
                  dateFormat="dd/MM/yyyy"
                  locale={dateFnsIdLocale}
                  placeholderText="dd/mm/yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  wrapperClassName="w-full"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-black/[0.06] bg-black/[0.015] px-4 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.015] sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-textSecondary transition-all hover:bg-gray-50 hover:text-textPrimary dark:border-borderBase dark:bg-bgSecondary dark:hover:bg-white/[0.05] sm:w-auto"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-700 bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Menyimpan...</span>
                </>
              ) : editingKpi ? (
                "Simpan Perubahan"
              ) : (
                "Buat KPI"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
