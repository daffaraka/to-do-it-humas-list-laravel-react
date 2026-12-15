import DatePicker from "react-datepicker";
import { id as dateFnsIdLocale } from "date-fns/locale";
import { Briefcase, Tag } from "lucide-react";
import { CharacterCounter } from "@/components/common/CharacterCounter";
import { FormFieldError } from "@/components/common/FormFieldError";
import { MASTER_LIMITS } from "./masterDataValidation";

interface DepartmentOption {
  id: string;
  name: string;
}

interface MasterKpiFieldsProps {
  title: string;
  description: string;
  departmentId: string;
  targetDate: Date | null;
  bobotKpi: number;
  departments: DepartmentOption[];
  fieldErrors: Record<string, string>;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onTargetDateChange: (value: Date | null) => void;
  onBobotChange: (value: number) => void;
}

const getInputBorderClass = (hasError: boolean): string =>
  hasError
    ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
    : "border-gray-200 dark:border-borderBase focus:border-indigo-500 focus:ring-indigo-500/20";

export function MasterKpiFields({
  title,
  description,
  departmentId,
  targetDate,
  bobotKpi,
  departments,
  fieldErrors,
  onTitleChange,
  onDescriptionChange,
  onDepartmentChange,
  onTargetDateChange,
  onBobotChange,
}: MasterKpiFieldsProps) {
  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
            <Tag size={14} className="text-indigo-400" />
            Judul WIG <span className="text-red-400">*</span>
          </label>
          <CharacterCounter current={title.length} max={MASTER_LIMITS.TITLE_MAX} />
        </div>
        <textarea
          rows={2}
          autoFocus
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Contoh: Implementasi Website E-Commerce"
          className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.title))}`}
        />
        <FormFieldError message={fieldErrors.title} />
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <Briefcase size={14} className="text-indigo-400" />
          Departemen
        </label>
        <div className="relative">
          <select
            value={departmentId}
            onChange={(e) => onDepartmentChange(e.target.value)}
            className={`w-full appearance-none rounded-lg border bg-white p-3 pr-10 text-sm text-textPrimary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.departmentId))}`}
          >
            <option value="">Pilih Departemen</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id} className="bg-bgSecondary text-textPrimary">
                {d.name}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <svg className="h-4 w-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        <p className="text-xs text-textSecondary">
          Jika tidak dipilih, otomatis mengikuti departemen user yang sedang login.
        </p>
        <FormFieldError message={fieldErrors.departmentId} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-medium text-textSecondary">Deskripsi Singkat</label>
          <CharacterCounter current={description.length} max={MASTER_LIMITS.DESCRIPTION_MAX} />
        </div>
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Jelaskan tujuan dan ruang lingkup WIG ini..."
          className={`min-h-[110px] w-full rounded-lg border bg-white p-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.description))}`}
        />
        <FormFieldError message={fieldErrors.description} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-textSecondary">
          Tanggal Target <span className="text-red-400">*</span>
        </label>
        <DatePicker
          selected={targetDate}
          onChange={(date: Date | null) => onTargetDateChange(date)}
          dateFormat="dd/MM/yyyy"
          locale={dateFnsIdLocale}
          placeholderText="dd/mm/yyyy"
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          onKeyDown={(e) => e.preventDefault()}
          className={`w-full rounded-lg border bg-white px-4 py-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary dark:text-white ${getInputBorderClass(Boolean(fieldErrors.targetDate))}`}
        />
        <FormFieldError message={fieldErrors.targetDate} />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-textSecondary">Bobot WIG (%)</label>
        <input
          type="number"
          min="0"
          max="100"
          step="any"
          value={Number.isNaN(bobotKpi) ? "" : bobotKpi}
          onChange={(e) => onBobotChange(e.target.value === "" ? 0 : Number(e.target.value))}
          className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.bobotKpi))}`}
        />
        <FormFieldError message={fieldErrors.bobotKpi} />
      </div>
    </>
  );
}
