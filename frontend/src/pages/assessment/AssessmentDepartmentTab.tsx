import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Loader2,
  Search,
  XCircle,
} from "lucide-react";
import {
  AccuracyStars,
  StatPill,
  WigBreakdownList,
} from "./AssessmentSharedUi";
import {
  avatarColors,
  formatPoints,
  getInitials,
  type DepartmentAssessmentRow,
} from "./assessmentTypes";

export function AssessmentDepartmentTab({
  filteredDepartmentRows,
  searchQuery,
  onSearchChange,
  isLoading,
  error,
  canEdit,
  onUpdateNote,
  onSelectDepartment,
}: {
  filteredDepartmentRows: DepartmentAssessmentRow[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
  error: string | null;
  canEdit: boolean;
  onUpdateNote: (departmentId: string, note: string) => void;
  onSelectDepartment: (departmentName: string) => void;
}) {
  return (
    <>
      <section className="rounded-2xl border border-borderBase bg-bgSecondary/70 p-4 shadow-sm">
        <div className="relative w-full lg:max-w-sm">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
          />
          <input
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari departemen..."
            className="w-full rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-9 pr-4 text-sm text-textPrimary outline-none transition focus:border-cyan-500"
          />
        </div>
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-textSecondary">
          <Loader2 size={20} className="mr-2 animate-spin" /> Memuat penilaian
          departemen...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-500">
          {error}
        </div>
      ) : filteredDepartmentRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 py-20 text-center text-textSecondary">
          Belum ada data penilaian departemen.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filteredDepartmentRows.map((row, index) => {
            const color = avatarColors[index % avatarColors.length];
            return (
              <article
                key={row.id}
                onClick={() => onSelectDepartment(row.name)}
                className="cursor-pointer overflow-hidden rounded-3xl border border-borderBase bg-bgSecondary p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-400/40 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-lg font-bold text-white shadow-lg`}
                    >
                      {getInitials(row.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-textPrimary">
                        {row.name}
                      </h2>
                      <div className="mt-1 text-xs text-textSecondary">
                        {row.people} pegawai terlibat · Klik untuk melihat
                        penilaian individual
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="flex items-baseline justify-end gap-2 text-lg font-bold text-cyan-600 dark:text-cyan-400">
                      <span>Bobot Diraih</span>
                      <span className="text-cyan-500">
                        {formatPoints(row.combinedAchievedPoints)}
                      </span>
                      <span>
                        | KPI Diraih {row.combinedAchievement.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <StatPill
                    icon={<BriefcaseBusiness size={13} />}
                    label="Jumlah Pekerjaan"
                    value={row.totalJobs}
                    tone="border-slate-500/20 bg-slate-500/5 text-slate-500"
                  />
                  <StatPill
                    icon={<XCircle size={13} />}
                    label="Pekerjaan Baru"
                    value={row.newJobs}
                    tone="border-blue-500/20 bg-blue-500/5 text-blue-500"
                  />
                  <StatPill
                    icon={<Clock3 size={13} />}
                    label="Pekerjaan Proses"
                    value={row.progressJobs}
                    tone="border-amber-500/20 bg-amber-500/5 text-amber-500"
                  />
                  <StatPill
                    icon={<CheckCircle2 size={13} />}
                    label="Pekerjaan Selesai"
                    value={row.doneJobs}
                    tone="border-emerald-500/20 bg-emerald-500/5 text-emerald-500"
                  />
                </div>
                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Progres Bobot WIG
                      </span>
                      <span className="font-bold text-cyan-600 dark:text-cyan-400">
                        {row.wigAchievement.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all"
                        style={{ width: `${row.wigAchievement}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                      <span>
                        {formatPoints(row.wigAchievedPoints)} poin tercapai
                      </span>
                      <span>
                        {formatPoints(row.wigAllocatedPoints)} poin dialokasikan
                      </span>
                    </div>
                    <WigBreakdownList items={row.wigBreakdown} />
                  </div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Progres Bobot Program Kerja
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {(row.programAllocatedPoints > 0
                          ? Math.min(
                              100,
                              (row.programAchievedPoints /
                                row.programAllocatedPoints) *
                                100,
                            )
                          : 0
                        ).toFixed(1)}
                        %
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all"
                        style={{
                          width: `${row.programAllocatedPoints > 0 ? Math.min(100, (row.programAchievedPoints / row.programAllocatedPoints) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                      <span>
                        {formatPoints(row.programAchievedPoints)} poin tercapai
                      </span>
                      <span>
                        {formatPoints(row.programAllocatedPoints)} poin
                        dialokasikan
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Gabungan WIG + Program Kerja
                      </span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {row.combinedAchievement.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-borderBase/60">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${color} transition-all`}
                        style={{ width: `${row.combinedAchievement}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-textSecondary">
                      <span>
                        {formatPoints(row.combinedAchievedPoints)} poin tercapai
                      </span>
                      <span>
                        {formatPoints(row.combinedAllocatedPoints)} poin
                        dialokasikan
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Penilaian Ketepatan Waktu
                      </span>
                      <span className="font-bold text-amber-600">
                        {row.punctuality.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2">
                      <AccuracyStars
                        value={Math.round(row.punctuality / 20)}
                        disabled
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Penilaian Ketelitian
                      </span>
                      <span className="font-bold text-emerald-600">
                        {row.accuracy.toFixed(1)} poin
                      </span>
                    </div>
                    <div className="mt-2">
                      <AccuracyStars
                        value={Math.round(row.accuracy / 20)}
                        disabled
                      />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-purple-500/20 bg-purple-500/[0.04] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-textSecondary">
                        Kedisiplinan Avicenna Way
                      </span>
                      <span className="font-bold text-purple-600">
                        {(row.avicennaDiscipline ?? 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2">
                      <AccuracyStars
                        value={Math.round((row.avicennaDiscipline ?? 0) / 20)}
                        disabled
                      />
                    </div>
                  </div>
                </div>
                <label className="mt-3 block rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                  <span className="text-xs font-semibold text-textSecondary">
                    Catatan Penilaian
                  </span>
                  <textarea
                    value={row.note || ""}
                    onChange={(event) =>
                      onUpdateNote(row.id, event.target.value)
                    }
                    onClick={(event) => event.stopPropagation()}
                    readOnly={!canEdit}
                    disabled={!canEdit}
                    rows={3}
                    placeholder={
                      canEdit
                        ? "Tulis catatan penilaian departemen..."
                        : "Hanya admin yang dapat menulis catatan penilaian"
                    }
                    className="mt-2 w-full resize-y rounded-xl border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary outline-none transition focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-75"
                  />
                </label>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
