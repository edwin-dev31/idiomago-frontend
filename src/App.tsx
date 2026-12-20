import React, { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { Languages, Library, GraduationCap, TrendingUp } from "lucide-react";
import Login from "./pages/OAuth/LoginPage";
import Register from "./pages/OAuth/RegisterPage";
import Home from "./pages/Home";
import { Toaster } from "react-hot-toast";
import OAuthSuccess from "@/pages/OAuth/OAuthSuccess";
import ProtectedRoute from "@/components/ProtectedRoute";
import HomePage from "@/pages/HomePage/HomePage";
import DashboardPage from "@/pages/dashboard/DashboardPage";
import FavoritePage from "@/pages/favorite/FavoritePage";
import FilterPage from "@/pages/filters/FilterPage";
import SavePage from "@/pages/save/SavePage";
import { ThemeProvider } from "@/components/ThemeProvider";
import EmailVerification from "@/pages/OAuth/EmailVerification";
import SearchPage from "@/pages/seachWord/SearchPage";
import MyWordsPage from "@/pages/myWord/MyWordPage";
import ComingSoonPage from "@/pages/ComingSoonPage";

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
          <Route
            path="translate"
            element={
              <ComingSoonPage
                title="Traductor"
                description="Aquí podrás traducir palabras y frases, escuchar pronunciación y guardarlas en 1 clic en tus grupos."
                icon={Languages}
                phaseLabel="Fase 2 · Spec"
              />
            }
          />
          <Route
            path="vault"
            element={
              <ComingSoonPage
                title="Mi Bóveda"
                description="Aquí organizarás tus palabras, expresiones, frases, notas personales y grupos de estudio."
                icon={Library}
                phaseLabel="Fase 2 · Spec"
              />
            }
          />
          <Route
            path="practice"
            element={
              <ComingSoonPage
                title="Practicar (SRS)"
                description="Aquí tendrás tu cola diaria de repaso con repetición espaciada y ejercicios activos."
                icon={GraduationCap}
                phaseLabel="Fase 3 · Spec"
              />
            }
          />
          <Route
            path="progress"
            element={
              <ComingSoonPage
                title="Mi Progreso"
                description="Aquí verás tu recorrido de palabras dominadas, racha diaria y palabras difíciles."
                icon={TrendingUp}
                phaseLabel="Fase 3 · Spec"
              />
            }
          />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="save" element={<SavePage />} />
          <Route path="filter" element={<FilterPage />} />
          <Route path="favorites" element={<FavoritePage />} />
          <Route path="myWords" element={<MyWordsPage />} />
        </Route>
      </Routes>

      <Toaster position="top-right" />
    </ThemeProvider>
  );
};

export default App;
