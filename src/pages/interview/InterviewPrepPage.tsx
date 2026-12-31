import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  UserCheck,
  Volume2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { SaveToVaultInitialValues, SaveToVaultModal } from "@/components/vault/SaveToVaultModal";
import { fetchVaultItems } from "@/lib/api/learningApi";
import {
  TYPICAL_INTERVIEW_QUESTIONS,
  TypicalInterviewQuestion,
} from "@/lib/data/typicalInterviewQuestions";
import {
  completeInterviewActivity,
  evaluateInterviewAnswer,
  EvaluateInterviewAnswerResponseDTO,
  fetchInterviewHub,
  InterviewActivityDTO,
  InterviewHubResponseDTO,
  InterviewVocabDTO,
} from "@/lib/api/interviewApi";
import { speakText, stopSpeaking } from "@/lib/audio/speech";
import {
  BrowserSpeechRecognition,
  isSpeechRecognitionSupported,
  scorePronunciation,
  startSpeechRecognition,
} from "@/lib/audio/speechRecognition";

const ROLE_FILTERS = [
  { id: "ALL", label: "Todos los roles" },
  { id: "BACKEND", label: "Backend" },
  { id: "FRONTEND", label: "Frontend" },
  { id: "FULLSTACK", label: "Fullstack" },
] as const;

const CATEGORY_META: Record<
  string,
  { label: string; subtitle: string; icon: React.FC<{ className?: string }>; accent: string }
> = {
  PERSONAL: {
    label: "Personal",
    subtitle: "Presentación y metas",
    icon: UserCheck,
    accent: "text-sky-600 dark:text-sky-400 bg-sky-500/12",
  },
  BEHAVIORAL: {
    label: "Behavioral",
    subtitle: "Historias STAR",
    icon: Briefcase,
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/12",
  },
  SITUATIONAL: {
    label: "Situational",
    subtitle: "¿Qué harías si...?",
    icon: Layers,
    accent: "text-violet-600 dark:text-violet-400 bg-violet-500/12",
  },
  TECHNICAL: {
    label: "Technical",
    subtitle: "Arquitectura y código",
    icon: Code2,
    accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/12",
  },
};

const ACTIVITY_TYPE_META: Record<
  string,
  { label: string; shortLabel: string; icon: React.FC<{ className?: string }> }
> = {
  TRANSLATE_BUILD: { label: "¿Cómo lo dirías?", shortLabel: "Traducir", icon: Sparkles },
  FILL_BLANK: { label: "Rellena el hueco", shortLabel: "Huecos", icon: Puzzle },
  LISTENING_RESPONSE: { label: "Escucha y elige", shortLabel: "Escucha", icon: Headphones },
  WORD_ORDER: { label: "Arma la frase", shortLabel: "Ordenar", icon: Layers },
  SPEAKING_DRILL: { label: "Pronunciación", shortLabel: "Hablar", icon: Mic },
};

