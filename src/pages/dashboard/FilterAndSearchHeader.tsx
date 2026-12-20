import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Bot, BookMarked, Book, Search, PenSquare } from "lucide-react";

const FilterAndSearchHeader: React.FC = () => {
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-bold text-[var(--neo-ink)] mb-5 tracking-tight">
        Featured Languages
      </h1>

      <div className="flex flex-wrap gap-3.5 mb-8">
        {["Spanish", "English", "German"].map((lang) => (
          <motion.div
            key={lang}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className="neo-raised-sm rounded-2xl px-6 py-3 cursor-default"
          >
            <span className="text-[var(--neo-ink)] font-semibold text-sm tracking-wide">
              {lang}
            </span>
          </motion.div>
        ))}
      </div>

      <h2 className="text-xl font-semibold text-[var(--neo-ink)] mb-4 tracking-tight">
        Search &amp; Filter
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {[
          { label: "Search with AI", icon: Bot, path: "/search" },
          { label: "Save Personal Word", icon: BookMarked, path: "/save" },
          { label: "By Language", icon: Book, path: "/filter?type=language" },
          { label: "By Categories", icon: Search, path: "/filter?type=category" },
          { label: "By Example", icon: PenSquare, path: "/filter?type=example" },
        ].map((item) => (
          <Link to={item.path} key={item.label} className="block">
            <div className="neo-btn h-24 w-full flex flex-col items-center justify-center gap-2 rounded-2xl px-3">
              <item.icon className="w-7 h-7 text-[var(--neo-accent)]" />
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
