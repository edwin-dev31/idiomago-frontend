import React, { Suspense, lazy, useState, useEffect, useRef } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SESSION_EXPIRED_EVENT } from "@/lib/axios";

const Login = lazy(() => import("./pages/OAuth/LoginPage"));
const Register = lazy(() => import("./pages/OAuth/RegisterPage"));
const OAuthSuccess = lazy(() => import("@/pages/OAuth/OAuthSuccess"));
const EmailVerification = lazy(() => import("@/pages/OAuth/EmailVerification"));
const Home = lazy(() => import("./pages/Home"));
const HomePage = lazy(() => import("@/pages/HomePage/HomePage"));
const LearnHubPage = lazy(() => import("@/pages/learn/LearnHubPage"));
const InterviewPrepPage = lazy(() => import("@/pages/interview/InterviewPrepPage"));
const RoleplayPage = lazy(() => import("@/pages/roleplay/RoleplayPage"));
const TranslatorPage = lazy(() => import("@/pages/translator/TranslatorPage"));
const VaultPage = lazy(() => import("@/pages/vault/VaultPage"));
const PracticePage = lazy(() => import("@/pages/practice/PracticePage"));
const ProgressPage = lazy(() => import("@/pages/progress/ProgressPage"));
const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const FavoritePage = lazy(() => import("@/pages/favorite/FavoritePage"));
const FilterPage = lazy(() => import("@/pages/filters/FilterPage"));
const SavePage = lazy(() => import("@/pages/save/SavePage"));
const SearchPage = lazy(() => import("@/pages/seachWord/SearchPage"));
const MyWordsPage = lazy(() => import("@/pages/myWord/MyWordPage"));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <p className="text-sm font-medium text-[var(--neo-ink-muted)] animate-pulse">Loading...</p>
  </div>
);

const ROOT_PATHS = new Set(["/", "/home", "/login"]);

const App: React.FC = () => {
  const [, setToken] = useState<string | null>(localStorage.getItem("token"));
  const navigate = useNavigate();
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);

  useEffect(() => {
    pathnameRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const handleStorage = () => {
      setToken(localStorage.getItem("token"));
    };
    const handleSessionExpired = () => {
      setToken(null);
      if (pathnameRef.current !== "/login") {
        navigate("/login", { replace: true });
      }
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, [navigate]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const appUrlListener = CapacitorApp.addListener("appUrlOpen", ({ url }) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === "idiomago:" && parsed.host === "oauth2-success") {
          Browser.close().catch(() => {});
          const oauthToken = parsed.searchParams.get("token");
          const oauthUserId = parsed.searchParams.get("userId");

          if (oauthToken && oauthUserId) {
            localStorage.setItem("token", oauthToken);
            localStorage.setItem("userId", oauthUserId);
            setToken(oauthToken);
            toast.success("Login with OAuth successful!");
            navigate("/home", { replace: true });
          } else {
            toast.error("No token received from OAuth");
            navigate("/login", { replace: true });
          }
        }
      } catch (err) {
        console.error("Failed to handle deep link:", err);
      }
    });

    const backButtonListener = CapacitorApp.addListener("backButton", ({ canGoBack }) => {
      if (ROOT_PATHS.has(pathnameRef.current)) {
        CapacitorApp.minimizeApp().catch(() => {
          CapacitorApp.exitApp();
        });
        return;
      }

      if (canGoBack) {
        navigate(-1);
      } else {
        navigate("/home", { replace: true });
      }
    });

    return () => {
      appUrlListener.then((handle) => handle.remove());
      backButtonListener.then((handle) => handle.remove());
    };
  }, [navigate]);

  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/oauth2-success" element={<OAuthSuccess />} />
          <Route path="/email-verification" element={<EmailVerification />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          >
            <Route index element={<HomePage />} />
            <Route path="home" element={<HomePage />} />
            <Route path="learn" element={<LearnHubPage />} />
            <Route path="interview" element={<InterviewPrepPage />} />
            <Route path="roleplay" element={<RoleplayPage />} />
            <Route path="translate" element={<TranslatorPage />} />
            <Route path="vault" element={<VaultPage />} />
            <Route path="practice" element={<PracticePage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="save" element={<SavePage />} />
            <Route path="filter" element={<FilterPage />} />
            <Route path="favorites" element={<FavoritePage />} />
            <Route path="myWords" element={<MyWordsPage />} />
          </Route>
        </Routes>
      </Suspense>

      <Toaster position="top-right" />
    </ThemeProvider>
  );
};

export default App;
