import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CollectionDTO, ExerciseMode, PracticeQueueItem, ReviewRating } from "@/types";
import {
  fetchCollections,
  fetchDifficultItems,
  fetchPracticeQueue,
  submitPracticeReview,
} from "@/lib/api/learningApi";
import { incrementChallenge } from "@/lib/api/challengesApi";
import { speakText } from "@/lib/audio/speech";
import {
  BrowserSpeechRecognition,
  isSpeechRecognitionSupported,
  scorePronunciation,
  startSpeechRecognition,
} from "@/lib/audio/speechRecognition";

function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildClozeSentence(context: string, target: string): string {
  const escaped = target.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return context;
  const regex = new RegExp(escaped, "i");
  return regex.test(context) ? context.replace(regex, "_____") : context;
}

type PracticeExerciseMode = ExerciseMode | "SPEAKING";

const MODE_LABELS: { mode: PracticeExerciseMode; label: string }[] = [
  { mode: "FLASHCARD", label: "Flashcard" },
  { mode: "CLOZE", label: "Fill blank" },
  { mode: "REVERSE_TRANSLATION", label: "Type target" },
  { mode: "LISTENING", label: "Listening" },
  { mode: "SPEAKING", label: "Speaking" },
];

const RATING_BUTTONS: {
  rating: ReviewRating;
  label: string;
  accent: string;
}[] = [
  { rating: "AGAIN", label: "Again", accent: "text-rose-500 hover:bg-rose-500/10" },
  { rating: "HARD", label: "Hard", accent: "text-amber-500 hover:bg-amber-500/10" },
  { rating: "GOOD", label: "Good", accent: "text-sky-500 hover:bg-sky-500/10" },
  { rating: "EASY", label: "Easy", accent: "text-emerald-500 hover:bg-emerald-500/10" },
];

type Phase = "lobby" | "session" | "summary";

