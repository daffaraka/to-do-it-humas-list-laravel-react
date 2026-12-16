import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { clsx } from "clsx";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  impactNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Reusable confirmation modal rendered via portal to replace browser-native confirm dialogs.
 */
export function ConfirmDialog({
  isOpen,
  title,
  description,
  impactNote,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  variant = "danger",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen || typeof document === "undefined") return null;

  const isDanger = variant === "danger";

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-xl border border-black/[0.08] bg-bgPrimary shadow-2xl animate-in fade-in zoom-in-95 duration-150 dark:border-white/[0.1]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] px-4 py-3.5 dark:border-white/[0.08] sm:px-5 sm:py-4">
          <div className="flex items-center gap-3">
            <div
              className={clsx(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                isDanger
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
              )}
            >
              <AlertTriangle size={18} />
            </div>
            <h3 id="confirm-dialog-title" className="text-base font-bold text-textPrimary">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            aria-label="Tutup dialog konfirmasi"
            className="rounded-md p-1.5 text-textSecondary transition-colors hover:bg-black/[0.06] hover:text-textPrimary disabled:opacity-50 dark:hover:bg-white/[0.08]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3 px-4 py-4 sm:px-5">
          <p className="text-sm leading-relaxed text-textSecondary">{description}</p>
          {impactNote && (
            <div
              className={clsx(
                "rounded-lg border px-3 py-2.5 text-xs leading-relaxed",
                isDanger
                  ? "border-red-500/20 bg-red-500/5 text-red-700 dark:text-red-300"
                  : "border-amber-500/20 bg-amber-500/5 text-amber-700 dark:text-amber-300",
              )}
            >
              {impactNote}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-black/[0.06] bg-black/[0.015] px-4 py-3 dark:border-white/[0.08] dark:bg-white/[0.015] sm:flex-row sm:justify-end sm:gap-2.5 sm:px-5 sm:py-3.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-textSecondary transition-all hover:bg-gray-50 hover:text-textPrimary disabled:opacity-50 dark:border-borderBase dark:bg-bgSecondary dark:hover:bg-white/[0.05] sm:w-auto"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={clsx(
              "flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto",
              isDanger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-indigo-600 hover:bg-indigo-700",
            )}
          >
            {isLoading && (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            <span>{isLoading ? "Memproses..." : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
