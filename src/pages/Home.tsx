import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "@/components/layout/Sidebar";
import { Toaster } from "@/components/ui/toaster";
import Login from "@/pages/OAuth/LoginPage";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { useUserInfo } from "@/lib/hooks/Users/useUserInfo";

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = React.useState(() => {
    return !!localStorage.getItem("token");
  });
  const { user: userInfo } = useUserInfo();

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

  return (
    <div className="min-h-screen h-screen flex flex-col md:flex-row neo-surface transition-colors duration-300">
      <aside className="hidden md:flex md:fixed md:w-72 md:h-screen md:p-4">
        <Sidebar onLogout={handleLogout} userInfo={userInfo} />
      </aside>

      <div className="md:hidden px-4 pt-3 pb-1">
        <header className="neo-raised-sm sticky top-3 z-20 flex h-14 items-center justify-between rounded-2xl px-4">
          <div className="flex items-center gap-2">
            <img src="/idiomago-white.svg" alt="IdiomaGo" className="h-8 dark:hidden" />
            <img src="/idiomago-dark.svg" alt="IdiomaGo" className="h-8 hidden dark:block" />
          </div>
          <MobileMenu onLogout={handleLogout} userInfo={userInfo} />
        </header>
      </div>

      <main className="flex-1 md:ml-72 p-4 md:p-6 overflow-y-auto scrollbar-hide">
        <Outlet />
      </main>
      <Toaster />
    </div>
  );
};

export default Home;
