"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import { Tag, User, X } from "lucide-react";
import api from "../../lib/api";
import { parseApiError } from "../../lib/apiError";
import { useAuthStore } from "../../store/authStore";
import { useKanban } from "../../store/kanbanStore";
import { CharacterCounter } from "../common/CharacterCounter";
import { FormErrorBanner } from "../common/FormErrorBanner";
import { FormFieldError } from "../common/FormFieldError";
import {
  createUserSchema,
  kpiSchema,
  labelSchema,
  MASTER_LIMITS,
  nameEntitySchema,
  roleSchema,
  taskWeightSchema,
  validateWithSchema,
} from "../master-data/masterDataValidation";
import { MasterKpiFields } from "../master-data/MasterKpiFields";
import {
  MasterLabelColorField,
  MasterRoleDepartmentsField,
  MasterTaskWeightFields,
} from "../master-data/MasterRoleAndLabelFields";
import { MasterUserFields } from "../master-data/MasterUserFields";

type MasterModalType =
  | "users"
  | "departments"
  | "roles"
  | "kpis"
  | "kategori-program-kerja"
  | "task-weights"
  | "labels";

interface MasterDataModalProps {
  type: MasterModalType;
  initialData?: Record<string, any> | null;
  onClose: () => void;
  onSuccess: () => void;
}

const TITLE_MAP: Record<MasterModalType, string> = {
  users: "Pengguna",
  departments: "Departemen",
  kpis: "WIG",
  "kategori-program-kerja": "Kategori Program",
  "task-weights": "Bobot Pekerjaan",
  labels: "Label",
  roles: "Jabatan (Role)",
};

const NAME_PLACEHOLDERS: Record<string, string> = {
  users: "Masukkan nama lengkap",
  departments: "Masukkan nama departemen",
  roles: "Masukkan nama jabatan (role)",
  "kategori-program-kerja": "Masukkan nama kategori program",
  labels: "Masukkan nama label",
};

