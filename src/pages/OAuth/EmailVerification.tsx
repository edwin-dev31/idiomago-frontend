import { useSearchParams } from "react-router-dom";
import { useTheme } from "@/components/ThemeProvider";

const EmailVerification = () => {
  const [searchParams] = useSearchParams();
  const { theme } = useTheme();
  const status = searchParams.get("status");

  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  const title =
    status === "success"
      ? "Congratulations, your account has been verified!"
      : status === "already"
        ? "Your account was already verified."
        : "The verification link is invalid or has expired.";

  const subtitle =
    status === "success"
      ? "You can now log in to IdiomaGo and start exploring new words."
      : status === "already"
        ? "Try logging in directly."
        : "Please request a new verification link or check the URL.";

  return (
    <div className="min-h-screen flex items-center justify-center neo-surface px-4">
      <div className="neo-raised rounded-[2rem] p-8 sm:p-10 text-center max-w-xl w-full">
        <img
          src={isDark ? "/idiomago-dark.webp" : "/idiomago-white.webp"}
          alt="Idiomago Logo"
          className="mx-auto mb-6 w-44"
        />

        <h1 className="text-2xl md:text-3xl font-bold text-[var(--neo-ink)] mb-3">{title}</h1>
        <p className="text-base text-[var(--neo-ink-muted)]">{subtitle}</p>

        <div className="mt-8">
          <a
            href="/login"
            className="neo-btn-primary inline-block px-7 py-3 font-semibold rounded-2xl"
          >
            Go to Login
          </a>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;
