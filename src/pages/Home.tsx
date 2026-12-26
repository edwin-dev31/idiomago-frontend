import React, { useState } from "react";
import { Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import {
  Menu,
  PanelLeftClose,
  Languages,
  GraduationCap,
  BookMarked,
  Home as HomeIcon,
  Compass,
  Library,
} from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import UserUpdateModal from "@/components/layout/UserUpdateModal";
import Login from "@/pages/OAuth/LoginPage";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { useUserInfo } from "@/lib/hooks/Users/useUserInfo";
import { preloadDefaultLanguagePacks } from "@/lib/nativeTranslator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Home",
  "/home": "Home",
  "/learn": "Situations & Idioms",
  "/interview": "Interview Prep",
  "/roleplay": "AI Roleplay",
  "/translate": "Translator",
  "/vault": "My Vault",
  "/practice": "Practice",
  "/progress": "Progress",
  "/dashboard": "Explore",
  "/search": "AI Search",
  "/save": "Save Word",
  "/myWords": "My Words",
  "/filter": "Filter",
  "/favorites": "Favorites",
};

const Home: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem("token");
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("sidebar-collapsed") === "true";
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const { user: userInfo } = useUserInfo();

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebar-collapsed", String(next));
      return next;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    navigate("/login");
  };

  React.useEffect(() => {
    preloadDefaultLanguagePacks();

    const handleStorage = () => {
      setIsAuthenticated(!!localStorage.getItem("token"));
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  if (!isAuthenticated) return <Login />;

  const pageTitle = ROUTE_TITLES[location.pathname] || "Idiomago";

  const mobileNavItems = [
    { to: "/home", label: "Home", icon: HomeIcon, match: ["/", "/home"] },
    { to: "/learn", label: "Learn", icon: Compass, match: ["/learn"] },
    { to: "/translate", label: "Translate", icon: Languages, match: ["/translate"] },
    { to: "/vault", label: "Vault", icon: Library, match: ["/vault"] },
    { to: "/practice", label: "Practice", icon: GraduationCap, match: ["/practice"] },
  ];

  return (
    <div className="min-h-[100dvh] h-[100dvh] flex flex-col md:flex-row neo-surface transition-colors duration-300">
      {/* Desktop collapsible sidebar (flat chrome, subtle hairline border) */}
      <aside
        className={`hidden md:flex md:fixed md:h-[100dvh] border-r border-border/50 transition-all duration-300 ${
          sidebarCollapsed ? "md:w-[4.75rem]" : "md:w-60"
        }`}
      >
        <Sidebar onLogout={handleLogout} userInfo={userInfo} collapsed={sidebarCollapsed} />
      </aside>

      {/* Main area */}
      <div
        className={`flex-1 flex flex-col min-w-0 h-[100dvh] transition-all duration-300 ${
          sidebarCollapsed ? "md:ml-[4.75rem]" : "md:ml-60"
        }`}
      >
        {/* Flat Top Navigation Bar */}
        <header className="h-14 shrink-0 border-b border-border/50 px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="md:hidden">
              <MobileMenu onLogout={handleLogout} userInfo={userInfo} />
            </div>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
              title={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
              className="hidden md:flex h-9 w-9 rounded-xl items-center justify-center text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <Menu className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <h1 className="text-base md:text-lg font-bold text-[var(--neo-ink)] tracking-tight truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to="/translate"
              className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              title="Translator"
            >
              <Languages className="h-4 w-4 text-[var(--neo-accent)]" />
              <span className="hidden lg:inline">Translate</span>
            </Link>

            <Link
              to="/practice"
              className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              title="Practice (SRS)"
            >
              <GraduationCap className="h-4 w-4 text-[var(--neo-accent)]" />
              <span className="hidden lg:inline">Practice</span>
            </Link>

            <Link
              to="/save"
              className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              title="Save Personal Word"
            >
              <BookMarked className="h-4 w-4 text-[var(--neo-accent)]" />
              <span className="hidden lg:inline">Save Word</span>
            </Link>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="ml-1 rounded-full ring-1 ring-border/70 hover:ring-[var(--neo-accent)] transition-all cursor-pointer"
              title={userInfo?.username ? `${userInfo.username} · Edit profile` : "Edit profile"}
              aria-label="Edit profile"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src={
                    userInfo?.imageUrl ||
                    `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${userInfo?.username}`
                  }
                  alt={userInfo?.username}
                />
                <AvatarFallback className="text-xs font-bold">
                  {userInfo?.username?.charAt(0)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-6 py-5 overflow-y-auto scrollbar-hide">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 border-t border-border/60 neo-surface px-2 py-1.5 flex items-center justify-around"
        >
          {mobileNavItems.map(({ to, label, icon: Icon, match }) => {
            const active = match.includes(location.pathname);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] py-1.5 px-2 rounded-xl text-[11px] font-medium transition-colors ${
                  active
                    ? "text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 font-semibold"
                    : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <UserUpdateModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        userInfo={userInfo}
      />
    </div>
  );
};

export default Home;
