import { useEffect, useRef, useState, type ReactNode } from "react";
import { Info, X } from "lucide-react";
import { clsx } from "clsx";

interface InfoPopoverProps {
  triggerLabel: string;
  children: ReactNode;
  triggerClassName?: string;
  align?: "left" | "right";
  showIcon?: boolean;
}

/**
 * Tap-friendly popover that toggles on click and closes on outside tap or Escape key.
 */
export function InfoPopover({
  triggerLabel,
  children,
  triggerClassName,
  align = "left",
  showIcon = true,
}: InfoPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={clsx(
          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40",
          triggerClassName ??
            "bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200",
        )}
      >
        {showIcon && <Info size={13} className="shrink-0" />}
        <span>{triggerLabel}</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          onClick={(e) => e.stopPropagation()}
          className={clsx(
            "absolute top-full z-[65] mt-2 w-[min(19rem,calc(100vw-2.5rem))] rounded-xl border border-gray-700/60 bg-gray-900 p-3 text-xs text-white shadow-xl dark:border-gray-300 dark:bg-gray-100 dark:text-gray-900",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 leading-relaxed">{children}</div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup info"
              className="shrink-0 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
