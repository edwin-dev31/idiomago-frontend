import React, { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { User, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useRegister } from "@/lib/hooks/Users/UseRegister";
import { toast } from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { RiArrowGoBackFill } from "react-icons/ri";
import ThemeToggle from "@/components/layout/ThemeToggle";

const Register: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const { register } = useRegister();
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await register(form);

      if (result.success) {
        toast.success(result.message || "Registration successful. Please check your email.");
        navigate("/login");
      } else {
        toast.error(result.message || "Registration failed.");
      }
    } catch {
      toast.error("An unexpected error occurred.");
    }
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
        className="neo-raised relative w-full max-w-md p-8 sm:p-10 rounded-[2rem]"
      >
        <Link
          to="/login"
          aria-label="Back to login"
          className="neo-icon-btn absolute top-6 left-6 h-9 w-9 rounded-full flex items-center justify-center text-[var(--neo-accent)]"
        >
          <RiArrowGoBackFill className="w-4 h-4" />
        </Link>

        <div className="flex flex-col items-center mb-7 mt-2">
          <img src="/idiomago-white.webp" alt="Idiomago" className="w-32 mb-2 dark:hidden" />
          <img src="/idiomago-dark.webp" alt="Idiomago" className="w-32 mb-2 hidden dark:block" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            Create account
          </h2>
          <p className="text-sm text-[var(--neo-ink-muted)] mt-1">
            Start building your personal language vault
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--neo-accent)] h-4 w-4" />
            <Input
              name="username"
              type="text"
              placeholder="Username"
              value={form.username}
              onChange={handleChange}
              className="pl-11 h-12"
              required
            />
          </div>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--neo-accent)] h-4 w-4" />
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
            Register
          </Button>
        </form>
      </motion.div>
    </div>
  );
};

export default Register;
