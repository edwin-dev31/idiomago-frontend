import React, { Suspense, lazy, useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ThemeProvider } from "@/components/ThemeProvider";

const Login = lazy(() => import("./pages/OAuth/LoginPage"));
const Register = lazy(() => import("./pages/OAuth/RegisterPage"));
const OAuthSuccess = lazy(() => import("@/pages/OAuth/OAuthSuccess"));
const EmailVerification = lazy(() => import("@/pages/OAuth/EmailVerification"));
const Home = lazy(() => import("./pages/Home"));
const HomePage = lazy(() => import("@/pages/HomePage/HomePage"));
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
    <p className="text-sm font-medium text-[var(--neo-ink-muted)] animate-pulse">
      Loading...
    </p>
  </div>
);

const App: React.FC = () => {
  const [, setToken] = useState<string | null>(localStorage.getItem("token"));

  useEffect(() => {
    const handleStorage = () => {
      setToken(localStorage.getItem("token"));
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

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
