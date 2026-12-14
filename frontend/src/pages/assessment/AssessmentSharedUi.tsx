import { Component, type ErrorInfo, type ReactNode, useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import {
  type AssessmentInlineAvicennaSummary,
  type WigBreakdown,
} from "./assessmentTypes";

export function AccuracyStars({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} dari 5 bintang`}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const star = index + 1;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled || !onChange}
            onClick={() => onChange?.(star)}
            className={
              onChange ? "rounded p-0.5 transition hover:bg-amber-500/10" : "p-0.5"
            }
            aria-label={`Beri ${star} bintang`}
          >
            <Star
              size={15}
              className={star <= value ? "text-amber-500" : "text-slate-300"}
              fill={star <= value ? "currentColor" : "none"}
            />
          </button>
        );
      })}
    </span>
  );
}

export function WigBreakdownList({ items }: { items: WigBreakdown[] }) {
  const [isOpen, setIsOpen] = useState(true);
  const [openWigs, setOpenWigs] = useState<Set<string>>(new Set());

  if (items.length === 0) return null;

  return (
    <div
      className="mt-3 space-y-2 border-t border-slate-400/20 pt-3"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-left text-[10px] font-semibold uppercase tracking-wide text-textSecondary transition hover:bg-slate-500/10"
        aria-expanded={isOpen}
      >
        <span>Detail WIG</span>
        <ChevronDown
          size={14}
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen &&
        items.map((item) => {
          const isWigOpen = openWigs.has(item.id);
          return (
            <div key={item.id}>
              <button
                type="button"
                onClick={() =>
                  setOpenWigs((current) => {
                    const next = new Set(current);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }
                className="flex w-full items-center justify-between gap-3 text-left text-[11px] text-textSecondary"
                aria-expanded={isWigOpen}
              >
                <span className="min-w-0 truncate" title={item.name}>
                  {item.name}
                </span>
                <span className="flex shrink-0 items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
                  {item.progress.toFixed(1)}%{" "}
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${isWigOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>
              <div className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-slate-400 transition-all dark:bg-slate-500"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
              {isWigOpen && item.boards.length > 0 && (
                <div className="ml-3 mt-2 space-y-2 border-l border-slate-300/70 pl-3 dark:border-slate-600/70">
                  {item.boards.map((board) => (
                    <div key={board.id}>
                      <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-textSecondary">
                        <span className="min-w-0 truncate" title={board.name}>
                          {board.name}
                        </span>
                        <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">
                          {board.progress.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                        <div
                          className="h-full rounded-full bg-slate-400/80 transition-all dark:bg-slate-500/80"
                          style={{ width: `${board.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}

export function StatPill({
  icon,
  label,
  value,
  tone,
}: {
  icon?: ReactNode;
  label: string;
  value: number | string;
  tone: string;
}) {
  return (
    <div className={`rounded-2xl border px-3 py-2.5 ${tone}`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold opacity-80">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold text-textPrimary">{value}</div>
    </div>
  );
}

export function AvicennaInlineSummary({
  summary,
}: {
  summary?: AssessmentInlineAvicennaSummary | null;
}) {
  if (!summary || summary.byCategory.length === 0) return null;

  return (
    <div className="rounded-2xl border border-purple-500/20 bg-purple-500/[0.04] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="font-semibold text-textSecondary">
          Penilaian Avicenna Way
        </span>
        <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
          {summary.totalLogs} log · {summary.totalFavorites} favorit
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {summary.byCategory.map((item) => (
          <div
            key={item.category}
            className="rounded-xl border border-borderBase bg-bgSecondary px-3 py-2 text-center"
          >
            <div className="text-[11px] font-semibold text-textSecondary">
              {item.category}
            </div>
            <div className="mt-1 text-sm font-bold text-textPrimary">
              {item.entries} log
            </div>
            <div className="text-[11px] text-purple-500">
              {item.favoritePoints} favorit
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-4 text-xs font-semibold text-textSecondary">
        <span>
          Total log aktivitas: <b className="text-textPrimary">{summary.totalLogs}</b>
        </span>
        <span>
          Total favorit: <b className="text-purple-500">{summary.totalFavorites}</b>
        </span>
      </div>
    </div>
  );
}

export function ScoreBar({
  value,
  tone = "bg-indigo-500",
}: {
  value: number;
  tone?: string;
}) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-borderBase/70">
      <div
        className={`h-full rounded-full transition-all ${tone}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export class ReportPreviewErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Gagal merender preview raport", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white p-6 text-red-600">
          <div>
            <h2 className="text-lg font-bold">Preview raport gagal dimuat</h2>
            <p className="mt-2 text-sm">{this.state.error.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
