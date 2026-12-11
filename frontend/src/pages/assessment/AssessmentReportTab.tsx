import { Eye, Info, Loader2, Star } from "lucide-react";
import { AccuracyStars, ScoreBar } from "./AssessmentSharedUi";
import {
  formatMonthLabel,
  type AssessmentReportRow,
  type AssessmentWeights,
} from "./assessmentTypes";

export function AssessmentReportTab({
  rows,
  isLoading,
  error,
  searchQuery,
  avicennaCategories,
  avicennaMonth,
  availableAvicennaMonths,
  onAvicennaMonthChange,
  weights,
  canEdit,
  onWeightsChange,
  onPreview,
}: {
  rows: AssessmentReportRow[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  avicennaCategories: string[];
  avicennaMonth: string;
  availableAvicennaMonths: string[];
  onAvicennaMonthChange: (month: string) => void;
  weights: AssessmentWeights;
  canEdit: boolean;
  onWeightsChange: (key: keyof AssessmentWeights, value: number) => void;
  onPreview: (row: AssessmentReportRow) => void;
}) {
  const filteredRows = rows.filter((row) =>
    row.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const weightTotal = Object.values(weights).reduce(
    (sum, value) => sum + value,
    0,
  );
  const validWeights = weightTotal === 100;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl shadow-indigo-900/10">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-100">
              Performance Center
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Rapor Penilaian Individu
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-indigo-100">
              Ringkasan KPI, ketepatan waktu penyelesaian pekerjaan, dan budaya
              Avicenna Way untuk setiap pegawai.
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-indigo-100 backdrop-blur-sm">
            Periode penilaian aktif
            <br />
            <span className="font-semibold text-white">
              Data berjalan dari sistem
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-borderBase bg-bgSecondary p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold text-textPrimary">
              Master Bobot Komponen
            </h3>
            <p className="mt-1 text-xs text-textSecondary">
              {canEdit
                ? "Atur persentase komponen yang digunakan untuk menghitung Nilai Akhir."
                : "Persentase komponen penilaian (hanya Admin yang dapat mengubah bobot)."}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${validWeights ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600"}`}
          >
            Total {weightTotal}% {validWeights ? "· Valid" : "· Harus 100%"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([
            ["kpi", "KPI", "indigo"],
            ["punctuality", "Ketepatan Waktu", "amber"],
            ["accuracy", "Ketelitian", "emerald"],
            ["avicenna", "Avicenna Way", "purple"],
          ] as const).map(([key, label, color]) => (
            <label key={key} className="rounded-xl border border-borderBase p-3">
              <span className="text-xs font-semibold text-textSecondary">
                {label}
              </span>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={weights[key]}
                  disabled={!canEdit}
                  onChange={(event) =>
                    onWeightsChange(key, Number(event.target.value))
                  }
                  className={`w-full rounded-lg border border-${color}-500/30 bg-bgPrimary px-3 py-2 text-sm font-bold text-textPrimary outline-none focus:ring-2 focus:ring-${color}-500/30 disabled:cursor-not-allowed disabled:opacity-75`}
                />
                <span className="text-sm text-textSecondary">%</span>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4 text-sm text-textSecondary">
        <div className="flex items-start gap-3">
          <Info size={18} className="mt-0.5 shrink-0 text-indigo-500" />
          <p className="leading-6">
            <span className="font-semibold text-textPrimary">
              Komposisi nilai akhir:
            </span>{" "}
            KPI (WIG 70% + Program Kerja 30%) {weights.kpi}% · Ketepatan Waktu{" "}
            {weights.punctuality}% · Ketelitian {weights.accuracy}% · Avicenna
            Way {weights.avicenna}%. Pekerjaan yang belum selesai tidak menambah
            nilai ketepatan waktu.
          </p>
        </div>
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-textSecondary">
          <Loader2 size={20} className="mr-2 animate-spin" /> Memuat rapor
          penilaian...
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
        <section className="overflow-hidden rounded-2xl border border-borderBase bg-bgSecondary shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-borderBase p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-textPrimary">
                Ringkasan Nilai
              </h3>
              <p className="mt-1 text-xs text-textSecondary">
                KPI mencakup capaian WIG dan Program Kerja.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-textSecondary">
              <span>Bulan Avicenna Way:</span>
              <select
                value={avicennaMonth}
                onChange={(event) => onAvicennaMonthChange(event.target.value)}
                className="rounded-lg border border-borderBase bg-bgPrimary px-3 py-1.5 text-xs font-semibold text-textPrimary outline-none focus:border-indigo-500"
              >
                {availableAvicennaMonths.map((month) => (
                  <option key={month} value={month}>
                    {formatMonthLabel(month)}
                  </option>
                ))}
                <option value="all">Semua Bulan</option>
              </select>
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-[1120px] w-full text-left text-sm">
              <thead className="border-b border-borderBase bg-bgGlass text-xs text-textSecondary">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-4 py-3 font-semibold">Jumlah Pekerjaan</th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      KPI (WIG + Program Kerja)
                      <span className="font-normal text-indigo-500">
                        {weights.kpi}%
                      </span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Ketepatan Waktu
                      <span className="font-normal text-amber-500">
                        {weights.punctuality}%
                      </span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Ketelitian
                      <span className="font-normal text-emerald-500">
                        {weights.accuracy}%
                      </span>
                    </span>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="inline-flex items-center gap-2">
                      Avicenna Way
                      <span className="font-normal text-purple-500">
                        {weights.avicenna}%
                      </span>
                    </span>
                  </th>
                  <th className="px-5 py-3 text-right font-semibold">
                    Nilai Akhir
                  </th>
                  <th className="report-no-print px-4 py-3 text-center font-semibold">
                    Raport
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderBase">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-bgGlass/40">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-textPrimary">
                        {row.name}
                      </div>
                      <div className="mt-1 text-xs text-textSecondary">
                        {row.role?.name || "Pegawai"} ·{" "}
                        {row.department?.name || "Tanpa departemen"}
                      </div>
                    </td>
                    <td className="w-[170px] px-4 py-4">
                      <div className="text-xl font-bold text-textPrimary">
                        {row.wigJobs + row.programJobs}
                      </div>
                      <div className="mt-1 space-y-0.5 text-[11px] text-textSecondary">
                        <div>
                          Task WIG:{" "}
                          <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                            {row.wigJobs}
                          </span>
                        </div>
                        <div>
                          Task Program Kerja:{" "}
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {row.programJobs}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="w-[250px] px-4 py-4">
                      <div className="text-xs text-textSecondary">
                        {row.combinedAchievement.toFixed(1)}%
                      </div>
                      <ScoreBar value={row.combinedAchievement} />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        WIG {row.wigAchievement.toFixed(1)}% · Program Kerja{" "}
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
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="text-xs text-textSecondary">
                        {row.punctuality.toFixed(1)}%
                      </div>
                      <ScoreBar value={row.punctuality} tone="bg-amber-500" />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        {row.punctualityCompleted}/{row.punctualityTotal}{" "}
                        occurrence tepat waktu
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="inline-flex items-center gap-1 text-amber-500">
                        <AccuracyStars
                          value={Math.round(row.accuracy / 20)}
                          disabled
                        />
                      </div>
                      <ScoreBar value={row.accuracy} tone="bg-emerald-500" />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        {row.accuracy.toFixed(1)} poin rata-rata board selesai
                      </div>
                    </td>
                    <td className="w-[220px] px-4 py-4">
                      <div className="inline-flex items-center gap-1 text-amber-500">
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star
                            key={index}
                            size={13}
                            fill={
                              index < Math.round(row.avicennaScore / 20)
                                ? "currentColor"
                                : "none"
                            }
                          />
                        ))}
                      </div>
                      <ScoreBar
                        value={row.avicennaScore}
                        tone="bg-purple-500"
                      />
                      <div className="mt-2 text-[11px] text-textSecondary">
                        Disiplin {row.avicennaDiscipline.toFixed(1)}% · Favorit{" "}
                        {row.avicennaFavoriteScore.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-textSecondary">
                        {row.avicennaFavorites} favorit · skor akhir{" "}
                        {row.avicennaScore.toFixed(1)}%
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                        {row.finalScore.toFixed(1)}
                      </span>
                      <span className="ml-1 text-xs text-textSecondary">
                        /100
                      </span>
                    </td>
                    <td className="report-no-print px-4 py-4 text-center">
                      <button
                        onClick={() => onPreview(row)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10"
                      >
                        <Eye size={14} /> Preview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {avicennaCategories.length > 0 && (
        <div className="text-xs text-textSecondary">
          Nilai Avicenna Way dihitung dari total favorit pada kategori yang
          tersedia ({avicennaCategories.length} kategori).
        </div>
      )}
    </div>
  );
}
