import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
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

const ProgressPage: React.FC = () => {
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [history, setHistory] = useState<DailyActivity[]>([]);
  const [difficult, setDifficult] = useState<PracticeQueueItem[]>([]);
  const [challenges, setChallenges] = useState<ChallengeProgressDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("15");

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
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="neo-raised rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--neo-ink)]">
            {summary.currentStreakDays}
            <span className="text-sm font-medium text-[var(--neo-ink-muted)] ml-1">days</span>
          </p>
          <p className="text-xs text-[var(--neo-ink-muted)]">
            Best: {summary.longestStreakDays} days
          </p>
        </div>

        <div className="neo-raised rounded-2xl p-5 space-y-1.5">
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
              onClick={() => setEditingGoal(true)}
              className="text-[11px] text-[var(--neo-accent)] hover:underline"
            >
              Change daily goal
            </button>
          ) : (
            <form onSubmit={handleSaveGoal} className="flex items-center gap-1.5 pt-1">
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

        <div className="neo-raised rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Total Vault</span>
            <Library className="h-4 w-4 text-violet-500" />
          </div>
          <p className="text-3xl font-extrabold text-[var(--neo-ink)]">{summary.totalItems}</p>
          <p className="text-xs text-[var(--neo-ink-muted)]">{summary.dueToday} pending today</p>
        </div>

        <div className="neo-raised rounded-2xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>Mastered</span>
            <Award className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-500">
            {summary.countsByStatus.MASTERED || 0}
          </p>
          <p className="text-xs text-[var(--neo-ink-muted)]">Interval ≥ 30 days</p>
        </div>
      </div>

      {/* Mastery distribution */}
      <div className="neo-raised rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--neo-ink)]">Mastery Journey</h2>
          <span className="text-xs text-[var(--neo-ink-muted)]">
            {summary.totalItems} total items
          </span>
        </div>

        <div className="h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden flex">
          {STATUS_META.map(({ key, barColor }) => {
            const count = summary.countsByStatus[key] || 0;
            const pct = summary.totalItems > 0 ? (count / summary.totalItems) * 100 : 0;
            if (pct === 0) return null;
            return (
              <div
                key={key}
                className={`${barColor} h-full transition-all`}
                style={{ width: `${pct}%` }}
                title={`${key}: ${count}`}
              />
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {STATUS_META.map(({ key, label, textColor }) => (
            <div key={key} className="flex items-center justify-between text-sm">
              <span className="text-[var(--neo-ink-muted)]">{label}</span>
              <span className={`font-bold ${textColor}`}>{summary.countsByStatus[key] || 0}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Short intentional challenges */}
      {challenges.length > 0 && (
        <div className="neo-raised rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-bold text-[var(--neo-ink)]">Retos por situación</h2>
            </div>
            <span className="text-xs font-semibold text-[var(--neo-ink-muted)]">
              {challenges.filter((c) => c.completed).length} / {challenges.length} completados
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {challenges.map((ch) => {
              const pct = Math.min(
                100,
                Math.round((ch.currentCount / Math.max(1, ch.targetCount)) * 100)
              );
              return (
                <div
                  key={ch.id}
                  className={`rounded-2xl p-4 border transition-colors space-y-2 ${
                    ch.completed
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-border/50 bg-black/[0.02] dark:bg-white/[0.02]"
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
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 30-day review activity */}
      <div className="neo-raised rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--neo-ink)]">Last 30 Days Activity</h2>
          <span className="text-xs text-[var(--neo-ink-muted)]">
            Total reviews: {history.reduce((sum, d) => sum + d.reviewsCount, 0)}
          </span>
        </div>

        <div className="h-32 flex items-end gap-1.5 pt-2">
          {history.map((day) => {
            const heightPct =
              day.reviewsCount > 0
                ? Math.max(12, Math.round((day.reviewsCount / maxReviewsInDay) * 100))
                : 4;
            return (
              <div
                key={day.date}
                className="flex-1 flex flex-col items-center justify-end h-full group"
                title={`${day.date}: ${day.reviewsCount} reviews${
                  day.masteredCount > 0 ? ` (${day.masteredCount} mastered)` : ""
                }`}
              >
                <div
                  className={`w-full rounded-t-md transition-all ${
                    day.reviewsCount > 0
                      ? "bg-[var(--neo-accent)] group-hover:brightness-110"
                      : "bg-black/10 dark:bg-white/10"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Difficult words */}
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
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--neo-ink)] truncate">
                      {item.sourceText}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakText(item.sourceText, item.sourceLanguageCode)}
                      className="text-[var(--neo-accent)]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--neo-ink-muted)] truncate">
                    {item.translatedText}
                  </p>
                </div>

                <div className="text-right shrink-0 text-xs text-[var(--neo-ink-muted)]">
                  <span className="text-rose-500 font-semibold">{item.lapses} lapses</span>
                  <span className="ml-2">EF {item.easeFactor.toFixed(2)}</span>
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
