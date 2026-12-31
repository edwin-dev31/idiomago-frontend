import React, { useEffect, useRef, useState } from "react";
import {
  useUserInfo,
  useUpdateUserAvatar,
  USER_UPDATED_EVENT,
} from "@/lib/hooks/Users/useUserInfo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ArrowRight,
  Briefcase,
  Flame,
  GraduationCap,
  Languages,
  Library,
  MessageSquare,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAvatarCropper } from "@/lib/hooks/Users/useAvatarCropper";
import { fetchProgressSummary } from "@/lib/api/learningApi";
import { ProgressSummary } from "@/types";

const HomePage: React.FC = () => {
  const { user, loading } = useUserInfo();
  const { uploadAvatar } = useUpdateUserAvatar();

  const { file, imageSrc, handleFileChange, clear } = useAvatarCropper();
  const [uploading, setUploading] = useState(false);
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchProgressSummary()
      .then(setSummary)
      .catch(() => {
        // ignore if user hasn't reviewed yet
      });
  }, []);

  const openFileDialog = () => inputRef.current?.click();

  const handleSubmit = async () => {
    if (!file) return;
    try {
      setUploading(true);
      await uploadAvatar(file);
      toast.success("Avatar updated!");
      clear();
      window.dispatchEvent(new Event(USER_UPDATED_EVENT));
    } catch (error) {
      console.error(error);
      toast.error("Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <p className="text-base font-medium text-[var(--neo-ink-muted)] animate-pulse">
          Loading...
        </p>
      </div>
    );
  }

  const goalPct = summary
    ? Math.min(100, Math.round((summary.reviewedToday / Math.max(1, summary.dailyGoal)) * 100))
    : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-7 py-4">
      {/* Greeting + Avatar */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <div className="neo-raised rounded-full p-1.5">
            <Avatar className="w-24 h-24">
              <AvatarImage
                src={
                  imageSrc ||
                  user?.imageUrl ||
                  `https://api.dicebear.com/7.x/fun-emoji/svg?seed=${user?.username}`
                }
                alt={user?.username}
              />
              <AvatarFallback className="text-2xl font-bold">
                {user?.username?.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg, image/png, image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openFileDialog}
              className="text-xs text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)]"
            >
              Change photo
            </button>
            {file && (
              <Button
                onClick={handleSubmit}
                disabled={uploading}
                size="sm"
                className="h-7 text-xs rounded-lg"
              >
                {uploading ? "..." : "Save"}
              </Button>
            )}
            {imageSrc && (
              <button type="button" onClick={clear} className="text-xs text-rose-500">
                Cancel
              </button>
            )}
          </div>
        </div>

        <div className="text-center sm:text-left space-y-2 flex-1">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            Hello, <span className="capitalize text-[var(--neo-accent)]">{user?.username}</span>
          </h1>
          <p className="text-sm md:text-base text-[var(--neo-ink-muted)] max-w-xl">
            {summary && summary.dueToday > 0
              ? `You have ${summary.dueToday} ${summary.dueToday === 1 ? "item" : "items"} ready to review today. Keep your memory sharp!`
              : "Translate words or phrases, save them to your Vault, and review them daily with spaced repetition."}
          </p>
        </div>
      </div>

      {/* Primary Hero CTA: Start Daily Practice */}
      <Link
        to="/practice"
        className="group relative overflow-hidden rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-gradient-to-r from-[var(--neo-accent)] to-blue-600 text-white shadow-xl shadow-sky-500/20 hover:shadow-sky-500/30 hover:-translate-y-0.5 transition-all"
      >
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            {summary && summary.dueToday > 0
              ? `${summary.dueToday} due today`
              : "Recommended daily session"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Start Daily Practice
          </h2>
          <p className="text-sm text-white/85 max-w-xl">
            Quick active recall, listening, and speaking sessions powered by your personal Vault.
          </p>
        </div>

        <span className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white text-blue-700 font-bold text-sm shadow-md group-hover:scale-[1.02] transition-transform shrink-0">
          <GraduationCap className="h-5 w-5" />
          Start Practice
          <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </Link>

      {/* Today's Metrics */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="neo-raised rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--neo-ink-muted)]">Due Today</p>
              <p className="text-2xl font-extrabold text-[var(--neo-ink)] mt-0.5">
                {summary.dueToday}
              </p>
            </div>
            <GraduationCap className="h-6 w-6 text-[var(--neo-accent)]" />
          </div>

          <div className="neo-raised rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--neo-ink-muted)]">Current Streak</p>
              <p className="text-2xl font-extrabold text-[var(--neo-ink)] mt-0.5">
                {summary.currentStreakDays} {summary.currentStreakDays === 1 ? "day" : "days"}
              </p>
            </div>
            <Flame className="h-6 w-6 text-amber-500" />
          </div>

          <div className="neo-raised rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--neo-ink-muted)]">Daily Goal</p>
              <Target className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-lg font-bold text-[var(--neo-ink)]">
              {summary.reviewedToday} / {summary.dailyGoal} reviews
            </p>
            <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Secondary Quick Actions */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--neo-ink-muted)]">
          More tools
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            to="/interview"
            className="neo-raised rounded-2xl p-4 hover:-translate-y-0.5 transition-transform space-y-1.5"
          >
            <Briefcase className="h-5 w-5 text-[var(--neo-accent)]" />
            <h3 className="font-bold text-sm text-[var(--neo-ink)]">Interview Prep</h3>
            <p className="text-xs text-[var(--neo-ink-muted)]">
              Personal, behavioral, situational &amp; technical drills.
            </p>
          </Link>

          <Link
            to="/roleplay"
            className="neo-raised rounded-2xl p-4 hover:-translate-y-0.5 transition-transform space-y-1.5"
          >
            <MessageSquare className="h-5 w-5 text-[var(--neo-accent)]" />
            <h3 className="font-bold text-sm text-[var(--neo-ink)]">AI Roleplay</h3>
            <p className="text-xs text-[var(--neo-ink-muted)]">
              Real conversations with instant feedback.
            </p>
          </Link>

          <Link
            to="/translate"
            className="neo-raised rounded-2xl p-4 hover:-translate-y-0.5 transition-transform space-y-1.5"
          >
            <Languages className="h-5 w-5 text-[var(--neo-accent)]" />
            <h3 className="font-bold text-sm text-[var(--neo-ink)]">Translator</h3>
            <p className="text-xs text-[var(--neo-ink-muted)]">
              Translate sentences and save them in 1 click.
            </p>
          </Link>

          <Link
            to="/vault"
            className="neo-raised rounded-2xl p-4 hover:-translate-y-0.5 transition-transform space-y-1.5"
          >
            <Library className="h-5 w-5 text-[var(--neo-accent)]" />
            <h3 className="font-bold text-sm text-[var(--neo-ink)]">My Vault</h3>
            <p className="text-xs text-[var(--neo-ink-muted)]">
              Organize your personal vocabulary and groups.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