export function MasterDataModal({ type, initialData, onClose, onSuccess }: MasterDataModalProps) {
  const departments = useKanban((state) => state.departments);
  const user = useAuthStore((state) => state.user);
  const isEdit = Boolean(initialData);

  const [roles, setRoles] = useState<{ id: string; name: string }[]>([]);
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [roleId, setRoleId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [baselineValue, setBaselineValue] = useState<number | string>("");
  const [targetValue, setTargetValue] = useState<number | string>("");
  const [measurementUnit, setMeasurementUnit] = useState("%");
  const [bobotKpi, setBobotKpi] = useState<number>(100);
  const [weight, setWeight] = useState(0);
  const [color, setColor] = useState("bg-gray-500 text-white");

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
    if (type === "users") {
      api
        .get("/roles")
        .then((res) => {
          setRoles(res.data);
          if (!initialData && res.data.length > 0) setRoleId(res.data[0].id);
        })
        .catch(() => setFormError("Gagal memuat daftar role."));

      if (!initialData && departments.length > 0) {
        setDepartmentId(departments[0].id);
        setSelectedDepartmentIds([departments[0].id]);
      }
    } else if (type === "kpis" && !initialData) {
      const userDepartmentId =
        user?.departmentId ||
        (user as { department?: { id?: string } } | null)?.department?.id;
      if (userDepartmentId) {
        setDepartmentId(userDepartmentId);
      }
      setBaselineValue("");
      setTargetValue("");
      setMeasurementUnit("%");
    }
  }, [type, departments, initialData, user]);

  useEffect(() => {
    if (!initialData) return;
    if (type === "users") {
      setName(initialData.name || "");
      setEmail(initialData.email || "");
      const primaryDept = initialData.departmentId || initialData.department?.id || "";
      setDepartmentId(primaryDept);
      const viewDepts = initialData.viewDepartments || initialData.view_departments || [];
      setSelectedDepartmentIds(
        viewDepts.length > 0
          ? viewDepts.map((dept: { id: string }) => dept.id)
          : [primaryDept].filter(Boolean),
      );
      setRoleId(initialData.roleId || initialData.role?.id || "");
    } else if (type === "kpis") {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setDepartmentId(initialData.departmentId || initialData.department?.id || "");
      setBaselineValue(initialData.baselineValue ?? initialData.baseline_value ?? "");
      setTargetValue(initialData.targetValue ?? initialData.target_value ?? "");
      setMeasurementUnit(initialData.measurementUnit ?? initialData.measurement_unit ?? "%");
      setBobotKpi(Number(initialData.bobotKpi ?? initialData.bobot_kpi ?? 100));
      if (initialData.targetDate) {
        const parsedDate = new Date(initialData.targetDate);
        setTargetDate(Number.isNaN(parsedDate.getTime()) ? null : parsedDate);
      }
    } else if (type === "task-weights") {
      setWeight(Number(initialData.weight || 0));
    } else if (type === "labels") {
      setName(initialData.name || "");
      setColor(initialData.color || "bg-gray-500 text-white");
    } else if (type === "roles") {
      setName(initialData.name || "");
      const viewDepts = initialData.viewDepartments || initialData.view_departments || [];
      setSelectedDepartmentIds(viewDepts.map((dept: { id: string }) => dept.id));
    } else {
      setName(initialData.name || "");
    }
  }, [initialData, type]);

  const validateForm = (): boolean => {
    let result;
    if (type === "users") {
      result = validateWithSchema(createUserSchema(isEdit), {
        name,
        email,
        password,
        roleId,
        departmentId: departmentId || selectedDepartmentIds[0] || "",
        departmentIds: selectedDepartmentIds,
      });
    } else if (type === "kpis") {
      result = validateWithSchema(kpiSchema, {
        title,
        description,
        targetDate,
        departmentId,
        bobotKpi,
      });
    } else if (type === "task-weights") {
      result = validateWithSchema(taskWeightSchema, { weight });
    } else if (type === "labels") {
      result = validateWithSchema(labelSchema, { name, color });
    } else if (type === "roles") {
      result = validateWithSchema(roleSchema, { name, departmentIds: selectedDepartmentIds });
    } else {
      result = validateWithSchema(nameEntitySchema, { name });
    }

    if (!result.success) {
      setFieldErrors(result.fieldErrors);
      setFormError(result.message);
      return false;
    }

    setFieldErrors({});
    setFormError(null);
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const trimmedName = name.trim();
      const effectiveDeptId = departmentId || selectedDepartmentIds[0] || "";

      if (initialData) {
        if (type === "users") {
          const payload: Record<string, unknown> = {
            name: trimmedName,
            email: email.trim(),
            departmentId: effectiveDeptId,
            roleId,
            departmentIds: Array.from(new Set([...selectedDepartmentIds, effectiveDeptId])),
          };
          if (password) payload.password = password;
          await api.patch(`/users/${initialData.id}`, payload);
        } else if (type === "kpis") {
          await api.put(`/kpis/${initialData.id}`, {
            title: title.trim(),
            description: description.trim(),
            baselineValue,
            targetValue,
            measurementUnit,
            targetDate: targetDate ? format(targetDate, "yyyy-MM-dd") : null,
            departmentId,
            bobotKpi: Number(bobotKpi) || 0,
          });
        } else if (type === "task-weights") {
          await api.put(`/task-weights/${initialData.id}`, { weight });
        } else if (type === "labels") {
          await api.put(`/labels/${initialData.id}`, { name: trimmedName, color });
        } else if (type === "roles") {
          await api.patch(`/roles/${initialData.id}`, {
            name: trimmedName,
            departmentIds: selectedDepartmentIds,
          });
        } else {
          await api.patch(`/${type}/${initialData.id}`, { name: trimmedName });
        }
      } else if (type === "users") {
        await api.post("/users", {
          name: trimmedName,
          email: email.trim(),
          password,
          departmentId: effectiveDeptId,
          roleId,
          departmentIds: Array.from(new Set([...selectedDepartmentIds, effectiveDeptId])),
        });
      } else if (type === "kpis") {
        await api.post("/kpis", {
          title: title.trim(),
          description: description.trim(),
          baselineValue,
          targetValue,
          measurementUnit,
          targetDate: targetDate ? format(targetDate, "yyyy-MM-dd") : null,
          departmentId,
          bobotKpi: Number(bobotKpi) || 0,
        });
      } else if (type === "labels") {
        await api.post("/labels", { name: trimmedName, color });
      } else if (type === "roles") {
        await api.post("/roles", { name: trimmedName, departmentIds: selectedDepartmentIds });
      } else {
        await api.post(`/${type}`, { name: trimmedName });
      }

      onSuccess();
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, onClose]);

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div
        className="flex max-h-[95vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-borderBase bg-bgPrimary shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-borderBase bg-black/[0.02] px-6 py-4 dark:bg-white/[0.02]">
          <h2 className="text-lg font-bold text-textPrimary">
            {isEdit ? "Edit" : "Tambah"} {TITLE_MAP[type]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-textSecondary transition-all hover:bg-bgGlass hover:text-textPrimary"
          >
            <X size={18} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="custom-scrollbar space-y-4 overflow-y-auto p-5">
          <FormErrorBanner message={formError} />

          {type !== "kpis" && type !== "task-weights" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
                  {type === "users" ? (
                    <User size={14} className="text-indigo-400" />
                  ) : (
                    <Tag size={14} className="text-indigo-400" />
                  )}
                  Nama {type === "users" ? "Lengkap" : ""} <span className="text-red-400">*</span>
                </label>
                <CharacterCounter current={name.length} max={MASTER_LIMITS.NAME_MAX} />
              </div>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                placeholder={NAME_PLACEHOLDERS[type] || "Masukkan nama"}
                className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${
                  fieldErrors.name
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                    : "border-gray-200 dark:border-borderBase focus:border-indigo-500 focus:ring-indigo-500/20"
                }`}
              />
              <FormFieldError message={fieldErrors.name} />
            </div>
          )}

          {type === "roles" && (
            <MasterRoleDepartmentsField
              departments={departments}
              selectedDepartmentIds={selectedDepartmentIds}
              error={fieldErrors.departmentIds}
              onToggleDepartment={(id, checked) => {
                clearFieldError("departmentIds");
                setSelectedDepartmentIds((current) =>
                  checked ? current.filter((item) => item !== id) : [...current, id],
                );
              }}
            />
          )}

          {type === "users" && (
            <MasterUserFields
              isEdit={isEdit}
              email={email}
              password={password}
              roleId={roleId}
              departmentId={departmentId}
              selectedDepartmentIds={selectedDepartmentIds}
              roles={roles}
              departments={departments}
              fieldErrors={fieldErrors}
              onEmailChange={(val) => {
                setEmail(val);
                clearFieldError("email");
              }}
              onPasswordChange={(val) => {
                setPassword(val);
                clearFieldError("password");
              }}
              onRoleChange={(val) => {
                setRoleId(val);
                clearFieldError("roleId");
              }}
              onToggleDepartment={(deptId, checked) => {
                clearFieldError("departmentIds");
                clearFieldError("departmentId");
                setSelectedDepartmentIds((current) => {
                  const next = checked
                    ? current.filter((id) => id !== deptId)
                    : [...current, deptId];
                  setDepartmentId((primary) =>
                    primary === deptId && checked ? next[0] || "" : primary || next[0] || "",
                  );
                  return next;
                });
              }}
            />
          )}

          {type === "labels" && (
            <MasterLabelColorField
              color={color}
              error={fieldErrors.color}
              onChange={(val) => {
                setColor(val);
                clearFieldError("color");
              }}
            />
          )}

          {type === "task-weights" && (
            <MasterTaskWeightFields
              level={String(initialData?.level || "")}
              weight={weight}
              error={fieldErrors.weight}
              onChange={(val) => {
                setWeight(val);
                clearFieldError("weight");
              }}
            />
          )}

          {type === "kpis" && (
            <>
            <MasterKpiFields
              title={title}
              description={description}
              departmentId={departmentId}
              targetDate={targetDate}
              bobotKpi={bobotKpi}
              departments={departments}
              fieldErrors={fieldErrors}
              onTitleChange={(val) => {
                setTitle(val);
                clearFieldError("title");
              }}
              onDescriptionChange={(val) => {
                setDescription(val);
                clearFieldError("description");
              }}
              onDepartmentChange={(val) => {
                setDepartmentId(val);
                clearFieldError("departmentId");
              }}
              onTargetDateChange={(val) => {
                setTargetDate(val);
                clearFieldError("targetDate");
              }}
              onBobotChange={(val) => {
                setBobotKpi(val);
                clearFieldError("bobotKpi");
              }}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-textSecondary">
                Nilai Awal WIG
                <input type="number" step="any" value={baselineValue} onChange={(e) => setBaselineValue(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-textPrimary" />
              </label>
              <label className="space-y-1.5 text-sm font-medium text-textSecondary">
                Target Akhir WIG
                <input type="number" step="any" value={targetValue} onChange={(e) => setTargetValue(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-textPrimary" />
              </label>
            </div>
            <label className="block space-y-1.5 text-sm font-medium text-textSecondary">
              Satuan Ukuran
              <input type="text" value={measurementUnit} onChange={(e) => setMeasurementUnit(e.target.value)} placeholder="Contoh: %" className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-textPrimary" />
            </label>
            </>
          )}

          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-borderBase pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-textSecondary transition-all hover:bg-gray-50 hover:text-textPrimary dark:border-borderBase dark:bg-bgSecondary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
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
