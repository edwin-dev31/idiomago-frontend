import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Eye, EyeOff, Lock } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { useLogin } from "@/lib/hooks/Users/useLogin";
import { toast } from "react-hot-toast";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { javaOauth } from "@/lib/axios";

const Login: React.FC = () => {
  const { login } = useLogin();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await login(form);
      const token = data?.token;

      if (token) {
        localStorage.setItem("token", token);
        toast.success("Login successful!");
        navigate("/home");
      } else {
        toast.error("Token not received");
      }
    } catch (error: unknown) {
      const msg =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Login failed";
      toast.error(msg);
    }
  };

  const handleOAuthLogin = async (provider: "google" | "github") => {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({
        url: `${javaOauth}/${provider}?client=mobile`,
        presentationStyle: "popover",
      });
      return;
    }
    window.location.href = `${javaOauth}/${provider}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center neo-surface px-4 py-10 relative">
      <div className="absolute top-5 right-5">
        <ThemeToggle compact />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="neo-raised w-full max-w-md p-8 sm:p-10 rounded-[2rem]"
      >
        <div className="flex flex-col items-center mb-7">
          <img src="/idiomago-white.webp" alt="Idiomago" className="w-36 mb-2 dark:hidden" />
          <img src="/idiomago-dark.webp" alt="Idiomago" className="w-36 mb-2 hidden dark:block" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            Welcome back
          </h2>
          <p className="text-sm text-[var(--neo-ink-muted)] mt-1">Sign in to continue learning</p>
        </div>

        <form className="space-y-4" onSubmit={handleLogin}>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--neo-accent)] h-4 w-4" />
            <Input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className="pl-11 h-12"
              required
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--neo-accent)] h-4 w-4" />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <Input
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              className="pl-11 pr-11 h-12"
              required
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full h-12 rounded-2xl text-base font-semibold"
          >
            Login
          </Button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider">
              <span className="neo-surface px-3 text-[var(--neo-ink-muted)]">or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              className="w-full h-11 rounded-2xl flex items-center justify-center gap-2"
              onClick={() => handleOAuthLogin("google")}
            >
              <FcGoogle className="w-5 h-5" />
              <span>Google</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11 rounded-2xl flex items-center justify-center gap-2"
              onClick={() => handleOAuthLogin("github")}
            >
              <FaGithub className="w-5 h-5" />
              <span>GitHub</span>
            </Button>
          </div>
        </form>

        <div className="text-center mt-6">
          <span className="text-sm text-[var(--neo-ink-muted)]">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="text-[var(--neo-accent)] hover:underline font-semibold">
              Register
            </Link>
          </span>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
