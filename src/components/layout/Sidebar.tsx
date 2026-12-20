import React from "react";
import {
  Home,
  LayoutDashboard,
  Brain,
  DiamondPlus,
  BookText,
  Filter,
  Bookmark,
  LogOut,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useLocation, useNavigate } from "react-router-dom";
import ThemeToggle from "@/components/layout/ThemeToggle";
import UserUpdateTrigger from "./UserUpdateTrigger";
import { User } from "@/types";

interface SidebarProps {
  onLogout: () => void;
  userInfo: User | null;
}

const Sidebar: React.FC<SidebarProps> = ({ onLogout, userInfo }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isLoggedIn = !!userInfo;

  const menuItems = [
    { id: "home", label: "Home", icon: Home, path: "/home" },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { id: "search", label: "Search word", icon: Brain, path: "/search" },
    { id: "save", label: "Save word", icon: DiamondPlus, path: "/save" },
    { id: "myWords", label: "My words", icon: BookText, path: "/myWords" },
    { id: "filter", label: "Filter", icon: Filter, path: "/filter" },
    { id: "favorites", label: "Favorites", icon: Bookmark, path: "/favorites" },
  ];

  return (
    <div className="neo-raised w-full h-full rounded-3xl p-5 flex flex-col justify-between transition-colors duration-300">
      <div className="flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-center py-2 mb-6">
          <img src="/idiomago-white.svg" alt="IdiomaGo" className="w-24 dark:hidden" />
          <img src="/idiomago-dark.svg" alt="IdiomaGo" className="w-24 hidden dark:block" />
        </div>

        <nav className="flex-1 space-y-2.5 overflow-y-auto scrollbar-hide px-1 py-1">
          {menuItems.map(({ id, label, icon: Icon, path }) => {
            const isActive =
              location.pathname === path ||
              (path === "/home" && location.pathname === "/");
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                    : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:shadow-[4px_4px_10px_var(--neo-shadow-dark),-4px_-4px_10px_var(--neo-shadow-light)]"
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? "text-[var(--neo-accent)]" : ""
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 space-y-2.5">
        <Separator className="my-2 opacity-40" />
        <ThemeToggle isLoggedIn={isLoggedIn} />
        <UserUpdateTrigger userInfo={userInfo} />
        <button
          type="button"
          onClick={onLogout}
          className="neo-btn w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium text-rose-600 dark:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
