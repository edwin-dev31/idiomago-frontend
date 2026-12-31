import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Flame,
  Library,
  Target,
  Trophy,
  Volume2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DailyActivity, MasteryStatus, PracticeQueueItem, ProgressSummary } from "@/types";
import {
  fetchDifficultItems,
  fetchProgressHistory,
  fetchProgressSummary,
  updateDailyGoal,
} from "@/lib/api/learningApi";
import { ChallengeProgressDTO, fetchMyChallenges } from "@/lib/api/challengesApi";
import { speakText } from "@/lib/audio/speech";

const STATUS_META: {
  key: MasteryStatus;
  label: string;
  barColor: string;
  textColor: string;
}[] = [
  { key: "NEW", label: "New", barColor: "bg-sky-400", textColor: "text-sky-500" },
  { key: "LEARNING", label: "Learning", barColor: "bg-amber-400", textColor: "text-amber-500" },
  { key: "REVIEWING", label: "Reviewing", barColor: "bg-violet-500", textColor: "text-violet-500" },
  { key: "MASTERED", label: "Mastered", barColor: "bg-emerald-500", textColor: "text-emerald-500" },
];

function getChallengeDestination(ch: ChallengeProgressDTO): { to: string; ctaLabel: string } {
  switch (ch.challengeType) {
    case "SAVE_FROM_SITUATION":
      if (ch.situationSlug) {
        return {
          to: `/learn?situation=${encodeURIComponent(ch.situationSlug)}`,
          ctaLabel: ch.situationName ? `Explore ${ch.situationName}` : "Explore situation",
        };
      }
      return { to: "/learn", ctaLabel: "Explore catalog" };
    case "COMPLETE_SCENE":
      return { to: "/learn?tab=scenes", ctaLabel: "Open mini-scenes" };
    case "ROLEPLAY_TURN":
      return { to: "/roleplay", ctaLabel: "Start AI Roleplay" };
    case "PRACTICE_REVIEWS":
      return { to: "/practice", ctaLabel: "Start Practice" };
    default:
      return { to: "/learn", ctaLabel: "Open Learn" };
  }
}

const ProgressPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [history, setHistory] = useState<DailyActivity[]>([]);
  const [difficult, setDifficult] = useState<PracticeQueueItem[]>([]);
  const [challenges, setChallenges] = useState<ChallengeProgressDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("15");
  const [selectedDay, setSelectedDay] = useState<DailyActivity | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sum, hist, diff, chall] = await Promise.all([
        fetchProgressSummary(),
        fetchProgressHistory(30),
        fetchDifficultItems(10),
        fetchMyChallenges().catch(() => [] as ChallengeProgressDTO[]),
      ]);
      setSummary(sum);
      setHistory(hist);
      setDifficult(diff);
      setChallenges(chall);
      setGoalDraft(String(sum.dailyGoal));
    } catch {
      toast.error("Failed to load progress metrics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(goalDraft, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 500) {
      toast.error("Daily goal must be between 1 and 500");
      return;
    }
    try {
      const updated = await updateDailyGoal(parsed);
      setSummary((prev) => (prev ? { ...prev, dailyGoal: updated } : prev));
      setEditingGoal(false);
      toast.success(`Daily goal updated to ${updated}`);
    } catch {
      toast.error("Could not update daily goal");
    }
  };

  if (loading || !summary) {
    return (
      <div className="py-20 text-center text-sm text-[var(--neo-ink-muted)] animate-pulse">
        Loading your learning journey...
      </div>
    );
  }

  const maxReviewsInDay = Math.max(1, ...history.map((d) => d.reviewsCount));
  const goalPct = Math.min(
    100,
    Math.round((summary.reviewedToday / Math.max(1, summary.dailyGoal)) * 100)
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* KPI cards — every card is interactive */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/practice"
          className="group neo-raised rounded-2xl p-5 space-y-1.5 hover:-translate-y-0.5 transition-all border border-transparent hover:border-[var(--neo-accent)]/30"
        >
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--neo-ink)]">
            {summary.currentStreakDays}
            <span className="text-sm font-medium text-[var(--neo-ink-muted)] ml-1">days</span>
          </p>
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Best: {summary.longestStreakDays} days</span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--neo-accent)] opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>

        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!editingGoal) navigate("/practice");
          }}
          onKeyDown={(e) => {
            if (!editingGoal && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              navigate("/practice");
            }
          }}
          className="group neo-raised rounded-2xl p-5 space-y-1.5 hover:-translate-y-0.5 transition-all border border-transparent hover:border-[var(--neo-accent)]/30 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Today&apos;s Goal</span>
            <Target className="h-4 w-4 text-sky-500" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--neo-ink)]">
            {summary.reviewedToday}
            <span className="text-sm font-medium text-[var(--neo-ink-muted)] ml-1">
              / {summary.dailyGoal}
            </span>
          </p>
          <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div className="h-full bg-sky-500 transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          {!editingGoal ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingGoal(true);
              }}
              className="text-[11px] text-[var(--neo-accent)] hover:underline"
            >
              Change daily goal
            </button>
          ) : (
            <form
              onSubmit={handleSaveGoal}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5 pt-1"
            >
              <Input
                type="number"
                min={1}
                max={500}
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="h-7 px-2 text-xs w-20"
              />
              <Button type="submit" size="sm" className="h-7 px-2.5 text-xs rounded-lg">
                Save
              </Button>
            </form>
          )}
        </div>

        <Link
          to="/vault"
          className="group neo-raised rounded-2xl p-5 space-y-1.5 hover:-translate-y-0.5 transition-all border border-transparent hover:border-[var(--neo-accent)]/30"
        >
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Total Vault</span>
            <Library className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--neo-ink)]">{summary.totalItems}</p>
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>{summary.dueToday} pending today</span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--neo-accent)] opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>

        <Link
          to="/vault?status=MASTERED"
          className="group neo-raised rounded-2xl p-5 space-y-1.5 hover:-translate-y-0.5 transition-all border border-transparent hover:border-emerald-500/35"
        >
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Mastered</span>
            <Award className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-500">
            {summary.countsByStatus.MASTERED || 0}
          </p>
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Interval ≥ 30 days</span>
            <ArrowRight className="h-3.5 w-3.5 text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>
      </div>

      {/* Mastery distribution — each status links to filtered Vault */}
      <div className="neo-raised rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--neo-ink)]">Mastery Journey</h2>
          <Link
            to="/vault"
            className="text-xs font-semibold text-[var(--neo-accent)] hover:underline inline-flex items-center gap-1"
          >
            {summary.totalItems} total items
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden flex">
          {STATUS_META.map(({ key, label, barColor }) => {
            const count = summary.countsByStatus[key] || 0;
            const pct = summary.totalItems > 0 ? (count / summary.totalItems) * 100 : 0;
            if (pct === 0) return null;
            return (
              <Link
                key={key}
                to={`/vault?status=${key}`}
                className={`${barColor} h-full transition-all hover:brightness-110`}
                style={{ width: `${pct}%` }}
                title={`View ${label} items (${count})`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {STATUS_META.map(({ key, label, textColor }) => (
            <Link
              key={key}
              to={`/vault?status=${key}`}
              className="group flex items-center justify-between px-3 py-2 rounded-xl border border-border/50 hover:border-[var(--neo-accent)]/40 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors text-sm"
            >
              <span className="text-[var(--neo-ink-muted)] group-hover:text-[var(--neo-ink)] transition-colors">
                {label}
              </span>
              <span className={`font-bold ${textColor}`}>{summary.countsByStatus[key] || 0}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Situational Challenges — every challenge redirects to its relevant section */}
      {challenges.length > 0 && (
        <div className="neo-raised rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-bold text-[var(--neo-ink)]">Situational Challenges</h2>
            </div>
            <span className="text-xs font-semibold text-[var(--neo-ink-muted)]">
              {challenges.filter((c) => c.completed).length} / {challenges.length} completed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {challenges.map((ch) => {
              const pct = Math.min(
                100,
                Math.round((ch.currentCount / Math.max(1, ch.targetCount)) * 100)
              );
              const dest = getChallengeDestination(ch);
              return (
                <Link
                  key={ch.id}
                  to={dest.to}
                  className={`group rounded-2xl p-4 border transition-all hover:-translate-y-0.5 space-y-2.5 block ${
                    ch.completed
                      ? "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500/70"
                      : "border-border/50 bg-black/[0.02] dark:bg-white/[0.02] hover:border-[var(--neo-accent)]/45"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-sm text-[var(--neo-ink)] truncate">
                          {ch.title}
                        </h3>
                        {ch.completed && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[var(--neo-ink-muted)] mt-0.5">{ch.description}</p>
                    </div>
                    <span className="text-xs font-extrabold text-[var(--neo-accent)] shrink-0">
                      {ch.currentCount}/{ch.targetCount}
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        ch.completed ? "bg-emerald-500" : "bg-[var(--neo-accent)]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-end">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--neo-accent)] group-hover:underline">
                      {dest.ctaLabel}
                      <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 30-day review activity — clickable bars */}
      <div className="neo-raised rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--neo-ink)]">Last 30 Days Activity</h2>
          <div className="flex items-center gap-2">
            {selectedDay && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--neo-accent)]/12 text-[var(--neo-accent)]">
                {selectedDay.date}: {selectedDay.reviewsCount} reviews
                {selectedDay.masteredCount > 0 ? ` · ${selectedDay.masteredCount} mastered` : ""}
              </span>
            )}
            <span className="text-xs text-[var(--neo-ink-muted)]">
              Total reviews: {history.reduce((sum, d) => sum + d.reviewsCount, 0)}
            </span>
          </div>
        </div>

        <div className="h-32 flex items-end gap-1.5 pt-2">
          {history.map((day) => {
            const heightPct =
              day.reviewsCount > 0
                ? Math.max(12, Math.round((day.reviewsCount / maxReviewsInDay) * 100))
                : 4;
            const isSelected = selectedDay?.date === day.date;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                title={`${day.date}: ${day.reviewsCount} reviews${
                  day.masteredCount > 0 ? ` (${day.masteredCount} mastered)` : ""
                }`}
              >
                <div
                  className={`w-full rounded-t-md transition-all ${
                    isSelected
                      ? "bg-emerald-500 ring-2 ring-emerald-500/40"
                      : day.reviewsCount > 0
                        ? "bg-[var(--neo-accent)] group-hover:brightness-110"
                        : "bg-black/10 dark:bg-white/10 group-hover:bg-black/20 dark:group-hover:bg-white/20"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Difficult words — each row links to Vault search */}
      <div className="neo-raised rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-bold text-[var(--neo-ink)]">
              Difficult Words ({summary.difficultItemsCount})
            </h2>
          </div>

          {difficult.length > 0 && (
            <Link to="/practice?mode=difficult">
              <Button size="sm" className="rounded-xl">
                Practice difficult
              </Button>
            </Link>
          )}
        </div>

        {difficult.length === 0 ? (
          <p className="text-sm text-[var(--neo-ink-muted)]">
            No difficult words right now — keep up the great recall!
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {difficult.map(({ item }) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/vault?q=${encodeURIComponent(item.sourceText)}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/vault?q=${encodeURIComponent(item.sourceText)}`);
                  }
                }}
                className="group py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--neo-ink)] truncate">
                      {item.sourceText}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.sourceText, item.sourceLanguageCode);
                      }}
                      className="text-[var(--neo-accent)] hover:scale-110 transition-transform"
                      title="Listen"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--neo-ink-muted)] truncate">
                    {item.translatedText}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-xs text-[var(--neo-ink-muted)]">
                  <span className="text-rose-500 font-semibold">{item.lapses} lapses</span>
                  <span>EF {item.easeFactor.toFixed(2)}</span>
                  <ChevronRight className="h-4 w-4 opacity-50 group-hover:opacity-100 group-hover:text-[var(--neo-accent)]" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressPage;
