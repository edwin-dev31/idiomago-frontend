import React from "react";
import {
  Home,
  Languages,
  Library,
  GraduationCap,
  TrendingUp,
  LayoutDashboard,
  Brain,
  DiamondPlus,
  BookText,
  Filter,
  Bookmark,
  LogOut,
  LucideIcon,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useLocation, useNavigate } from "react-router-dom";
import ThemeToggle from "@/components/layout/ThemeToggle";
import UserUpdateTrigger from "./UserUpdateTrigger";
import { User } from "@/types";

interface SidebarProps {
  onLogout: () => void;
  userInfo: User | null;
  collapsed?: boolean;
}

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  path: string;
  badge?: string;
}

const Sidebar: React.FC<SidebarProps> = ({
  onLogout,
  userInfo,
  collapsed = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isLoggedIn = !!userInfo;

  const learningItems: MenuItem[] = [
    { id: "home", label: "Home", icon: Home, path: "/home" },
    { id: "translate", label: "Translator", icon: Languages, path: "/translate", badge: "Soon" },
    { id: "vault", label: "My Vault", icon: Library, path: "/vault", badge: "Soon" },
    { id: "practice", label: "Practice", icon: GraduationCap, path: "/practice", badge: "Soon" },
    { id: "progress", label: "Progress", icon: TrendingUp, path: "/progress", badge: "Soon" },
  ];

  const exploreItems: MenuItem[] = [
    { id: "dashboard", label: "Explore", icon: LayoutDashboard, path: "/dashboard" },
    { id: "search", label: "AI Search", icon: Brain, path: "/search" },
    { id: "save", label: "Save word", icon: DiamondPlus, path: "/save" },
    { id: "myWords", label: "My words", icon: BookText, path: "/myWords" },
    { id: "filter", label: "Filter", icon: Filter, path: "/filter" },
    { id: "favorites", label: "Favorites", icon: Bookmark, path: "/favorites" },
  ];

  const renderItem = ({ id, label, icon: Icon, path, badge }: MenuItem) => {
    const isActive =
      location.pathname === path ||
      (path === "/home" && location.pathname === "/");
    return (
      <button
        key={id}
        type="button"
        title={label}
        aria-label={label}
        onClick={() => navigate(path)}
        className={`w-full flex items-center rounded-xl text-sm font-medium transition-all duration-150 ${
          collapsed ? "justify-center h-10 px-0" : "justify-between px-3 py-2"
        } ${
          isActive
            ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
            : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5"
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`h-[18px] w-[18px] shrink-0 ${
              isActive ? "text-[var(--neo-accent)]" : ""
            }`}
          />
          {!collapsed && <span className="truncate">{label}</span>}
        </span>

        {!collapsed && badge && (
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--neo-accent)]/10 text-[var(--neo-accent)]">
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className={`w-full h-full flex flex-col justify-between transition-all duration-300 ${
        collapsed ? "px-2.5 py-4" : "px-3.5 py-4"
      }`}
    >
      <div className="flex flex-col flex-1 min-h-0">
        <div
          className={`flex items-center justify-center py-1 ${
            collapsed ? "mb-4" : "mb-5"
          }`}
        >
          {collapsed ? (
            <>
              <img
                src="/idiomago-white.svg"
                alt="IdiomaGo"
                className="w-9 h-9 object-contain dark:hidden"
              />
              <img
                src="/idiomago-dark.svg"
                alt="IdiomaGo"
                className="w-9 h-9 object-contain hidden dark:block"
              />
            </>
          ) : (
            <>
              <img
                src="/idiomago-white.svg"
                alt="IdiomaGo"
                className="w-20 dark:hidden"
              />
              <img
                src="/idiomago-dark.svg"
                alt="IdiomaGo"
                className="w-20 hidden dark:block"
              />
            </>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-hide space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--neo-ink-muted)]/70">
              Learn
            </p>
          )}
          {learningItems.map(renderItem)}

          <div className="py-2">
            <Separator className="opacity-40" />
          </div>

          {!collapsed && (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--neo-ink-muted)]/70">
              Community
            </p>
          )}
          {exploreItems.map(renderItem)}
        </nav>
      </div>

      <div className="pt-3 space-y-1">
        <Separator className="mb-2 opacity-40" />
        <ThemeToggle isLoggedIn={isLoggedIn} compact={collapsed} />
        <UserUpdateTrigger userInfo={userInfo} collapsed={collapsed} />
        <button
          type="button"
          title="Logout"
          aria-label="Logout"
          onClick={onLogout}
          className={`w-full flex items-center rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors ${
            collapsed ? "justify-center h-9 px-0" : "gap-3 px-3 py-2"
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
