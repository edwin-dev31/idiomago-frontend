import React from "react";
import { Link } from "react-router-dom";
import { Bot, BookMarked, Book, Search, PenSquare } from "lucide-react";

const FilterAndSearchHeader: React.FC = () => {
  const actions = [
    { label: "Search with AI", icon: Bot, path: "/search" },
    { label: "Save Personal Word", icon: BookMarked, path: "/save" },
    { label: "By Language", icon: Book, path: "/filter?type=language" },
    { label: "By Categories", icon: Search, path: "/filter?type=category" },
    { label: "By Example", icon: PenSquare, path: "/filter?type=example" },
  ];

  return (
    <div className="mb-7">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
        {actions.map((item) => (
          <Link to={item.path} key={item.label} className="block">
            <div className="neo-btn h-20 w-full flex flex-col items-center justify-center gap-1.5 rounded-2xl px-3">
              <item.icon className="w-5 h-5 text-[var(--neo-accent)]" />
              <span className="text-[var(--neo-ink)] text-center text-xs sm:text-sm font-medium leading-tight">
                {item.label}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default FilterAndSearchHeader;
