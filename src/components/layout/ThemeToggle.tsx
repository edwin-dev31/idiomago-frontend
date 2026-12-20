import React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/ThemeProvider";

interface ThemeToggleProps {
  isLoggedIn?: boolean;
  compact?: boolean;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false }) => {
  const { theme, setTheme } = useTheme();

  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (compact) {
    return (
      <button
        type="button"
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() => setTheme(isDark ? "light" : "dark")}
        className="neo-icon-btn h-10 w-full max-w-[44px] mx-auto rounded-2xl flex items-center justify-center"
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-sky-700" />}
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className="neo-btn w-full justify-start rounded-2xl px-4 py-2.5 text-sm font-medium"
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {isDark ? (
        <Sun className="mr-3 h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="mr-3 h-4 w-4 text-sky-700" />
      )}
      {isDark ? "Light Mode" : "Dark Mode"}
    </Button>
  );
};

export default ThemeToggle;
