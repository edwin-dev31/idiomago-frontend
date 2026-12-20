import React from "react";
import { Link } from "react-router-dom";
import { Book, Search, PenSquare } from "lucide-react";

const FilterAndSearchHeader: React.FC = () => {
  const filters = [
    { label: "By Language", icon: Book, path: "/filter?type=language" },
    { label: "By Categories", icon: Search, path: "/filter?type=category" },
    { label: "By Example", icon: PenSquare, path: "/filter?type=example" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2.5 mb-5">
      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] mr-1">
        Filter:
      </span>
      {filters.map((item) => (
        <Link
          to={item.path}
          key={item.label}
          className="neo-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium"
        >
          <item.icon className="w-3.5 h-3.5 text-[var(--neo-accent)]" />
          <span>{item.label}</span>
        </Link>
      ))}
    </div>
  );
};

export default FilterAndSearchHeader;
