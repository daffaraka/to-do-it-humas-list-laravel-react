import { Lock, Mail, User } from "lucide-react";
import { FormFieldError } from "@/components/common/FormFieldError";

interface DepartmentOption {
  id: string;
  name: string;
}

interface RoleOption {
  id: string;
  name: string;
}

interface MasterUserFieldsProps {
  isEdit: boolean;
  email: string;
  password: string;
  roleId: string;
  departmentId: string;
  selectedDepartmentIds: string[];
  roles: RoleOption[];
  departments: DepartmentOption[];
  fieldErrors: Record<string, string>;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  onToggleDepartment: (departmentId: string, checked: boolean) => void;
}

const getInputBorderClass = (hasError: boolean): string =>
  hasError
    ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
    : "border-gray-200 dark:border-borderBase focus:border-indigo-500 focus:ring-indigo-500/20";

export function MasterUserFields({
  isEdit,
  email,
  password,
  roleId,
  departmentId,
  selectedDepartmentIds,
  roles,
  departments,
  fieldErrors,
  onEmailChange,
  onPasswordChange,
  onRoleChange,
  onToggleDepartment,
}: MasterUserFieldsProps) {
  return (
    <>
      <div className="space-y-2 rounded-xl border border-borderBase bg-bgGlass/40 p-4">
        <div>
          <label className="text-sm font-semibold text-textPrimary">
            Departemen yang dapat diakses <span className="text-red-400">*</span>
          </label>
          <p className="mt-1 text-xs text-textSecondary">
            Checklist satu atau beberapa departemen. Departemen pertama yang dipilih menjadi departemen utama.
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
        {selectedDepartmentIds.length > 0 && (
          <p className="text-[11px] text-indigo-500">
            Departemen utama: {departments.find((d) => d.id === departmentId)?.name || "-"}
          </p>
        )}
        <FormFieldError message={fieldErrors.departmentIds || fieldErrors.departmentId} />
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <Mail size={14} className="text-indigo-400" />
          Email <span className="text-red-400">*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="email@example.com"
          className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.email))}`}
        />
        <FormFieldError message={fieldErrors.email} />
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <Lock size={14} className="text-indigo-400" />
          Password {!isEdit && <span className="text-red-400">*</span>}
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          placeholder={isEdit ? "Biarkan kosong jika tidak ingin mengubah password" : "Minimal 6 karakter"}
          className={`w-full rounded-lg border bg-white p-3 text-sm text-textPrimary placeholder-textSecondary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.password))}`}
        />
        <FormFieldError message={fieldErrors.password} />
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm font-medium text-textSecondary">
          <User size={14} className="text-indigo-400" />
          Role <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <select
            value={roleId}
            onChange={(e) => onRoleChange(e.target.value)}
            className={`w-full appearance-none rounded-lg border bg-white p-3 pr-10 text-sm text-textPrimary transition-all focus:outline-none focus:ring-2 dark:bg-bgSecondary ${getInputBorderClass(Boolean(fieldErrors.roleId))}`}
          >
            <option value="">Pilih Role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id} className="bg-bgSecondary text-textPrimary">
                {r.name}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <svg className="h-4 w-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        <FormFieldError message={fieldErrors.roleId} />
      </div>
    </>
  );
}
