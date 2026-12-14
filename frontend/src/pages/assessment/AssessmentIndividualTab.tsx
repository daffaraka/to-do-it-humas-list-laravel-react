import {
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Info,
  Loader2,
  Search,
  UserRound,
  XCircle,
} from "lucide-react";
import {
  AccuracyStars,
  AvicennaInlineSummary,
  ScoreBar,
  StatPill,
  WigBreakdownList,
} from "./AssessmentSharedUi";
import {
  avatarColor,
  formatPoints,
  getInitials,
  type AssessmentRow,
} from "./assessmentTypes";

export function AssessmentIndividualTab({
  filteredRows,
  departments,
  searchQuery,
  onSearchChange,
  departmentFilter,
  onDepartmentFilterChange,
  sortBy,
  onSortByChange,
  isLoading,
  error,
  canEdit,
  onUpdateNote,
}: {
  filteredRows: AssessmentRow[];
  departments: string[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;
  sortBy: "points" | "achievement" | "jobs";
  onSortByChange: (value: "points" | "achievement" | "jobs") => void;
  isLoading: boolean;
  error: string | null;
  canEdit: boolean;
  onUpdateNote: (userId: string, note: string) => void;
}) {
  return (
    <>
      <section className="rounded-2xl border border-borderBase bg-bgSecondary/70 p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary"
            />
            <input
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Cari nama pegawai..."
              className="w-full rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-9 pr-4 text-sm text-textPrimary outline-none transition focus:border-indigo-500"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <span className="sr-only">Departemen</span>
              <select
                value={departmentFilter}
                onChange={(event) => onDepartmentFilterChange(event.target.value)}
                className="w-full appearance-none rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-3 pr-9 text-sm text-textPrimary outline-none focus:border-indigo-500 sm:w-52"
              >
                <option value="all">Semua Departemen</option>
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary"
              />
            </label>
            <label className="relative">
              <span className="sr-only">Urutkan</span>
              <select
                value={sortBy}
                onChange={(event) =>
                  onSortByChange(event.target.value as typeof sortBy)
                }
                className="w-full appearance-none rounded-xl border border-borderBase bg-bgPrimary py-2.5 pl-3 pr-9 text-sm text-textPrimary outline-none focus:border-indigo-500 sm:w-52"
              >
                <option value="points">Bobot diraih tertinggi</option>
                <option value="achievement">Ketercapaian tertinggi</option>
                <option value="jobs">Jumlah pekerjaan terbanyak</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4 text-sm text-textSecondary">
        <div className="flex items-start gap-3">
          <Info size={18} className="mt-0.5 shrink-0 text-indigo-500" />
          <p className="leading-6">
            <span className="font-semibold text-textPrimary">Rumus KPI:</span>{" "}
            Low = 1, Medium = 3, High = 5. Poin pekerjaan dihitung proporsional
            terhadap Bobot Board, lalu hanya pekerjaan berstatus Selesai yang
            masuk ke Bobot Diraih. Ketercapaian = Bobot Diraih ÷ Total Bobot
            Pekerjaan × 100%.
          </p>
        </div>
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-textSecondary">
          <Loader2 size={20} className="mr-2 animate-spin" /> Memuat penilaian...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-500">
          {error}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderBase bg-bgSecondary/50 py-20 text-center text-textSecondary">
          Tidak ada pegawai yang sesuai filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filteredRows.map((row, index) => {
            const color = avatarColor(row.name);
            return (
              <article
                key={row.id}
                className="group overflow-hidden rounded-3xl border border-borderBase bg-bgSecondary p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400/40 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <div
                      className={`relative shrink-0 rounded-2xl bg-gradient-to-br ${color} p-1 shadow-lg`}
                    >
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-white/80 bg-bgSecondary text-lg font-bold text-textPrimary">
                        <span
                          className={`bg-gradient-to-br ${color} bg-clip-text text-transparent`}
                        >
                          {getInitials(row.name)}
                        </span>
                      </div>
                      {index === 0 &&
                        sortBy === "points" &&
                        row.achievedPoints > 0 && (
                          <div className="absolute -right-2 -top-2 rounded-full border-2 border-bgSecondary bg-amber-400 p-1 text-amber-950">
                            <Award size={13} />
                          </div>
                        )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-textPrimary">
                        {row.name}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-textSecondary">
                        <span className="inline-flex items-center gap-1">
                          <UserRound size={12} /> {row.role?.name || "Pegawai"}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-textSecondary/50" />
                        <span>
                          {row.department?.name || "Tanpa departemen"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="flex items-baseline justify-end gap-2 text-lg font-bold text-indigo-600 dark:text-indigo-400">
                      <span>Bobot Diraih</span>
                      <span className="text-indigo-500">
                        {formatPoints(row.achievedPoints)}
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
                  <AvicennaInlineSummary summary={row.avicennaSummary} />
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-textSecondary">
                          Penilaian Ketepatan Waktu
                        </span>
                        <span className="font-bold text-amber-600">
                          {row.punctuality.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1">
                        <AccuracyStars
                          value={Math.round(row.punctuality / 20)}
                          disabled
                        />
                      </div>
                      <div className="mt-3">
                        <ScoreBar
                          value={row.punctuality}
                          tone="bg-amber-500"
                        />
                      </div>
                      <div className="mt-2 text-[11px] text-textSecondary">
                        {row.punctualityCompleted}/
                        {row.punctualityTotal} occurrence tepat waktu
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
                      <div className="mt-2 flex items-center gap-1">
                        <AccuracyStars
                          value={Math.round(row.accuracy / 20)}
                          disabled
                        />
                      </div>
                      <div className="mt-3">
                        <ScoreBar value={row.accuracy} tone="bg-emerald-500" />
                      </div>
                      <div className="mt-2 text-[11px] text-textSecondary">
                        Rata-rata rating seluruh board selesai
                      </div>
                    </div>
                    <div className="rounded-2xl border border-purple-500/20 bg-purple-500/[0.04] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-textSecondary">
                          Kedisiplinan Avicenna Way
                        </span>
                        <span className="font-bold text-purple-600">
                          {row.avicennaDiscipline.toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-1">
                        <AccuracyStars
                          value={Math.round(row.avicennaDiscipline / 20)}
                          disabled
                        />
                      </div>
                      <div className="mt-3">
                        <ScoreBar
                          value={row.avicennaDiscipline}
                          tone="bg-purple-500"
                        />
                      </div>
                      <div className="mt-2 text-[11px] text-textSecondary">
                        Kedisiplinan log Avicenna Way
                      </div>
                    </div>
                  </div>
                  <label className="block rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
                    <span className="text-xs font-semibold text-textSecondary">
                      Deskripsi Catatan Penilaian
                    </span>
                    <textarea
                      value={row.note || ""}
                      onChange={(event) =>
                        onUpdateNote(row.id, event.target.value)
                      }
                      readOnly={!canEdit}
                      disabled={!canEdit}
                      rows={3}
                      placeholder={
                        canEdit
                          ? "Tulis catatan penilaian untuk pegawai ini..."
                          : "Hanya admin yang dapat menulis catatan penilaian"
                      }
                      className="mt-2 w-full resize-y rounded-xl border border-borderBase bg-bgPrimary px-3 py-2 text-sm text-textPrimary outline-none transition focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-75"
                    />
                  </label>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
