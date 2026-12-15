import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import api, { cachedGet } from "@/lib/api";
import { parseApiError } from "@/lib/apiError";
import { useKanban } from "@/store/kanbanStore";
import { CharacterCounter } from "../common/CharacterCounter";
import { FormErrorBanner } from "../common/FormErrorBanner";
import { FormFieldError } from "../common/FormFieldError";
import {
  MASTER_LIMITS,
  masterBoardSchema,
  validateWithSchema,
} from "./masterDataValidation";
import {
  normalizeDateOnly,
  type MasterBoardItem,
  type MasterCategoryItem,
  type MasterKpiItem,
} from "./masterDataTypes";

interface MasterBoardModalProps {
  initialData: MasterBoardItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

const getInputBorderClass = (hasError: boolean): string =>
  hasError
    ? "border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
    : "border-borderBase focus:border-indigo-500";

export function MasterBoardModal({ initialData, onClose, onSuccess }: MasterBoardModalProps) {
  const departments = useKanban((state) => state.departments);
  const [kpis, setKpis] = useState<MasterKpiItem[]>([]);
  const [categories, setCategories] = useState<MasterCategoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [kpiId, setKpiId] = useState(initialData?.kpiId || "");
  const [departmentId, setDepartmentId] = useState(
    initialData?.departmentId || departments[0]?.id || "",
  );
  const [kategoriProgramId, setKategoriProgramId] = useState(
    initialData?.kategoriProgramId || "",
  );
  const [startDate, setStartDate] = useState(normalizeDateOnly(initialData?.startDate));
  const [targetDate, setTargetDate] = useState(normalizeDateOnly(initialData?.targetDate));
  const [prioritas, setPrioritas] = useState(
    (initialData?.prioritas || "medium").toLowerCase(),
  );
  const [bobotBoard, setBobotBoard] = useState(Number(initialData?.bobotBoard ?? 0));

  const clearFieldError = (field: string) => {
    if (formError) setFormError(null);
    if (!fieldErrors[field]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    Promise.all([
      cachedGet<MasterKpiItem[]>("/kpis?compact=1"),
      cachedGet<MasterCategoryItem[]>("/kategori-program-kerja"),
    ])
      .then(([kpiRes, catRes]) => {
        setKpis(Array.isArray(kpiRes.data) ? kpiRes.data : []);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      })
      .catch(() => setFormError("Gagal memuat daftar WIG atau kategori program."));
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const validation = validateWithSchema(masterBoardSchema, {
      title,
      description,
      startDate,
      targetDate,
      bobotBoard,
    });
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      setFormError(validation.message);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        kpiId: kpiId || null,
        departmentId: kpiId ? undefined : departmentId || undefined,
        kategoriProgramId: kategoriProgramId || null,
        startDate: startDate || null,
        targetDate: targetDate || null,
        prioritas,
        bobotBoard: Number(bobotBoard) || 0,
      };
      if (initialData) {
        await api.patch(`/boards/${initialData.id}`, payload);
      } else {
        await api.post("/boards", payload);
      }
      onSuccess();
    } catch (err: unknown) {
      const parsed = parseApiError(err, "Gagal menyimpan data board.");
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-borderBase bg-bgPrimary shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-borderBase px-5 py-4">
          <h2 className="text-lg font-bold text-textPrimary">
            {initialData ? "Edit Board" : "Tambah Board"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-textSecondary hover:bg-bgGlass hover:text-textPrimary"
          >
            <X size={18} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5 text-sm">
          <FormErrorBanner message={formError} />

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="font-medium text-textSecondary">
                Judul Board <span className="text-red-400">*</span>
              </label>
              <CharacterCounter current={title.length} max={MASTER_LIMITS.TITLE_MAX} />
            </div>
            <textarea
              rows={2}
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError("title");
              }}
              placeholder="Masukkan judul board / program kerja..."
              className={`w-full rounded-lg border bg-bgSecondary px-3 py-2 text-textPrimary focus:outline-none ${getInputBorderClass(Boolean(fieldErrors.title))}`}
            />
            <FormFieldError message={fieldErrors.title} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">WIG / KPI</label>
              <select
                value={kpiId}
                onChange={(e) => {
                  setKpiId(e.target.value);
                  clearFieldError("kpiId");
                }}
                className="w-full rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-textPrimary focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Non-WIG</option>
                {kpis.map((kpi) => (
                  <option key={kpi.id} value={kpi.id}>
                    {kpi.title}
                  </option>
                ))}
              </select>
              <FormFieldError message={fieldErrors.kpiId} />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Kategori Program</label>
              <select
                value={kategoriProgramId}
                onChange={(e) => {
                  setKategoriProgramId(e.target.value);
                  clearFieldError("kategoriProgramId");
                }}
                className="w-full rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-textPrimary focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Pilih Kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <FormFieldError message={fieldErrors.kategoriProgramId} />
            </div>
          </div>

          {!initialData && !kpiId && (
            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Departemen</label>
              <select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  clearFieldError("departmentId");
                }}
                className="w-full rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-textPrimary focus:border-indigo-500 focus:outline-none"
              >
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
              <FormFieldError message={fieldErrors.departmentId} />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Tanggal Mulai</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  clearFieldError("startDate");
                  clearFieldError("targetDate");
                }}
                className={`w-full rounded-lg border bg-bgSecondary px-3 py-2 text-textPrimary focus:outline-none ${getInputBorderClass(Boolean(fieldErrors.startDate))}`}
              />
              <FormFieldError message={fieldErrors.startDate} />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Tanggal Target</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => {
                  setTargetDate(e.target.value);
                  clearFieldError("targetDate");
                }}
                className={`w-full rounded-lg border bg-bgSecondary px-3 py-2 text-textPrimary focus:outline-none ${getInputBorderClass(Boolean(fieldErrors.targetDate))}`}
              />
              <FormFieldError message={fieldErrors.targetDate} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Prioritas</label>
              <select
                value={prioritas}
                onChange={(e) => setPrioritas(e.target.value)}
                className="w-full rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-textPrimary focus:border-indigo-500 focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-textSecondary">Bobot Board (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                value={Number.isNaN(bobotBoard) ? "" : bobotBoard}
                onChange={(e) => {
                  setBobotBoard(e.target.value === "" ? 0 : Number(e.target.value));
                  clearFieldError("bobotBoard");
                }}
                className={`w-full rounded-lg border bg-bgSecondary px-3 py-2 text-textPrimary focus:outline-none ${getInputBorderClass(Boolean(fieldErrors.bobotBoard))}`}
              />
              <FormFieldError message={fieldErrors.bobotBoard} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="font-medium text-textSecondary">Deskripsi</label>
              <CharacterCounter current={description.length} max={MASTER_LIMITS.DESCRIPTION_MAX} />
            </div>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError("description");
              }}
              placeholder="Jelaskan deskripsi board..."
              className={`w-full rounded-lg border bg-bgSecondary px-3 py-2 text-textPrimary focus:outline-none ${getInputBorderClass(Boolean(fieldErrors.description))}`}
            />
            <FormFieldError message={fieldErrors.description} />
          </div>

          <div className="flex justify-end gap-2 border-t border-borderBase pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-borderBase px-4 py-2 text-textSecondary hover:bg-bgGlass hover:text-textPrimary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