const PracticePage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const [phase, setPhase] = useState<Phase>("lobby");
  const [loadingLobby, setLoadingLobby] = useState(true);
  const [dueCount, setDueCount] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [collections, setCollections] = useState<CollectionDTO[]>([]);

  // Active session state
  const [queue, setQueue] = useState<PracticeQueueItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeMode, setActiveMode] = useState<PracticeExerciseMode>("FLASHCARD");
  const [revealed, setRevealed] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "incorrect">("idle");
  const [submitting, setSubmitting] = useState(false);

  // Speaking mode state
  const [isRecording, setIsRecording] = useState(false);
  const [spokenResult, setSpokenResult] = useState<{ text: string; score: number } | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  // Session summary stats
  const [reviewedCount, setReviewedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [newlyMastered, setNewlyMastered] = useState<string[]>([]);

  const loadLobby = useCallback(async () => {
    setLoadingLobby(true);
    try {
      const [queueRes, cols] = await Promise.all([
        fetchPracticeQueue({ limit: 1 }),
        fetchCollections(),
      ]);
      setDueCount(queueRes.dueCount);
      setNewCount(queueRes.newCount);
      setCollections(cols);
    } catch {
      toast.error("Failed to load practice queue");
    } finally {
      setLoadingLobby(false);
    }
  }, []);

  const startSession = useCallback(
    async (options?: { collectionId?: number; difficultOnly?: boolean }) => {
      try {
        let items: PracticeQueueItem[];
        if (options?.difficultOnly) {
          items = await fetchDifficultItems(15);
        } else {
          const res = await fetchPracticeQueue({
            collectionId: options?.collectionId,
            limit: 20,
            includeNew: true,
          });
          items = res.items;
        }

        if (items.length === 0) {
          toast("No items ready to practice right now!");
          return;
        }

        setQueue(items);
        setCurrentIndex(0);
        setActiveMode(items[0].suggestedMode);
        setRevealed(false);
        setTypedAnswer("");
        setAnswerState("idle");
        setReviewedCount(0);
        setCorrectCount(0);
        setNewlyMastered([]);
        setPhase("session");
      } catch {
        toast.error("Could not start session");
      }
    },
    []
  );

  useEffect(() => {
    loadLobby();
  }, [loadLobby]);

  useEffect(() => {
    if (searchParams.get("mode") === "difficult") {
      startSession({ difficultOnly: true });
    }
  }, [searchParams, startSession]);

  const currentCard = queue[currentIndex];

  const canUseCloze = useMemo(() => {
    if (!currentCard?.item.contextSentence) return false;
    const ctx = currentCard.item.contextSentence.toLowerCase();
    const src = currentCard.item.sourceText.trim().toLowerCase();
    return src.length > 0 && ctx.includes(src) && ctx.length > src.length + 4;
  }, [currentCard]);

  useEffect(() => {
    if (phase === "session" && currentCard && activeMode === "LISTENING" && !revealed) {
      speakText(currentCard.item.sourceText, currentCard.item.sourceLanguageCode);
    }
  }, [phase, currentIndex, activeMode, revealed, currentCard]);

  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard) return;
    const expected = normalizeAnswer(currentCard.item.sourceText);
    const actual = normalizeAnswer(typedAnswer);
    setAnswerState(actual === expected ? "correct" : "incorrect");
    setRevealed(true);
  };

  const handleRate = async (rating: ReviewRating) => {
    if (!currentCard || submitting) return;
    setSubmitting(true);
    try {
      const apiExerciseMode: ExerciseMode = activeMode === "SPEAKING" ? "LISTENING" : activeMode;
      const res = await submitPracticeReview({
        learningItemId: currentCard.item.id,
        rating,
        exerciseMode: apiExerciseMode,
      });

      if (activeMode === "SPEAKING" || activeMode === "LISTENING") {
        incrementChallenge("speaking-practice-5", 1).catch(() => {});
      }

      setReviewedCount((c) => c + 1);
      if (rating !== "AGAIN") {
        setCorrectCount((c) => c + 1);
      }
      if (res.newStatus === "MASTERED" && res.previousStatus !== "MASTERED") {
        setNewlyMastered((prev) => [...prev, currentCard.item.sourceText]);
      }

      // If user clicked AGAIN, reinforce once more at the end of this session
      let nextQueue = queue;
      if (rating === "AGAIN" && queue.length < 40) {
        nextQueue = [...queue, currentCard];
        setQueue(nextQueue);
      }

      const nextIndex = currentIndex + 1;
      if (nextIndex >= nextQueue.length) {
        setPhase("summary");
        loadLobby();
      } else {
        setCurrentIndex(nextIndex);
        setActiveMode(nextQueue[nextIndex].suggestedMode);
        setRevealed(false);
        setTypedAnswer("");
        setAnswerState("idle");
        setSpokenResult(null);
        recognitionRef.current?.abort();
        setIsRecording(false);
      }
    } catch {
      toast.error("Could not save review");
    } finally {
      setSubmitting(false);
    }
  };

  // --- LOBBY ---
  if (phase === "lobby") {
    const totalPending = dueCount + newCount;

    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-8">
        <div className="neo-raised rounded-3xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--neo-accent)]">
              <GraduationCap className="h-4 w-4" /> Spaced Repetition (SM-2)
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
              {loadingLobby
                ? "Checking your queue..."
                : totalPending > 0
                  ? `${totalPending} items ready to review`
                  : "You're all caught up for today!"}
            </h2>
            <p className="text-sm text-[var(--neo-ink-muted)]">
              {dueCount} due reviews · {newCount} new items waiting in your Vault.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              disabled={loadingLobby || totalPending === 0}
              onClick={() => startSession()}
              className="rounded-2xl px-7"
            >
              Start Daily Review
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => startSession({ difficultOnly: true })}
              className="rounded-2xl gap-2"
            >
              <Flame className="h-4 w-4 text-amber-500" />
              Difficult Words
            </Button>
          </div>
        </div>

        {/* Practice by Group */}
        {collections.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Practice by group
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {collections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => startSession({ collectionId: col.id })}
                  className="neo-raised rounded-2xl p-4 text-left hover:-translate-y-0.5 transition-transform flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: col.color || "#0ea5e9" }}
                      />
                      <span className="font-semibold text-sm text-[var(--neo-ink)] truncate">
                        {col.name}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--neo-ink-muted)] mt-1">
                      {col.itemCount} items · {col.dueCount} due
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--neo-accent)]">Practice →</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- SUMMARY ---
  if (phase === "summary") {
    const accuracy = reviewedCount > 0 ? Math.round((correctCount / reviewedCount) * 100) : 0;

    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="neo-raised w-full max-w-md rounded-3xl p-8 text-center space-y-5">
          <div className="h-14 w-14 mx-auto rounded-2xl bg-emerald-500/12 flex items-center justify-center text-emerald-500">
            <Sparkles className="h-7 w-7" />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-[var(--neo-ink)]">Session complete!</h2>
            <p className="text-sm text-[var(--neo-ink-muted)] mt-1">
              Great consistency — your intervals have been updated.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="p-3 rounded-2xl border border-border/60">
              <p className="text-2xl font-extrabold text-[var(--neo-ink)]">{reviewedCount}</p>
              <p className="text-xs text-[var(--neo-ink-muted)]">Reviewed</p>
            </div>
            <div className="p-3 rounded-2xl border border-border/60">
              <p className="text-2xl font-extrabold text-emerald-500">{accuracy}%</p>
              <p className="text-xs text-[var(--neo-ink-muted)]">Remembered</p>
            </div>
          </div>

          {newlyMastered.length > 0 && (
            <div className="text-left p-3.5 rounded-2xl bg-emerald-500/10 text-xs space-y-1">
              <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                Promoted to Mastered:
              </p>
              <p className="text-[var(--neo-ink)]">{newlyMastered.join(", ")}</p>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => setPhase("lobby")} variant="outline" className="rounded-xl">
              Back to Practice
            </Button>
            <Link to="/progress">
              <Button className="rounded-xl">View Progress</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- ACTIVE SESSION ---
  const item = currentCard.item;
  const progressPct = Math.round(((currentIndex + 1) / queue.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-10">
      {/* Progress bar + exit */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 space-y-1">
          <div className="flex justify-between text-xs text-[var(--neo-ink-muted)]">
            <span>
              Card {currentIndex + 1} of {queue.length}
            </span>
            <span>
              {item.sourceLanguageCode.toUpperCase()} → {item.targetLanguageCode.toUpperCase()}
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[var(--neo-accent)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setPhase("lobby");
            loadLobby();
          }}
        >
          Exit
        </Button>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {MODE_LABELS.map(({ mode, label }) => {
          const disabled =
            (mode === "CLOZE" && !canUseCloze) || (mode === "SPEAKING" && !micSupported);
          const active = activeMode === mode;
          return (
            <button
              key={mode}
              type="button"
              disabled={disabled}
              onClick={() => {
                recognitionRef.current?.abort();
                setIsRecording(false);
                setSpokenResult(null);
                setActiveMode(mode);
                setRevealed(false);
                setTypedAnswer("");
                setAnswerState("idle");
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all disabled:opacity-35 ${
                active
                  ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                  : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Exercise Card */}
      <div className="neo-raised rounded-3xl p-6 md:p-8 space-y-6">
        {/* Prompt area */}
        {activeMode === "FLASHCARD" && (
          <div className="text-center space-y-3 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
              Do you remember what this means?
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--neo-ink)] break-words">
              {item.sourceText}
            </h2>
            <button
              type="button"
              onClick={() => speakText(item.sourceText, item.sourceLanguageCode)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--neo-accent)] hover:underline"
            >
              <Volume2 className="h-4 w-4" /> Listen
            </button>
          </div>
        )}

        {activeMode === "CLOZE" && item.contextSentence && (
          <div className="space-y-4 py-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] text-center">
              Fill in the missing word in context
            </p>
            <p className="text-xl md:text-2xl font-semibold text-center text-[var(--neo-ink)] leading-relaxed">
              &ldquo;{buildClozeSentence(item.contextSentence, item.sourceText)}&rdquo;
            </p>
            <p className="text-sm text-center text-[var(--neo-ink-muted)]">
              Hint: {item.translatedText}
            </p>
          </div>
        )}

        {activeMode === "REVERSE_TRANSLATION" && (
          <div className="text-center space-y-2 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
              How do you say this in {item.sourceLanguageCode.toUpperCase()}?
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[var(--neo-ink)]">
              {item.translatedText}
            </h2>
          </div>
        )}

        {activeMode === "LISTENING" && (
          <div className="text-center space-y-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
              Listen and type what you hear
            </p>
            <div className="flex items-center justify-center gap-3">
              <Button
                type="button"
                onClick={() => speakText(item.sourceText, item.sourceLanguageCode, 1)}
                className="rounded-2xl gap-2"
              >
                <Headphones className="h-4 w-4" /> Play audio
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => speakText(item.sourceText, item.sourceLanguageCode, 0.72)}
                className="rounded-2xl gap-1.5"
              >
                <RotateCcw className="h-4 w-4" /> Slow
              </Button>
            </div>
          </div>
        )}

        {activeMode === "SPEAKING" && (
          <div className="text-center space-y-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
              Pronounce this out loud in {item.sourceLanguageCode.toUpperCase()}
            </p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[var(--neo-ink)] break-words">
              {item.sourceText}
            </h2>
            <p className="text-sm text-[var(--neo-ink-muted)]">{item.translatedText}</p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => speakText(item.sourceText, item.sourceLanguageCode, 0.85)}
                className="rounded-2xl gap-1.5"
              >
                <Volume2 className="h-4 w-4" /> Model audio
              </Button>
              <Button
                type="button"
                variant={isRecording ? "destructive" : "default"}
                onClick={() => {
                  if (isRecording) {
                    recognitionRef.current?.stop();
                    setIsRecording(false);
                    return;
                  }
                  recognitionRef.current?.abort();
                  setIsRecording(true);
                  recognitionRef.current = startSpeechRecognition({
                    langCode: item.sourceLanguageCode,
                    onResult: (transcript) => {
                      const score = scorePronunciation(item.sourceText, transcript);
                      setSpokenResult({ text: transcript, score });
                      setAnswerState(score >= 70 ? "correct" : "incorrect");
                      setTypedAnswer(transcript);
                      setRevealed(true);
                    },
                    onError: (err) => {
                      if (err !== "no-speech" && err !== "aborted") {
                        toast.error("Microphone unavailable");
                      }
                    },
                    onEnd: () => setIsRecording(false),
                  });
                }}
                className={`rounded-2xl gap-2 px-6 ${isRecording ? "animate-pulse" : ""}`}
              >
                {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isRecording ? "Listening..." : "Speak now"}
              </Button>
            </div>

            {spokenResult && (
              <p className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                Match score: <span className="text-[var(--neo-accent)]">{spokenResult.score}%</span>
              </p>
            )}
          </div>
        )}

        {/* Typed input for active production modes */}
        {activeMode !== "FLASHCARD" && activeMode !== "SPEAKING" && !revealed && (
          <form onSubmit={handleCheckTyped} className="flex flex-col sm:flex-row gap-2.5">
            <Input
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="Type your answer..."
              className="w-full sm:flex-1 h-12 text-base"
            />
            <Button
              type="submit"
              disabled={!typedAnswer.trim()}
              className="h-12 rounded-2xl px-6 text-base sm:text-sm"
            >
              Check
            </Button>
          </form>
        )}

        {/* Reveal button */}
        {!revealed && (
          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant={activeMode === "FLASHCARD" ? "default" : "ghost"}
              onClick={() => setRevealed(true)}
              className="rounded-2xl px-8"
            >
              Show Answer
            </Button>
          </div>
        )}

        {/* Answer Reveal + Feedback */}
        {revealed && (
          <div className="space-y-4 pt-4 border-t border-border/50">
            {answerState !== "idle" && (
              <div
                className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium ${
                  answerState === "correct"
                    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-500/12 text-rose-600 dark:text-rose-400"
                }`}
              >
                <span className="flex items-center gap-2">
                  {answerState === "correct" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {answerState === "correct" ? "Exact match!" : `You typed: "${typedAnswer}"`}
                </span>
                {answerState === "incorrect" && (
                  <button
                    type="button"
                    onClick={() => setAnswerState("correct")}
                    className="text-xs underline"
                  >
                    Mark as correct
                  </button>
                )}
              </div>
            )}

            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <p className="text-2xl font-bold text-[var(--neo-accent)]">
                  {activeMode === "FLASHCARD" ? item.translatedText : item.sourceText}
                </p>
                <button
                  type="button"
                  onClick={() => speakText(item.sourceText, item.sourceLanguageCode)}
                  className="text-[var(--neo-accent)] hover:opacity-80"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {activeMode !== "FLASHCARD" && (
                <p className="text-sm text-[var(--neo-ink-muted)]">{item.translatedText}</p>
              )}

              {item.contextSentence && (
                <p className="text-sm italic text-[var(--neo-ink-muted)] pt-1">
                  &ldquo;{item.contextSentence}&rdquo;
                </p>
              )}

              {item.personalNote && (
                <p className="text-xs text-[var(--neo-ink-muted)]">Note: {item.personalNote}</p>
              )}
            </div>

            {/* SM-2 Rating Buttons */}
            <div className="pt-3">
              <p className="text-xs text-center text-[var(--neo-ink-muted)] mb-2.5">
                How well did you recall it?
              </p>
              <div className="grid grid-cols-4 gap-2">
                {RATING_BUTTONS.map(({ rating, label, accent }) => {
                  const days = currentCard.intervalPreviews[rating];
                  return (
                    <button
                      key={rating}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleRate(rating)}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-2xl border border-border/60 transition-colors ${accent}`}
                    >
                      <span className="text-sm font-bold">{label}</span>
                      <span className="text-[11px] opacity-75 mt-0.5">
                        {days === 1 ? "1 day" : `${days} days`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PracticePage;
