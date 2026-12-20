import React from "react";
import { BookOpen, Search, Book, PenSquare } from "lucide-react";

type FilterType = "language" | "category" | "description" | "example";

interface Props {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

const options: { label: string; icon: typeof BookOpen; type: FilterType }[] = [
  { label: "Language", icon: BookOpen, type: "language" },
  { label: "Categories", icon: Search, type: "category" },
  { label: "Description", icon: Book, type: "description" },
  { label: "Example", icon: PenSquare, type: "example" },
];

const FilterButtonOptions: React.FC<Props> = ({ activeFilter, onFilterChange }) => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6">
      {options.map((item) => {
        const isActive = activeFilter === item.type;
        return (
          <button
            key={item.type}
            type="button"
            onClick={() => onFilterChange(item.type)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-150 ${
              isActive
                ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5"
            }`}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default FilterButtonOptions;