const ROLE_BADGE: Record<string, string> = {
  GENERAL: "bg-slate-500/12 text-slate-700 dark:text-slate-300",
  BACKEND: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  FRONTEND: "bg-pink-500/12 text-pink-700 dark:text-pink-300",
  FULLSTACK: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

function deterministicShuffle(items: string[], seed: number): string[] {
  return [...items].sort((a, b) => {
    const ka = `${(seed * 31 + a.length * 17) % 97}-${a}`;
    const kb = `${(seed * 31 + b.length * 17) % 97}-${b}`;
    return ka.localeCompare(kb);
  });
}

type ViewPhase = "hub" | "drill" | "summary";
type HubSection = "activities" | "typical-questions";

const PAGE_SIZE = 12;

const InterviewPrepPage: React.FC = () => {
  const navigate = useNavigate();
  const [hubSection, setHubSection] = useState<HubSection>("activities");
  const [hub, setHub] = useState<InterviewHubResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(0);

  // Typical Questions practice state
  const [tqCategory, setTqCategory] = useState<string>("ALL");
  const [activeTqId, setActiveTqId] = useState<string | null>(null);
  const [tqAnswer, setTqAnswer] = useState("");
  const [tqEvaluating, setTqEvaluating] = useState(false);
  const [tqEval, setTqEval] = useState<EvaluateInterviewAnswerResponseDTO | null>(null);
  const [showTqSample, setShowTqSample] = useState(false);

  // Active drill / guided session state
  const [phase, setPhase] = useState<ViewPhase>("hub");
  const [isQuickSession, setIsQuickSession] = useState(false);
  const [sessionQueue, setSessionQueue] = useState<InterviewActivityDTO[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionScores, setSessionScores] = useState<number[]>([]);

  // Per-activity interactive state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [orderedChunks, setOrderedChunks] = useState<number[]>([]);
  const [orderChecked, setOrderChecked] = useState<"idle" | "correct" | "incorrect">("idle");
  const [freeAnswer, setFreeAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [aiEval, setAiEval] = useState<EvaluateInterviewAnswerResponseDTO | null>(null);
  const [spokenResult, setSpokenResult] = useState<{ text: string; score: number } | null>(null);
  const [activityDone, setActivityDone] = useState(false);

  // Audio & Mic controls
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const draftBeforeMicRef = useRef("");
  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  // Save to Vault integration
  const [viewMode, setViewMode] = useViewMode("interview-activities-view-mode", "grid");
  const [savedVaultKeys, setSavedVaultKeys] = useState<Set<string>>(() => new Set());
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [vaultInitialValues, setVaultInitialValues] = useState<
    SaveToVaultInitialValues | undefined
  >(undefined);

  const loadHub = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchInterviewHub({
        roleFocus: roleFilter,
        category: categoryFilter,
        activityType: typeFilter,
      });
      setHub(data);
    } catch {
      toast.error("No se pudieron cargar las actividades de entrevista.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, categoryFilter, typeFilter]);

  useEffect(() => {
    setPage(0);
    loadHub();
  }, [loadHub]);

  useEffect(() => {
    fetchVaultItems({ size: 250 })
      .then((res) => {
        setSavedVaultKeys(new Set(res.content.map((i) => i.sourceText.trim().toLowerCase())));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const currentActivity = sessionQueue[currentIdx] ?? null;

  const shuffledWordBank = useMemo(() => {
    if (!currentActivity || currentActivity.activityType !== "WORD_ORDER") return [];
    return deterministicShuffle(currentActivity.wordBank, currentActivity.id);
  }, [currentActivity]);

  const filteredTypicalQuestions = useMemo(() => {
    if (tqCategory === "ALL") return TYPICAL_INTERVIEW_QUESTIONS;
    return TYPICAL_INTERVIEW_QUESTIONS.filter((q) => q.category === tqCategory);
  }, [tqCategory]);

  const totalPages = hub ? Math.ceil(hub.activities.length / PAGE_SIZE) : 0;
  const paginatedActivities = useMemo(() => {
    if (!hub) return [];
    const start = page * PAGE_SIZE;
    return hub.activities.slice(start, start + PAGE_SIZE);
  }, [hub, page]);

  const resetActivityState = () => {
    stopSpeaking();
    setPlayingKey(null);
    recognitionRef.current?.abort();
    setListening(false);
    setSelectedOption(null);
    setShowTranscript(false);
    setOrderedChunks([]);
    setOrderChecked("idle");
    setFreeAnswer("");
    setEvaluating(false);
    setAiEval(null);
    setSpokenResult(null);
    setActivityDone(false);
  };

  const toggleSpeak = (key: string, text: string, langCode = "en", rate = 1) => {
    if (playingKey === key) {
      stopSpeaking();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    speakText(text, langCode, rate, () => {
      setPlayingKey((cur) => (cur === key ? null : cur));
    });
  };

  const startSingleActivity = (act: InterviewActivityDTO) => {
    resetActivityState();
    const list = hub?.activities ?? [act];
    const startIdx = Math.max(
      0,
      list.findIndex((item) => item.id === act.id)
    );
    setIsQuickSession(false);
    setSessionQueue(list);
    setCurrentIdx(startIdx);
    setSessionScores([]);
    setPhase("drill");
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startQuickWorkout = () => {
    if (!hub || hub.activities.length === 0) return;
    // Prioritize uncompleted activities and mix activity types for variety
    const uncompleted = hub.activities.filter((a) => !a.completed);
    const pool = uncompleted.length >= 3 ? uncompleted : hub.activities;
    const picked: InterviewActivityDTO[] = [];
    const seenTypes = new Set<string>();

    for (const item of pool) {
      if (picked.length >= 5) break;
      if (!seenTypes.has(item.activityType)) {
        picked.push(item);
        seenTypes.add(item.activityType);
      }
    }
    for (const item of pool) {
      if (picked.length >= 5) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
      }
    }

    resetActivityState();
    setIsQuickSession(true);
    setSessionQueue(picked);
    setCurrentIdx(0);
    setSessionScores([]);
    setPhase("drill");
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const recordCompletion = async (slug: string, score: number, userAnswer?: string) => {
    setActivityDone(true);
    setSessionScores((prev) => [...prev, score]);
    try {
      await completeInterviewActivity(slug, { score, userAnswer });
    } catch {
      // non-blocking
    }
  };

  const handleNextOrFinish = () => {
    if (currentIdx + 1 < sessionQueue.length) {
      resetActivityState();
      setCurrentIdx((i) => i + 1);
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      resetActivityState();
      loadHub();
      setPhase(isQuickSession ? "summary" : "hub");
    }
  };

  const openSaveVocab = (vocab: InterviewVocabDTO, contextSentence?: string) => {
    setVaultInitialValues({
      itemType: vocab.expression.includes(" ") ? "EXPRESSION" : "WORD",
      sourceLanguageCode: currentActivity?.languageCode || "en",
      targetLanguageCode: currentActivity?.nativeLanguageCode || "es",
      sourceText: vocab.expression,
      translatedText: vocab.meaningEs,
      contextSentence: contextSentence || currentActivity?.sampleAnswer,
      studyEnabled: true,
    });
    setVaultModalOpen(true);
  };

  const handleSelectOption = (option: string) => {
    if (!currentActivity || selectedOption) return;
    setSelectedOption(option);
    const isCorrect = option === currentActivity.correctAnswer;
    const score = isCorrect ? 100 : 40;
    if (isCorrect) {
      toast.success("¡Correcto! Excelente respuesta de entrevista.");
      toggleSpeak("sample-1x", currentActivity.sampleAnswer, currentActivity.languageCode, 1);
    } else {
      toast("Revisa la respuesta recomendada abajo.");
    }
    recordCompletion(currentActivity.slug, score, option);
  };

  const handleCheckWordOrder = () => {
    if (!currentActivity) return;
    const built = orderedChunks
      .map((idx) => shuffledWordBank[idx])
      .join(" ")
      .trim();
    const expected = currentActivity.wordBank.join(" ").trim();
    const isCorrect = built.toLowerCase() === expected.toLowerCase();
    setOrderChecked(isCorrect ? "correct" : "incorrect");
    const score = isCorrect ? 100 : scorePronunciation(expected, built);
    if (isCorrect) {
      toast.success("¡Frase impecable!");
      toggleSpeak("sample-1x", currentActivity.sampleAnswer, currentActivity.languageCode, 1);
    }
    recordCompletion(currentActivity.slug, score, built);
  };

  const handleEvaluateFreeAnswer = async () => {
    if (!currentActivity || !freeAnswer.trim() || evaluating) return;
    stopSpeaking();
    setPlayingKey(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    setEvaluating(true);
    try {
      const res = await evaluateInterviewAnswer({
        promptEs: currentActivity.promptEs,
        userAnswer: freeAnswer.trim(),
        sampleAnswer: currentActivity.sampleAnswer,
        roleFocus: currentActivity.roleFocus,
        targetLanguage: currentActivity.languageCode,
        nativeLanguage: currentActivity.nativeLanguageCode,
      });
      setAiEval(res);
      recordCompletion(currentActivity.slug, res.score, freeAnswer.trim());
    } catch {
      toast.error("No se pudo evaluar tu respuesta con IA. Intenta de nuevo.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleMicForTranslate = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    setPlayingKey(null);
    recognitionRef.current?.abort();
    draftBeforeMicRef.current = freeAnswer.trim();
    setListening(true);

    const merge = (spoken: string) =>
      draftBeforeMicRef.current ? `${draftBeforeMicRef.current} ${spoken}`.trim() : spoken;

    recognitionRef.current = startSpeechRecognition({
      langCode: currentActivity?.languageCode || "en",
      onInterim: (live) => setFreeAnswer(merge(live)),
      onResult: (finalText) => setFreeAnswer(merge(finalText)),
      onError: (err) => {
        if (err !== "no-speech" && err !== "aborted") {
          toast.error("No se pudo usar el micrófono.");
        }
      },
      onEnd: () => setListening(false),
    });
  };

  const handleMicForSpeakingDrill = () => {
    if (!currentActivity) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    setPlayingKey(null);
    recognitionRef.current?.abort();
    setListening(true);

    recognitionRef.current = startSpeechRecognition({
      langCode: currentActivity.languageCode || "en",
      onInterim: (live) => {
        const liveScore = scorePronunciation(currentActivity.sampleAnswer, live);
        setSpokenResult({ text: live, score: liveScore });
      },
      onResult: (finalText) => {
        const finalScore = scorePronunciation(currentActivity.sampleAnswer, finalText);
        setSpokenResult({ text: finalText, score: finalScore });
        if (finalScore >= 70) {
          toast.success(`¡Excelente pronunciación! (${finalScore}%)`);
        } else {
          toast(`Coincidencia: ${finalScore}%. ¡Puedes intentarlo otra vez!`);
        }
        recordCompletion(currentActivity.slug, finalScore, finalText);
      },
      onError: (err) => {
        if (err !== "no-speech" && err !== "aborted") {
          toast.error("No se pudo usar el micrófono.");
        }
      },
      onEnd: () => setListening(false),
    });
  };

  const renderVocabChips = (vocabList: InterviewVocabDTO[], contextSentence?: string) => {
    if (!vocabList || vocabList.length === 0) return null;
    return (
      <div className="space-y-2 pt-3 border-t border-border/50">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--neo-ink-muted)]">
          Vocabulario clave para guardar en tu Bóveda
        </p>
        <div className="flex flex-wrap gap-2">
          {vocabList.map((v) => {
            const isSaved = savedVaultKeys.has(v.expression.trim().toLowerCase());
            return (
              <button
                key={v.expression}
                type="button"
                disabled={isSaved}
                onClick={() => openSaveVocab(v, contextSentence)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  isSaved
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-[var(--neo-accent)]/35 bg-[var(--neo-accent)]/5 text-[var(--neo-ink)] hover:bg-[var(--neo-accent)]/12"
                }`}
              >
                {isSaved ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5 text-[var(--neo-accent)] shrink-0" />
                )}
                <span className="font-bold">{v.expression}</span>
                <span className="text-[var(--neo-ink-muted)]">· {v.meaningEs}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // ==================== SUMMARY PHASE ====================
  if (phase === "summary") {
    const avg =
      sessionScores.length > 0
        ? Math.round(sessionScores.reduce((a, b) => a + b, 0) / sessionScores.length)
        : 0;
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="neo-raised w-full max-w-md rounded-3xl p-8 text-center space-y-5">
          <div className="h-16 w-16 mx-auto rounded-2xl bg-emerald-500/15 flex items-center justify-center text-emerald-500">
            <Trophy className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-[var(--neo-ink)]">
              ¡Entrenamiento completado!
            </h2>
            <p className="text-sm text-[var(--neo-ink-muted)] mt-1">
              Cada sesión suma vocabulario y seguridad real para tu próxima entrevista.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl border border-border/60">
              <p className="text-2xl font-extrabold text-[var(--neo-ink)]">{sessionQueue.length}</p>
              <p className="text-xs text-[var(--neo-ink-muted)]">Actividades</p>
            </div>
            <div className="p-3.5 rounded-2xl border border-border/60">
              <p className="text-2xl font-extrabold text-emerald-500">{avg}%</p>
              <p className="text-xs text-[var(--neo-ink-muted)]">Puntaje promedio</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setPhase("hub")}>
              Volver al panel
            </Button>
            <Button className="rounded-xl gap-1.5" onClick={startQuickWorkout}>
              <Play className="h-4 w-4 fill-current" /> Otra ronda
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== DRILL RUNNER PHASE ====================
  if (phase === "drill" && currentActivity) {
    const progressPct = Math.round(((currentIdx + 1) / Math.max(1, sessionQueue.length)) * 100);
    const typeMeta = ACTIVITY_TYPE_META[currentActivity.activityType] || {
      label: currentActivity.activityType,
      shortLabel: currentActivity.activityType,
      icon: Sparkles,
    };
    const TypeIcon = typeMeta.icon;

    return (
      <div className="max-w-2xl mx-auto space-y-5 pb-10">
        {/* Top Progress Header */}
        <div className="neo-raised rounded-2xl p-3.5 sm:p-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              resetActivityState();
              loadHub();
              setPhase("hub");
            }}
            aria-label="Salir de la actividad"
            className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--neo-ink-muted)]">
              <span className="flex items-center gap-1.5">
                <TypeIcon className="h-3.5 w-3.5 text-[var(--neo-accent)]" />
                {typeMeta.label} · {currentActivity.level}
              </span>
              <span>
                {currentIdx + 1} / {sessionQueue.length}
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Activity Card */}
        <div className="neo-raised rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  ROLE_BADGE[currentActivity.roleFocus] || ROLE_BADGE.GENERAL
                }`}
              >
                {currentActivity.roleFocus}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)]">
                {CATEGORY_META[currentActivity.category]?.label || currentActivity.category}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--neo-ink)]">
              {currentActivity.title}
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--neo-ink-muted)] leading-relaxed">
              {currentActivity.promptEs}
            </p>
          </div>

          {/* 1. TRANSLATE_BUILD ("¿Cómo lo dirías?") */}
          {currentActivity.activityType === "TRANSLATE_BUILD" && (
            <div className="space-y-4">
              {listening && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                    Micrófono encendido — habla en inglés...
                  </span>
                  <button
                    type="button"
                    onClick={handleMicForTranslate}
                    className="underline font-bold"
                  >
                    Detener
                  </button>
                </div>
              )}

              <textarea
                rows={3}
                value={freeAnswer}
                onChange={(e) => setFreeAnswer(e.target.value)}
                placeholder="Escribe o dicta cómo lo dirías en inglés..."
                disabled={evaluating}
                className="w-full rounded-2xl border border-border/70 bg-black/[0.02] dark:bg-white/[0.03] px-4 py-3 text-base text-[var(--neo-ink)] placeholder:text-[var(--neo-ink-muted)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--neo-accent)]/40 resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {micSupported ? (
                  <Button
                    type="button"
                    variant={listening ? "destructive" : "outline"}
                    onClick={handleMicForTranslate}
                    className={`rounded-xl gap-2 ${listening ? "animate-pulse" : ""}`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listening ? "Detener micrófono" : "Responder hablando"}
                  </Button>
                ) : (
                  <div />
                )}

                <Button
                  type="button"
                  disabled={!freeAnswer.trim() || evaluating}
                  onClick={handleEvaluateFreeAnswer}
                  className="rounded-xl gap-2 px-6"
                >
                  {evaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Evaluando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Evaluar con IA
                    </>
                  )}
                </Button>
              </div>

              {aiEval && (
                <div className="rounded-2xl p-4 sm:p-5 bg-[var(--neo-accent)]/[0.06] border border-[var(--neo-accent)]/30 space-y-3 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-extrabold text-base text-[var(--neo-ink)]">
                      {aiEval.verdict}
                    </p>
                    <span
                      className={`text-sm font-extrabold px-3 py-1 rounded-full ${
                        aiEval.score >= 75
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {aiEval.score}/100
                    </span>
                  </div>

                  {aiEval.feedback && (
                    <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
                      {aiEval.feedback}
                    </p>
                  )}

                  <div className="rounded-xl p-3.5 bg-background/70 border border-border/50 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--neo-accent)]">
                        Versión nativa recomendada
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleSpeak(
                              "improved-1x",
                              aiEval.improvedAnswer,
                              currentActivity.languageCode,
                              1
                            )
                          }
                          className="text-xs font-semibold text-[var(--neo-accent)] flex items-center gap-1"
                        >
                          {playingKey === "improved-1x" ? (
                            <Square className="h-3 w-3 fill-current" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" />
                          )}
                          {playingKey === "improved-1x" ? "Pausar" : "1x"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleSpeak(
                              "improved-slow",
                              aiEval.improvedAnswer,
                              currentActivity.languageCode,
                              0.75
                            )
                          }
                          className="text-xs font-semibold text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)]"
                        >
                          {playingKey === "improved-slow" ? "Pausar" : "0.75x"}
                        </button>
                      </div>
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-[var(--neo-ink)]">
                      {aiEval.improvedAnswer}
                    </p>
                  </div>

                  {renderVocabChips(
                    aiEval.keyVocab.length > 0 ? aiEval.keyVocab : currentActivity.keyVocab,
                    aiEval.improvedAnswer
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. FILL_BLANK */}
          {currentActivity.activityType === "FILL_BLANK" && (
            <div className="space-y-4">
              <div className="rounded-2xl p-4 sm:p-5 bg-black/[0.03] dark:bg-white/[0.04] border border-border/50">
                <p className="text-base sm:text-lg font-semibold text-[var(--neo-ink)] leading-relaxed">
                  {selectedOption && currentActivity.promptTarget
                    ? currentActivity.promptTarget.replace("_____", `[ ${selectedOption} ]`)
                    : currentActivity.promptTarget}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentActivity.options.map((opt) => {
                  const isChosen = selectedOption === opt;
                  const isCorrect = opt === currentActivity.correctAnswer;
                  let style =
                    "border-border/60 bg-black/[0.02] dark:bg-white/[0.02] hover:border-[var(--neo-accent)]";
                  if (selectedOption) {
                    if (isCorrect) {
                      style =
                        "border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
                    } else if (isChosen) {
                      style = "border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300";
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={!!selectedOption}
                      onClick={() => handleSelectOption(opt)}
                      className={`px-4 py-3 rounded-xl border text-sm font-bold text-left flex items-center justify-between gap-2 transition-all ${style}`}
                    >
                      <span>{opt}</span>
                      {selectedOption && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {selectedOption && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. LISTENING_RESPONSE */}
          {currentActivity.activityType === "LISTENING_RESPONSE" && (
            <div className="space-y-4">
              <div className="rounded-2xl p-4 sm:p-5 bg-black/[0.03] dark:bg-white/[0.04] border border-border/50 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      toggleSpeak(
                        "q-1x",
                        currentActivity.promptTarget || "",
                        currentActivity.languageCode,
                        1
                      )
                    }
                    className="rounded-xl gap-1.5"
                  >
                    {playingKey === "q-1x" ? (
                      <Square className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Headphones className="h-4 w-4" />
                    )}
                    {playingKey === "q-1x" ? "Pausar" : "Escuchar pregunta (1x)"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleSpeak(
                        "q-slow",
                        currentActivity.promptTarget || "",
                        currentActivity.languageCode,
                        0.75
                      )
                    }
                    className="rounded-xl"
                  >
                    {playingKey === "q-slow" ? "Pausar" : "Despacio (0.75x)"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="rounded-xl gap-1.5 text-xs ml-auto"
                  >
                    {showTranscript ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    {showTranscript ? "Ocultar texto" : "Ver transcripción"}
                  </Button>
                </div>

                {showTranscript && currentActivity.promptTarget && (
                  <p className="text-sm font-semibold text-[var(--neo-ink)] pt-2 border-t border-border/40">
                    &ldquo;{currentActivity.promptTarget}&rdquo;
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                {currentActivity.options.map((opt) => {
                  const isChosen = selectedOption === opt;
                  const isCorrect = opt === currentActivity.correctAnswer;
                  let style =
                    "border-border/60 bg-black/[0.02] dark:bg-white/[0.02] hover:border-[var(--neo-accent)]";
                  if (selectedOption) {
                    if (isCorrect) {
                      style =
                        "border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
                    } else if (isChosen) {
                      style = "border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300";
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={!!selectedOption}
                      onClick={() => handleSelectOption(opt)}
                      className={`w-full px-4 py-3.5 rounded-xl border text-sm font-medium text-left flex items-start justify-between gap-2 transition-all ${style}`}
                    >
                      <span>{opt}</span>
                      {selectedOption && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      {selectedOption && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. WORD_ORDER (Duolingo Sentence Builder) */}
          {currentActivity.activityType === "WORD_ORDER" && (
            <div className="space-y-4">
              {currentActivity.promptTarget && (
                <p className="text-sm font-semibold text-[var(--neo-ink)] italic">
                  &ldquo;{currentActivity.promptTarget}&rdquo;
                </p>
              )}

              {/* Answer tray */}
              <div className="min-h-[68px] rounded-2xl p-3.5 border-2 border-dashed border-border/70 bg-black/[0.02] dark:bg-white/[0.02] flex flex-wrap gap-2 items-center">
                {orderedChunks.length === 0 ? (
                  <span className="text-xs text-[var(--neo-ink-muted)]">
                    Toca los bloques de abajo en orden para construir la frase...
                  </span>
                ) : (
                  orderedChunks.map((bankIdx) => (
                    <button
                      key={bankIdx}
                      type="button"
                      disabled={orderChecked !== "idle"}
                      onClick={() => setOrderedChunks((prev) => prev.filter((i) => i !== bankIdx))}
                      className="px-3 py-1.5 rounded-xl bg-[var(--neo-accent)] text-white text-sm font-semibold shadow-sm hover:opacity-90"
                    >
                      {shuffledWordBank[bankIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Word bank */}
              <div className="flex flex-wrap gap-2">
                {shuffledWordBank.map((chunk, idx) => {
                  const used = orderedChunks.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={used || orderChecked !== "idle"}
                      onClick={() => setOrderedChunks((prev) => [...prev, idx])}
                      className={`px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all ${
                        used
                          ? "opacity-25 border-border/40"
                          : "neo-raised border-border/60 text-[var(--neo-ink)] hover:border-[var(--neo-accent)]"
                      }`}
                    >
                      {chunk}
                    </button>
                  );
                })}
              </div>

              {orderChecked === "idle" && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={orderedChunks.length === 0}
                    onClick={() => setOrderedChunks([])}
                    className="rounded-xl gap-1 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Limpiar
                  </Button>
                  <Button
                    type="button"
                    disabled={orderedChunks.length !== shuffledWordBank.length}
                    onClick={handleCheckWordOrder}
                    className="rounded-xl px-6"
                  >
                    Comprobar
                  </Button>
                </div>
              )}

              {orderChecked !== "idle" && (
                <div
                  className={`px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 ${
                    orderChecked === "correct"
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {orderChecked === "correct" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {orderChecked === "correct"
                      ? "¡Excelente orden! Suena súper natural."
                      : `Orden recomendado: "${currentActivity.sampleAnswer}"`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 5. SPEAKING_DRILL */}
          {currentActivity.activityType === "SPEAKING_DRILL" && (
            <div className="space-y-4">
              <div className="rounded-2xl p-4 sm:p-5 bg-black/[0.03] dark:bg-white/[0.04] border border-border/50 space-y-2">
                <p className="text-base sm:text-lg font-bold text-[var(--neo-ink)] leading-relaxed">
                  &ldquo;{currentActivity.sampleAnswer}&rdquo;
                </p>
                {currentActivity.sampleAnswerEs && (
                  <p className="text-xs sm:text-sm italic text-[var(--neo-ink-muted)]">
                    {currentActivity.sampleAnswerEs}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleSpeak(
                        "sp-1x",
                        currentActivity.sampleAnswer,
                        currentActivity.languageCode,
                        1
                      )
                    }
                    className="rounded-xl gap-1.5"
                  >
                    {playingKey === "sp-1x" ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                    {playingKey === "sp-1x" ? "Pausar" : "Escuchar modelo (1x)"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      toggleSpeak(
                        "sp-slow",
                        currentActivity.sampleAnswer,
                        currentActivity.languageCode,
                        0.75
                      )
                    }
                    className="rounded-xl text-xs"
                  >
                    {playingKey === "sp-slow" ? "Pausar" : "0.75x"}
                  </Button>
                </div>
              </div>

              {listening && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                    Escuchando... lee la frase en voz alta
                  </span>
                  <button
                    type="button"
                    onClick={handleMicForSpeakingDrill}
                    className="underline font-bold"
                  >
                    Detener
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {micSupported ? (
                  <Button
                    type="button"
                    size="lg"
                    variant={listening ? "destructive" : "default"}
                    onClick={handleMicForSpeakingDrill}
                    className={`rounded-2xl gap-2 px-6 ${listening ? "animate-pulse" : ""}`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listening ? "Grabando... (Detener)" : "Hablar ahora"}
                  </Button>
                ) : (
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Tu navegador no soporta reconocimiento de voz. Practica en voz alta y marca como
                    completada.
                  </p>
                )}

                {!activityDone && !micSupported && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => recordCompletion(currentActivity.slug, 100)}
                    className="rounded-xl"
                  >
                    Marcar practicada
                  </Button>
                )}
              </div>

              {spokenResult && (
                <div
                  className={`px-4 py-3 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
                    spokenResult.score >= 70
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  <span>Dijiste: &ldquo;{spokenResult.text}&rdquo;</span>
                  <span className="font-extrabold shrink-0">{spokenResult.score}%</span>
                </div>
              )}
            </div>
          )}

          {/* Post-completion Tip + Model Answer + Key Vocab (for non-AI drills) */}
          {activityDone && currentActivity.activityType !== "TRANSLATE_BUILD" && (
            <div className="space-y-3 pt-2 animate-in fade-in duration-300">
              {currentActivity.sampleAnswerEs && (
                <div className="rounded-2xl p-3.5 bg-black/[0.02] dark:bg-white/[0.03] border border-border/40 text-xs sm:text-sm space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--neo-ink)]">
                      {currentActivity.sampleAnswer}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        toggleSpeak(
                          "sample-1x",
                          currentActivity.sampleAnswer,
                          currentActivity.languageCode,
                          1
                        )
                      }
                      className="text-[var(--neo-accent)] shrink-0"
                      aria-label="Escuchar respuesta modelo"
                    >
                      {playingKey === "sample-1x" ? (
                        <Square className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="italic text-[var(--neo-ink-muted)]">
                    {currentActivity.sampleAnswerEs}
                  </p>
                </div>
              )}

              {currentActivity.tipEs && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                  <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{currentActivity.tipEs}</span>
                </div>
              )}

              {renderVocabChips(currentActivity.keyVocab, currentActivity.sampleAnswer)}
            </div>
          )}

          {activityDone &&
            currentActivity.activityType === "TRANSLATE_BUILD" &&
            currentActivity.tipEs && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <Lightbulb className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{currentActivity.tipEs}</span>
              </div>
            )}

          {activityDone && (
            <div className="flex justify-end pt-2">
              <Button type="button" onClick={handleNextOrFinish} className="rounded-xl gap-2 px-6">
                {currentIdx + 1 < sessionQueue.length
                  ? "Siguiente"
                  : isQuickSession
                    ? "Ver resumen"
                    : "Volver al panel"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        <SaveToVaultModal
          open={vaultModalOpen}
          onClose={() => setVaultModalOpen(false)}
          initialValues={vaultInitialValues}
          onSaved={(item) => {
            setSavedVaultKeys((prev) => {
              const next = new Set(prev);
              next.add(item.sourceText.trim().toLowerCase());
              return next;
            });
          }}
        />
      </div>
    );
  }

  const handleEvaluateTypicalQuestion = async (q: TypicalInterviewQuestion) => {
    if (!tqAnswer.trim() || tqEvaluating) return;
    stopSpeaking();
    setPlayingKey(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    setTqEvaluating(true);
    try {
      const res = await evaluateInterviewAnswer({
        promptEs: `Interview question: "${q.questionEn}" (${q.questionEs})`,
        userAnswer: tqAnswer.trim(),
        sampleAnswer: q.sampleAnswer,
        roleFocus: q.roleFocus,
        targetLanguage: "en",
        nativeLanguage: "es",
      });
      setTqEval(res);
    } catch {
      toast.error("No se pudo evaluar tu respuesta con IA.");
    } finally {
      setTqEvaluating(false);
    }
  };

  const handleMicForTypicalQuestion = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    setPlayingKey(null);
    recognitionRef.current?.abort();
    draftBeforeMicRef.current = tqAnswer.trim();
    setListening(true);

    const merge = (spoken: string) =>
      draftBeforeMicRef.current ? `${draftBeforeMicRef.current} ${spoken}`.trim() : spoken;

    recognitionRef.current = startSpeechRecognition({
      langCode: "en",
      onInterim: (live) => setTqAnswer(merge(live)),
      onResult: (finalText) => setTqAnswer(merge(finalText)),
      onError: (err) => {
        if (err !== "no-speech" && err !== "aborted") {
          toast.error("No se pudo usar el micrófono.");
        }
      },
      onEnd: () => setListening(false),
    });
  };

  // ==================== HUB PHASE ====================
  const overallPct = hub
    ? Math.min(100, Math.round((hub.completedActivities / Math.max(1, hub.totalActivities)) * 100))
    : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Hero Readiness Banner */}
      <div className="neo-raised rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5 flex-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--neo-accent)]">
            <Briefcase className="h-4 w-4" /> Interview Prep · Software Dev
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            Domina tus entrevistas técnicas y personales en inglés
          </h1>
          <p className="text-sm text-[var(--neo-ink-muted)] max-w-2xl">
            Construye vocabulario real practicando cómo expresar tus ideas, rellenando huecos,
            escuchando preguntas reales, armando frases y entrenando tu pronunciación.
          </p>

          {hub && (
            <div className="pt-2 max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[var(--neo-ink)]">
                  Progreso general: {hub.completedActivities}/{hub.totalActivities} actividades
                </span>
                <span className="text-[var(--neo-accent)]">{overallPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
          <Button
            size="lg"
            disabled={!hub || hub.activities.length === 0}
            onClick={startQuickWorkout}
            className="rounded-2xl px-6 h-12 gap-2 font-bold shadow-md"
          >
            <Play className="h-4 w-4 fill-current" />
            Sesión rápida (5 actividades)
          </Button>
          {hub && hub.averageScore > 0 && (
            <p className="text-xs text-center text-[var(--neo-ink-muted)]">
              Puntaje promedio:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {hub.averageScore}%
              </strong>
            </p>
          )}
        </div>
      </div>

      {/* Hub Section Switcher: Drills vs Typical Questions Bank */}
      <div className="neo-inset-sm p-1 rounded-2xl grid grid-cols-2 sm:inline-flex gap-1">
        <button
          type="button"
          onClick={() => setHubSection("activities")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            hubSection === "activities"
              ? "neo-btn-primary text-white shadow-sm"
              : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
          }`}
        >
          Actividades y Drills ({hub?.totalActivities ?? 60})
        </button>
        <button
          type="button"
          onClick={() => setHubSection("typical-questions")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
            hubSection === "typical-questions"
              ? "neo-btn-primary text-white shadow-sm"
              : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
          }`}
        >
          Preguntas Típicas ({TYPICAL_INTERVIEW_QUESTIONS.length})
        </button>
      </div>

      {/* SECTION B: TYPICAL INTERVIEW QUESTIONS BANK */}
      {hubSection === "typical-questions" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            {["ALL", "PERSONAL", "BEHAVIORAL", "SITUATIONAL", "TECHNICAL"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTqCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  tqCategory === cat
                    ? "bg-[var(--neo-accent)] text-white shadow-sm"
                    : "neo-raised text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                }`}
              >
                {cat === "ALL" ? "Todas (20)" : CATEGORY_META[cat]?.label || cat}
              </button>
            ))}
          </div>

          <div className="space-y-3.5">
            {filteredTypicalQuestions.map((q) => {
              const isOpen = activeTqId === q.id;
              const qKey1x = `tq-${q.id}-1x`;
              const qKeySlow = `tq-${q.id}-slow`;
              return (
                <div key={q.id} className="neo-raised rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            ROLE_BADGE[q.roleFocus] || ROLE_BADGE.GENERAL
                          }`}
                        >
                          {q.roleFocus}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)]">
                          {CATEGORY_META[q.category]?.label || q.category}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[var(--neo-ink)] leading-snug">
                        “{q.questionEn}”
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
                        {q.questionEs}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => toggleSpeak(qKey1x, q.questionEn, "en", 1)}
                        className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                          playingKey === qKey1x
                            ? "bg-[var(--neo-accent)] text-white"
                            : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink)]"
                        }`}
                      >
                        {playingKey === qKey1x ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        {playingKey === qKey1x ? "Pausar" : "1x"}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSpeak(qKeySlow, q.questionEn, "en", 0.75)}
                        className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)]"
                      >
                        {playingKey === qKeySlow ? "Pausar" : "0.75x"}
                      </button>
                      <Button
                        type="button"
                        size="sm"
                        variant={isOpen ? "secondary" : "default"}
                        onClick={() => {
                          if (isOpen) {
                            setActiveTqId(null);
                          } else {
                            setActiveTqId(q.id);
                            setTqAnswer("");
                            setTqEval(null);
                            setShowTqSample(false);
                          }
                        }}
                        className="rounded-xl h-8 text-xs"
                      >
                        {isOpen ? "Cerrar" : "Practicar"}
                      </Button>
                    </div>
                  </div>

                  <div className="px-3 py-2 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                    <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Qué buscan:</strong> {q.whatTheyLookFor}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="pt-2 border-t border-border/50 space-y-3.5 animate-in fade-in duration-200">
                      {listening && (
                        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                          <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                            Micrófono encendido — responde en inglés...
                          </span>
                          <button
                            type="button"
                            onClick={handleMicForTypicalQuestion}
                            className="underline font-bold"
                          >
                            Detener
                          </button>
                        </div>
                      )}

                      <textarea
                        rows={3}
                        value={tqAnswer}
                        onChange={(e) => setTqAnswer(e.target.value)}
                        placeholder="Escribe o dicta tu respuesta en inglés para esta pregunta..."
                        disabled={tqEvaluating}
                        className="w-full rounded-2xl border border-border/70 bg-black/[0.02] dark:bg-white/[0.03] px-4 py-3 text-base sm:text-sm text-[var(--neo-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--neo-accent)]/40 resize-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {micSupported && (
                            <Button
                              type="button"
                              size="sm"
                              variant={listening ? "destructive" : "outline"}
                              onClick={handleMicForTypicalQuestion}
                              className={`rounded-xl gap-1.5 ${listening ? "animate-pulse" : ""}`}
                            >
                              {listening ? (
                                <MicOff className="h-3.5 w-3.5" />
                              ) : (
                                <Mic className="h-3.5 w-3.5" />
                              )}
                              {listening ? "Detener" : "Hablar"}
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setShowTqSample((v) => !v)}
                            className="rounded-xl gap-1.5 text-xs"
                          >
                            {showTqSample ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                            {showTqSample ? "Ocultar ejemplo" : "Ver ejemplo"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              navigate(
                                `/roleplay?scenario=interview&context=${encodeURIComponent(
                                  `Practice answering this interview question (${q.roleFocus}): "${q.questionEn}"`
                                )}`
                              )
                            }
                            className="rounded-xl gap-1.5 text-xs border-[var(--neo-accent)]/40 text-[var(--neo-accent)]"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Simular en Roleplay IA
                          </Button>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          disabled={!tqAnswer.trim() || tqEvaluating}
                          onClick={() => handleEvaluateTypicalQuestion(q)}
                          className="rounded-xl gap-1.5 px-4"
                        >
                          {tqEvaluating ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Evaluando...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" />
                              Evaluar con IA
                            </>
                          )}
                        </Button>
                      </div>

                      {showTqSample && (
                        <div className="rounded-xl p-3.5 bg-black/[0.03] dark:bg-white/[0.04] border border-border/50 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--neo-accent)]">
                              Respuesta modelo
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                toggleSpeak(`tq-sample-${q.id}`, q.sampleAnswer, "en", 1)
                              }
                              className="text-xs font-semibold text-[var(--neo-accent)] flex items-center gap-1"
                            >
                              {playingKey === `tq-sample-${q.id}` ? (
                                <Square className="h-3 w-3 fill-current" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                              {playingKey === `tq-sample-${q.id}` ? "Pausar" : "Escuchar"}
                            </button>
                          </div>
                          <p className="text-sm text-[var(--neo-ink)] leading-relaxed">
                            {q.sampleAnswer}
                          </p>
                        </div>
                      )}

                      {tqEval && (
                        <div className="rounded-2xl p-4 bg-[var(--neo-accent)]/[0.06] border border-[var(--neo-accent)]/30 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-extrabold text-sm text-[var(--neo-ink)]">
                              {tqEval.verdict}
                            </p>
                            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                              {tqEval.score}/100
                            </span>
                          </div>
                          {tqEval.feedback && (
                            <p className="text-xs text-[var(--neo-ink-muted)]">{tqEval.feedback}</p>
                          )}
                          <p className="text-sm font-semibold text-[var(--neo-ink)] bg-background/70 p-3 rounded-xl border border-border/40">
                            {tqEval.improvedAnswer}
                          </p>
                          {renderVocabChips(tqEval.keyVocab, tqEval.improvedAnswer)}
                        </div>
                      )}

                      {renderVocabChips(q.starterPhrases, q.sampleAnswer)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION A: INTERACTIVE ACTIVITIES & DRILLS */}
      {hubSection === "activities" && (
        <>
          {/* Skill / Category Progress Cards */}
          {hub && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {hub.progressByCategory.map((cat) => {
                const meta = CATEGORY_META[cat.category] || {
                  label: cat.category,
                  subtitle: "",
                  icon: Briefcase,
                  accent: "bg-black/10 text-[var(--neo-ink)]",
                };
                const Icon = meta.icon;
                const pct = Math.round((cat.completed / Math.max(1, cat.total)) * 100);
                const active = categoryFilter === cat.category;

                return (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() =>
                      setCategoryFilter((prev) => (prev === cat.category ? "ALL" : cat.category))
                    }
                    className={`neo-raised rounded-2xl p-4 text-left space-y-2.5 transition-all border ${
                      active
                        ? "border-[var(--neo-accent)] ring-1 ring-[var(--neo-accent)]/30"
                        : "border-transparent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`h-9 w-9 rounded-xl flex items-center justify-center ${meta.accent}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-extrabold text-[var(--neo-ink)]">
                        {cat.completed}/{cat.total}
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[var(--neo-ink)]">{meta.label}</p>
                      <p className="text-[11px] text-[var(--neo-ink-muted)]">{meta.subtitle}</p>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[var(--neo-accent)] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Role & Activity Type Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              {ROLE_FILTERS.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => setRoleFilter(rf.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    roleFilter === rf.id
                      ? "bg-[var(--neo-accent)] text-white shadow-sm"
                      : "neo-raised text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
                <button
                  type="button"
                  onClick={() => setTypeFilter("ALL")}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    typeFilter === "ALL"
                      ? "neo-inset-sm text-[var(--neo-accent)]"
                      : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                  }`}
                >
                  Todas
                </button>
                {Object.entries(ACTIVITY_TYPE_META).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTypeFilter(key)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      typeFilter === key
                        ? "neo-inset-sm text-[var(--neo-accent)]"
                        : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                    }`}
                  >
                    {meta.shortLabel}
                  </button>
                ))}
              </div>
              <ViewModeToggle value={viewMode} onChange={setViewMode} />
            </div>
          </div>

          {/* Activities Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="neo-raised rounded-2xl p-5 h-44 animate-pulse" />
              ))}
            </div>
          ) : !hub || hub.activities.length === 0 ? (
            <div className="neo-raised rounded-3xl p-10 text-center space-y-2">
              <p className="text-base font-bold text-[var(--neo-ink)]">
                No hay actividades con esa combinación de filtros.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => {
                  setRoleFilter("ALL");
                  setCategoryFilter("ALL");
                  setTypeFilter("ALL");
                }}
              >
                Limpiar filtros
              </Button>
            </div>
          ) : (
            <>
              {viewMode === "list" ? (
                <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
                  {paginatedActivities.map((act) => {
                    const typeMeta = ACTIVITY_TYPE_META[act.activityType] || {
                      label: act.activityType,
                      shortLabel: act.activityType,
                      icon: Sparkles,
                    };
                    const TypeIcon = typeMeta.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => startSingleActivity(act)}
                        className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors group"
                      >
                        <span className="h-9 w-9 rounded-xl bg-[var(--neo-accent)]/10 text-[var(--neo-accent)] flex items-center justify-center shrink-0">
                          <TypeIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-[var(--neo-ink)] truncate">
                              {act.title}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                ROLE_BADGE[act.roleFocus] || ROLE_BADGE.GENERAL
                              }`}
                            >
                              {act.roleFocus}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)] shrink-0">
                              {act.level}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--neo-ink-muted)] truncate mt-0.5">
                            {act.promptEs}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {act.completed && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {act.bestScore}%
                            </span>
                          )}
                          <span className="hidden sm:inline text-xs font-semibold text-[var(--neo-accent)]">
                            {act.completed ? "Repasar" : "Entrenar"}
                          </span>
                          <ChevronRight className="h-4 w-4 text-[var(--neo-ink-muted)]/60 group-hover:text-[var(--neo-accent)]" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {paginatedActivities.map((act) => {
                    const typeMeta = ACTIVITY_TYPE_META[act.activityType] || {
                      label: act.activityType,
                      shortLabel: act.activityType,
                      icon: Sparkles,
                    };
                    const TypeIcon = typeMeta.icon;

                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => startSingleActivity(act)}
                        className={`neo-raised rounded-2xl p-5 text-left hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3 border ${
                          act.completed ? "border-emerald-500/35" : "border-transparent"
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  ROLE_BADGE[act.roleFocus] || ROLE_BADGE.GENERAL
                                }`}
                              >
                                {act.roleFocus}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)]">
                                {CATEGORY_META[act.category]?.label || act.category}
                              </span>
                              <span className="text-[10px] font-bold text-[var(--neo-ink-muted)]">
                                {act.level}
                              </span>
                            </div>

                            {act.completed && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {act.bestScore}%
                              </span>
                            )}
                          </div>

                          <h3 className="font-bold text-base text-[var(--neo-ink)] leading-snug">
                            {act.title}
                          </h3>
                          <p className="text-xs text-[var(--neo-ink-muted)] line-clamp-2">
                            {act.promptEs}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-border/40">
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--neo-accent)]">
                            <TypeIcon className="h-3.5 w-3.5" />
                            {typeMeta.label}
                          </span>
                          <span className="text-[var(--neo-ink-muted)] font-medium">
                            {act.completed ? "Repasar →" : "Entrenar →"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Mostrando{" "}
                    <span className="font-semibold text-[var(--neo-ink)]">
                      {page * PAGE_SIZE + 1}–
                      {Math.min((page + 1) * PAGE_SIZE, hub.activities.length)}
                    </span>{" "}
                    de{" "}
                    <span className="font-semibold text-[var(--neo-ink)]">
                      {hub.activities.length}
                    </span>{" "}
                    actividades
                  </p>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page <= 0}
                      onClick={() => {
                        setPage((p) => Math.max(0, p - 1));
                        document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="h-9 px-3 rounded-xl gap-1 text-xs"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>
                    <span className="text-xs font-semibold text-[var(--neo-ink)] px-2 tabular-nums">
                      {page + 1} / {totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page + 1 >= totalPages}
                      onClick={() => {
                        setPage((p) => p + 1);
                        document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="h-9 px-3 rounded-xl gap-1 text-xs"
                    >
                      Siguiente
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      <SaveToVaultModal
        open={vaultModalOpen}
        onClose={() => setVaultModalOpen(false)}
        initialValues={vaultInitialValues}
        onSaved={(item) => {
          setSavedVaultKeys((prev) => {
            const next = new Set(prev);
            next.add(item.sourceText.trim().toLowerCase());
            return next;
          });
        }}
      />
    </div>
  );
};

export default InterviewPrepPage;
