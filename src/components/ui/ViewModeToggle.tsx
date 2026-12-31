import React, { useEffect, useState } from "react";
import { LayoutGrid, List } from "lucide-react";

export type ViewMode = "grid" | "list";

export function useViewMode(storageKey: string, defaultMode: ViewMode = "grid") {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "grid" || saved === "list") return saved;
    } catch {
      // ignore storage errors
    }
    return defaultMode;
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [storageKey, viewMode]);

  return [viewMode, setViewMode] as const;
}

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  className?: string;
}

export const ViewModeToggle: React.FC<ViewModeToggleProps> = ({
  value,
  onChange,
  className = "",
}) => {
  return (
    <div
      role="group"
      aria-label="Modo de vista"
      className={`inline-flex items-center p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-border/60 shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange("list")}
        title="Vista en filas"
        aria-pressed={value === "list"}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          value === "list"
            ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
            : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
        }`}
      >
        <List className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Filas</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("grid")}
        title="Vista en cuadrícula"
        aria-pressed={value === "grid"}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          value === "grid"
            ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
            : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Cuadrícula</span>
      </button>
    </div>
  );
};
