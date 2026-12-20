import React, { useState } from "react";
import { Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import { Menu, PanelLeftClose, Languages, GraduationCap, BookMarked } from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import { Toaster } from "@/components/ui/toaster";
import Login from "@/pages/OAuth/LoginPage";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { useUserInfo } from "@/lib/hooks/Users/useUserInfo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Home",
  "/home": "Home",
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
    const handleStorage = () => {
      setIsAuthenticated(!!localStorage.getItem("token"));
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  if (!isAuthenticated) return <Login />;

  const pageTitle = ROUTE_TITLES[location.pathname] || "IdiomaGo";

  return (
    <div className="min-h-screen h-screen flex flex-col md:flex-row neo-surface transition-colors duration-300">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden md:flex md:fixed md:h-screen md:p-4 transition-all duration-300 ${
          sidebarCollapsed ? "md:w-[5.75rem]" : "md:w-64"
        }`}
      >
        <Sidebar
          onLogout={handleLogout}
          userInfo={userInfo}
          collapsed={sidebarCollapsed}
        />
      </aside>

      {/* Main area */}
      <div
        className={`flex-1 flex flex-col min-w-0 h-screen transition-all duration-300 ${
          sidebarCollapsed ? "md:ml-[5.75rem]" : "md:ml-64"
        }`}
      >
        {/* Top Navigation Bar */}
        <div className="px-4 md:px-6 pt-3 md:pt-4 pb-2 shrink-0">
          <header className="neo-raised-sm h-14 rounded-2xl px-3 md:px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile hamburger */}
              <div className="md:hidden">
                <MobileMenu onLogout={handleLogout} userInfo={userInfo} />
              </div>

              {/* Desktop collapse/expand toggle */}
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
                title={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
                className="hidden md:flex neo-icon-btn h-9 w-9 rounded-xl items-center justify-center shrink-0"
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

            {/* Quick actions + profile */}
            <div className="flex items-center gap-2">
              <Link
                to="/translate"
                className="neo-btn hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium"
                title="Translator"
              >
                <Languages className="h-4 w-4 text-[var(--neo-accent)]" />
                <span className="hidden lg:inline">Translate</span>
              </Link>

              <Link
                to="/practice"
                className="neo-btn hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium"
                title="Practice (SRS)"
              >
                <GraduationCap className="h-4 w-4 text-[var(--neo-accent)]" />
                <span className="hidden lg:inline">Practice</span>
              </Link>

              <Link
                to="/save"
                className="neo-btn hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium"
                title="Save Personal Word"
              >
                <BookMarked className="h-4 w-4 text-[var(--neo-accent)]" />
                <span className="hidden lg:inline">Save Word</span>
              </Link>

              <Link
                to="/home"
                className="neo-raised-sm rounded-full p-0.5 ml-1"
                title={userInfo?.username || "Profile"}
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
              </Link>
            </div>
          </header>
        </div>

        <main className="flex-1 px-4 md:px-6 pb-6 pt-2 overflow-y-auto scrollbar-hide">
          <Outlet />
        </main>
      </div>

      <Toaster />
    </div>
  );
};

export default Home;
