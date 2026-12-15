import { Tag, Target } from "lucide-react";
import { FormFieldError } from "@/components/common/FormFieldError";

const LABEL_COLOR_OPTIONS = [
  { value: "bg-gray-500 text-white", label: "Gray" },
  { value: "bg-red-500 text-white", label: "Red" },
  { value: "bg-orange-500 text-white", label: "Orange" },
  { value: "bg-amber-500 text-white", label: "Amber" },
  { value: "bg-yellow-500 text-black", label: "Yellow" },
  { value: "bg-lime-500 text-black", label: "Lime" },
  { value: "bg-green-500 text-white", label: "Green" },
  { value: "bg-emerald-500 text-white", label: "Emerald" },
  { value: "bg-teal-500 text-white", label: "Teal" },
  { value: "bg-cyan-500 text-black", label: "Cyan" },
  { value: "bg-sky-500 text-white", label: "Sky" },
  { value: "bg-blue-500 text-white", label: "Blue" },
  { value: "bg-indigo-500 text-white", label: "Indigo" },
  { value: "bg-violet-500 text-white", label: "Violet" },
  { value: "bg-purple-500 text-white", label: "Purple" },
  { value: "bg-fuchsia-500 text-white", label: "Fuchsia" },
  { value: "bg-pink-500 text-white", label: "Pink" },
  { value: "bg-rose-500 text-white", label: "Rose" },
];

interface DepartmentOption {
  id: string;
  name: string;
}

export function MasterRoleDepartmentsField({
  departments,
  selectedDepartmentIds,
  error,
  onToggleDepartment,
}: {
  departments: DepartmentOption[];
  selectedDepartmentIds: string[];
  error?: string;
  onToggleDepartment: (id: string, checked: boolean) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-borderBase bg-bgGlass/40 p-4">
      <div>
        <label className="text-sm font-semibold text-textPrimary">Departemen yang dapat dilihat</label>
        <p className="mt-1 text-xs text-textSecondary">
          Pilih satu atau beberapa departemen yang boleh dilihat oleh role ini.
        </p>
      </div>
      <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {departments.map((department) => {
          const checked = selectedDepartmentIds.includes(department.id);
          return (
            <label
              key={department.id}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-sm text-textPrimary transition hover:border-indigo-400"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleDepartment(department.id, checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>{department.name}</span>
            </label>
          );
        })}
      </div>
      {departments.length === 0 && <p className="text-xs text-textSecondary">Belum ada departemen.</p>}
      <FormFieldError message={error} />
    </div>
  );
}

export function MasterLabelColorField({
  color,
  error,
  onChange,
}: {
  color: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
        <Tag size={14} className="text-indigo-400" />
        Warna (Tailwind Class) <span className="text-red-400">*</span>
      </label>
      <div className="relative">
        <select
          value={color}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full appearance-none rounded-lg border bg-white p-3 pr-10 text-sm text-textPrimary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
              : "border-gray-200 dark:border-borderBase focus:border-indigo-500 focus:ring-indigo-500/20"
          }`}
        >
          {LABEL_COLOR_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
          <svg className="h-4 w-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm text-textSecondary">
        Preview: <span className={`rounded-md px-2 py-1 text-xs ${color}`}>Warna Terpilih</span>
      </div>
      <FormFieldError message={error} />
    </div>
  );
}

export function MasterTaskWeightFields({
  level,
  weight,
  error,
  onChange,
}: {
  level: string;
  weight: number;
  error?: string;
  onChange: (value: number) => void;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <Target size={14} className="text-indigo-400" />
          Level
        </label>
        <input
          type="text"
          disabled
          value={level}
          className="w-full rounded-lg border border-gray-200 bg-gray-100 p-3 text-sm capitalize text-textPrimary opacity-70 dark:border-borderBase dark:bg-bgPrimary"
        />
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <Target size={14} className="text-indigo-400" />
          Bobot (Nilai) <span className="text-red-400">*</span>
        </label>
        <input
          type="number"
          min="1"
          max="100"
          value={Number.isNaN(weight) ? "" : weight}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
          className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
              : "border-gray-200 dark:border-borderBase focus:border-indigo-500 focus:ring-indigo-500/20"
          }`}
        />
        <FormFieldError message={error} />
      </div>
    </>
  );
}
