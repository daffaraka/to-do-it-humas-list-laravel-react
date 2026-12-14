"use client";

import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import DatePicker from 'react-datepicker';
import { id as dateFnsIdLocale } from 'date-fns/locale';
import { format } from 'date-fns';
import { X, User, Briefcase, Lock, Mail, Tag, Target } from 'lucide-react';
import api from '../../lib/api';
import { useKanban } from '../../store/kanbanStore';
import { useAuthStore } from '../../store/authStore';

interface MasterDataModalProps {
  type: 'users' | 'departments' | 'roles' | 'kpis' | 'kategori-program-kerja' | 'task-weights' | 'labels';
  initialData?: any;
  onClose: () => void;
  onSuccess: () => void;
}

export function MasterDataModal({ type, initialData, onClose, onSuccess }: MasterDataModalProps) {
  const departments = useKanban((state) => state.departments);
  const [roles, setRoles] = useState<{
    id: string;
    name: string;
    viewDepartments?: { id: string; name: string }[];
    view_departments?: { id: string; name: string }[];
  }[]>([]);
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [roleId, setRoleId] = useState('');
  // KPI specific
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [bobotKpi, setBobotKpi] = useState<number>(100);
  // Task Weight specific
  const [weight, setWeight] = useState(0);
  // Label specific
  const [color, setColor] = useState('bg-gray-500 text-white');

  const user = useAuthStore(state => state.user);

  const selectedRole = roles.find((role) => role.id === roleId);
  const selectedRoleDepartments = selectedRole?.viewDepartments || selectedRole?.view_departments || [];
  const assignableDepartments = selectedRole
    ? selectedRole.name.toLowerCase() === 'admin'
      ? departments
      : departments.filter((department) => selectedRoleDepartments.some((viewDepartment) => viewDepartment.id === department.id))
    : departments;

  useEffect(() => {
    if (type === 'users') {
      // Fetch roles for user creation
      api.get('/roles').then(res => {
        setRoles(res.data);
        if (!initialData && res.data.length > 0) setRoleId(res.data[0].id);
      }).catch(console.error);

      if (!initialData && departments.length > 0) {
        setDepartmentId(departments[0].id);
        setSelectedDepartmentIds([departments[0].id]);
      }
    } else if (type === 'kpis') {
      if (!initialData && (user as any)?.department?.id) {
        setDepartmentId((user as any).department.id);
      }
    }
  }, [type, departments, initialData, user]);

  useEffect(() => {
    if (type !== 'users' || !roleId || !roles.length) return;
    if (assignableDepartments.some((department) => department.id === departmentId)) return;
    setDepartmentId(assignableDepartments[0]?.id || '');
  }, [type, roleId, roles, departmentId, assignableDepartments]);

  useEffect(() => {
    if (initialData) {
      if (type === 'users') {
        setName(initialData.name || '');
        setEmail(initialData.email || '');
        setDepartmentId(initialData.departmentId || (initialData.department?.id) || '');
        const viewDepartments = initialData.viewDepartments || initialData.view_departments || [];
        setSelectedDepartmentIds(
          viewDepartments.length > 0
            ? viewDepartments.map((department: any) => department.id)
            : [initialData.departmentId || initialData.department?.id].filter(Boolean),
        );
        setRoleId(initialData.roleId || (initialData.role?.id) || '');
      } else if (type === 'kpis') {
        setTitle(initialData.title || '');
        setDescription(initialData.description || '');
        setDepartmentId(initialData.departmentId || (initialData.department?.id) || '');
        setBobotKpi(Number(initialData.bobotKpi ?? initialData.bobot_kpi ?? 100));
        if (initialData.targetDate) {
          const parsedDate = new Date(initialData.targetDate);
          setTargetDate(Number.isNaN(parsedDate.getTime()) ? null : parsedDate);
        }
      } else if (type === 'task-weights') {
        setWeight(initialData.weight || 0);
      } else if (type === 'labels') {
        setName(initialData.name || '');
        setColor(initialData.color || 'bg-gray-500 text-white');
      } else if (type === 'roles') {
        setName(initialData.name || '');
        const viewDepartments = initialData.viewDepartments || initialData.view_departments || [];
        setSelectedDepartmentIds(viewDepartments.map((department: any) => department.id));
      } else {
        setName(initialData.name || '');
      }
    }
  }, [initialData, type]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (type !== 'kpis' && type !== 'task-weights' && !name.trim()) return;
    if (type === 'kpis' && !title.trim()) return;
    if (type === 'task-weights' && weight < 1) return;
    if (type === 'labels' && !color) return;
    if (type === 'users' && !initialData && (!email || !password || !departmentId || !roleId)) return;

    setLoading(true);
    try {
      if (initialData) {
        // EDIT MODE
        if (type === 'users') {
          const payload: any = {
            name,
            email,
            departmentId,
            roleId,
            departmentIds: Array.from(new Set([...selectedDepartmentIds, departmentId])),
          };
          if (password) payload.password = password;
          await api.patch(`/users/${initialData.id}`, payload);
        } else if (type === 'kpis') {
          await api.put(`/kpis/${initialData.id}`, {
            title,
            description,
            targetDate: targetDate ? format(targetDate, "yyyy-MM-dd") : null,
            departmentId,
            bobotKpi: Number(bobotKpi) || 0,
          });
        } else if (type === 'task-weights') {
          await api.put(`/task-weights/${initialData.id}`, { weight });
        } else if (type === 'labels') {
          await api.put(`/labels/${initialData.id}`, { name, color });
        } else if (type === 'roles') {
          await api.patch(`/roles/${initialData.id}`, { name, departmentIds: selectedDepartmentIds });
        } else {
          await api.patch(`/${type}/${initialData.id}`, { name });
        }
      } else {
        // CREATE MODE
        if (type === 'users') {
          await api.post('/users', {
            name,
            email,
            password,
            departmentId,
            roleId,
            departmentIds: Array.from(new Set([...selectedDepartmentIds, departmentId])),
          });
        } else if (type === 'kpis') {
          await api.post('/kpis', {
            title,
            description,
            targetDate: targetDate ? format(targetDate, "yyyy-MM-dd") : null,
            departmentId,
            bobotKpi: Number(bobotKpi) || 0,
          });
        } else if (type === 'labels') {
          await api.post('/labels', { name, color });
        } else if (type === 'roles') {
          await api.post('/roles', { name, departmentIds: selectedDepartmentIds });
        } else {
          await api.post(`/${type}`, { name });
        }
      }
      onSuccess();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menyimpan data');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    const action = initialData ? 'Edit' : 'Tambah';
    if (type === 'users') return `${action} Pengguna`;
    if (type === 'departments') return `${action} Departemen`;
    if (type === 'kpis') return `${action} WIG`;
    if (type === 'kategori-program-kerja') return `${action} Kategori Program`;
    if (type === 'task-weights') return `${action} Bobot Pekerjaan`;
    if (type === 'labels') return `${action} Label`;
    return `${action} Jabatan (Role)`;
  };

  const namePlaceholders: Record<string, string> = {
    users: 'Masukkan nama lengkap',
    departments: 'Masukkan nama departemen',
    roles: 'Masukkan nama jabatan (role)',
    'kategori-program-kerja': 'Masukkan nama kategori program',
    labels: 'Masukkan nama label',
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="bg-bgPrimary w-full max-w-md max-h-[95vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-black/[0.05] dark:border-white/[0.05] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 bg-black/[0.02] dark:bg-white/[0.02] shrink-0">
          <h2 className="text-xl font-bold text-textPrimary flex items-center gap-2">
            {getTitle()}
          </h2>
          <button
            onClick={onClose}
            className="p-2 bg-black/[0.05] dark:bg-white/[0.05] rounded-full text-textSecondary hover:text-textPrimary hover:bg-black/[0.1] dark:hover:bg-white/[0.1] transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar">
          {/* Name Field (Common) */}
          {type !== 'kpis' && type !== 'task-weights' && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                {type === 'users' ? <User size={14} className="text-indigo-400" /> : <Tag size={14} className="text-indigo-400" />}
                Nama {type === 'users' ? 'Lengkap' : ''} <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                autoFocus
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={namePlaceholders[type] || 'Masukkan nama'}
                className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all placeholder-textSecondary"
              />
            </div>
          )}

          {/* Label Specific Fields */}
          {type === 'roles' && (
            <div className="space-y-2 rounded-2xl border border-borderBase bg-bgGlass/40 p-4">
              <div>
                <label className="text-sm font-semibold text-textPrimary">Departemen yang dapat dilihat</label>
                <p className="mt-1 text-xs text-textSecondary">Pilih satu atau beberapa departemen yang boleh dilihat oleh role ini.</p>
              </div>
              <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {departments.map((department) => {
                  const checked = selectedDepartmentIds.includes(department.id);
                  return <label key={department.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-sm text-textPrimary transition hover:border-indigo-400">
                    <input type="checkbox" checked={checked} onChange={() => setSelectedDepartmentIds((current) => checked ? current.filter((id) => id !== department.id) : [...current, department.id])} className="h-4 w-4 accent-indigo-600" />
                    <span>{department.name}</span>
                  </label>;
                })}
              </div>
              {departments.length === 0 && <p className="text-xs text-textSecondary">Belum ada departemen.</p>}
            </div>
          )}

          {type === 'users' && (
            <div className="space-y-2 rounded-2xl border border-borderBase bg-bgGlass/40 p-4">
              <div>
                <label className="text-sm font-semibold text-textPrimary">
                  Departemen yang dapat diakses
                </label>
                <p className="mt-1 text-xs text-textSecondary">
                  Checklist satu atau beberapa departemen. Departemen pertama yang dipilih menjadi departemen utama.
                </p>
              </div>
              <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {departments.map((department) => {
                  const checked = selectedDepartmentIds.includes(department.id);
                  return (
                    <label key={department.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-borderBase bg-bgSecondary px-3 py-2 text-sm text-textPrimary transition hover:border-indigo-400">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedDepartmentIds((current) => {
                            const next = checked
                              ? current.filter((id) => id !== department.id)
                              : [...current, department.id];
                            setDepartmentId((primary) =>
                              primary === department.id && checked
                                ? next[0] || ''
                                : primary || next[0] || '',
                            );
                            return next;
                          });
                        }}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span>{department.name}</span>
                    </label>
                  );
                })}
              </div>
              {selectedDepartmentIds.length > 0 && (
                <p className="text-[11px] text-indigo-500">
                  Departemen utama: {departments.find((department) => department.id === departmentId)?.name || '-'}
                </p>
              )}
            </div>
          )}

          {/* Label Specific Fields */}
          {type === 'labels' && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                <Tag size={14} className="text-indigo-400" />
                Warna (Tailwind Class) <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 pr-10 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all appearance-none"
                >
                  <option value="bg-gray-500 text-white">Gray</option>
                  <option value="bg-red-500 text-white">Red</option>
                  <option value="bg-orange-500 text-white">Orange</option>
                  <option value="bg-amber-500 text-white">Amber</option>
                  <option value="bg-yellow-500 text-black">Yellow</option>
                  <option value="bg-lime-500 text-black">Lime</option>
                  <option value="bg-green-500 text-white">Green</option>
                  <option value="bg-emerald-500 text-white">Emerald</option>
                  <option value="bg-teal-500 text-white">Teal</option>
                  <option value="bg-cyan-500 text-black">Cyan</option>
                  <option value="bg-sky-500 text-white">Sky</option>
                  <option value="bg-blue-500 text-white">Blue</option>
                  <option value="bg-indigo-500 text-white">Indigo</option>
                  <option value="bg-violet-500 text-white">Violet</option>
                  <option value="bg-purple-500 text-white">Purple</option>
                  <option value="bg-fuchsia-500 text-white">Fuchsia</option>
                  <option value="bg-pink-500 text-white">Pink</option>
                  <option value="bg-rose-500 text-white">Rose</option>
                </select>
                <div className="absolute top-1/2 -translate-y-1/2 right-3 pointer-events-none">
                  <svg className="w-4 h-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm text-textSecondary">
                Preview: <span className={`px-2 py-1 text-xs rounded-full ${color}`}>Warna Terpilih</span>
              </div>
            </div>
          )}

          {/* Task Weight Specific Fields */}
          {type === 'task-weights' && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                <Target size={14} className="text-indigo-400" />
                Level
              </label>
              <input
                type="text"
                disabled
                value={initialData?.level || ''}
                className="w-full bg-gray-100 border border-gray-200 dark:bg-bgPrimary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary capitalize opacity-70"
              />
            </div>
          )}
          {type === 'task-weights' && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                <Target size={14} className="text-indigo-400" />
                Bobot (Nilai) <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all"
              />
            </div>
          )}

          {/* WIG Specific Fields */}
          {type === 'kpis' && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Tag size={14} className="text-indigo-400" />
                  Judul WIG <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Implementasi Website E-Commerce"
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all placeholder-textSecondary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Briefcase size={14} className="text-indigo-400" />
                  Departemen
                </label>
                <div className="relative">
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 pr-10 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all appearance-none"
                  >
                    <option value="">Pilih Departemen</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id} className="bg-bgSecondary text-textPrimary">{d.name}</option>
                    ))}
                  </select>
                  <div className="absolute top-1/2 -translate-y-1/2 right-3 pointer-events-none">
                    <svg className="w-4 h-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                  </div>
                </div>
                <p className='text-red-400 text-xs'>* Jika tidak dipilih maka akan otomatis menyimpan sesuai departmen user yang sedang login</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  Deskripsi Singkat
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan tujuan dan ruang lingkup WIG ini..."
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all placeholder-textSecondary min-h-[100px]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  Tanggal Target <span className="text-red-400">*</span>
                </label>
                <DatePicker
                  selected={targetDate}
                  onChange={(date: any) => setTargetDate(date)}
                  dateFormat="dd/MM/yyyy"
                  locale={dateFnsIdLocale}
                  placeholderText="dd/mm/yyyy"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  onKeyDown={(e) => e.preventDefault()}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl px-4 py-3 text-sm text-textPrimary dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 placeholder-textSecondary transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  Bobot WIG (%)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={bobotKpi}
                  onChange={(e) => setBobotKpi(Number(e.target.value))}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all"
                />
              </div>

            </>
          )}

          {/* User Specific Fields */}
          {type === 'users' && (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Mail size={14} className="text-indigo-400" />
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all placeholder-textSecondary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                  <Lock size={14} className="text-indigo-400" />
                  Password {!initialData && <span className="text-red-400">*</span>}
                </label>
                <input
                  type="password"
                  required={!initialData}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={initialData ? "Biarkan kosong jika tidak ingin mengubah password" : "••••••••"}
                  className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all placeholder-textSecondary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary flex items-center gap-2">
                    <User size={14} className="text-indigo-400" />
                    Role <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={roleId}
                      onChange={(e) => setRoleId(e.target.value)}
                      className="w-full bg-white border border-gray-200 dark:bg-bgSecondary dark:border-borderBase rounded-xl p-3 pr-10 text-sm text-textPrimary focus:outline-none focus:ring-2 focus:ring-gray-200 focus:border-gray-400 transition-all appearance-none"
                    >
                      {roles.map(r => (
                        <option key={r.id} value={r.id} className="bg-bgSecondary text-textPrimary">{r.name}</option>
                      ))}
                    </select>
                    <div className="absolute top-1/2 -translate-y-1/2 right-3 pointer-events-none">
                      <svg className="w-4 h-4 text-textSecondary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-borderBase shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-textSecondary bg-white border border-gray-200 hover:bg-gray-50 hover:text-textPrimary rounded-xl transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={
                loading ||
                (type === 'kpis'
                  ? !title.trim()
                  : type === 'task-weights'
                    ? weight < 1
                    : !name.trim())
              }
              className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 border border-indigo-700 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-sm transition-all"
            >
              {loading ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
