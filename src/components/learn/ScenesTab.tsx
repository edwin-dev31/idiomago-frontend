import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { SaveToVaultInitialValues } from "@/components/vault/SaveToVaultModal";
import {
  fetchScenes,
  LearningSceneDTO,
  SceneHighlightDTO,
  SceneLineDTO,
} from "@/lib/api/scenesApi";
import { incrementChallenge } from "@/lib/api/challengesApi";
import { speakText, stopSpeaking } from "@/lib/audio/speech";
import {
  BrowserSpeechRecognition,
  isSpeechRecognitionSupported,
  scorePronunciation,
  startSpeechRecognition,
} from "@/lib/audio/speechRecognition";

interface ScenesTabProps {
  onSaveToVault: (initialValues: SaveToVaultInitialValues) => void;
  initialSceneSlug?: string | null;
  onInitialSceneConsumed?: () => void;
  savedVaultKeys?: Set<string>;
}

const LEVELS = ["ALL", "A2", "B1", "B2"] as const;

const LEVEL_BADGE: Record<string, string> = {
  A2: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  B1: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  B2: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
};

const SPEAKER_COLORS = [
  "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
];

function renderHighlightedText(
  text: string,
  highlights: SceneHighlightDTO[],
  onSelect: (hl: SceneHighlightDTO) => void,
  selectedHighlightText?: string
): React.ReactNode {
  if (!highlights || highlights.length === 0) return text;

  const escaped = highlights
    .map((h) => h.text.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const matched = highlights.find((h) => h.text.toLowerCase() === part.toLowerCase());
    if (!matched) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    const isSelected =
      selectedHighlightText && selectedHighlightText.toLowerCase() === matched.text.toLowerCase();
    return (
      <button
        key={idx}
        type="button"
        onClick={() => onSelect(matched)}
        className={`inline px-1.5 py-0.5 mx-0.5 rounded-lg font-semibold underline decoration-dotted underline-offset-4 transition-all cursor-pointer ${
          isSelected
            ? "bg-[var(--neo-accent)] text-white no-underline shadow-sm"
            : "bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/22"
        }`}
      >
        {part}
      </button>
    );
  });
}

export const ScenesTab: React.FC<ScenesTabProps> = ({
  onSaveToVault,
  initialSceneSlug,
  onInitialSceneConsumed,
  savedVaultKeys,
}) => {
  const [scenes, setScenes] = useState<LearningSceneDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [levelFilter, setLevelFilter] = useState<(typeof LEVELS)[number]>("ALL");
  const [viewMode, setViewMode] = useViewMode("learn-scenes-view-mode", "grid");
  const [selectedScene, setSelectedScene] = useState<LearningSceneDTO | null>(null);

  // Duolingo-style progressive story state
  const [revealedCount, setRevealedCount] = useState(1);
  const [showTranslations, setShowTranslations] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState<{
    lineIdx: number;
    highlight: SceneHighlightDTO;
    line: SceneLineDTO;
  } | null>(null);

  // Quick comprehension check at end of scene
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [completedSlugs, setCompletedSlugs] = useState<Record<string, boolean>>({});
  const [completing, setCompleting] = useState(false);

  // Audio play/stop state
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  // Inline pronunciation check state
  const [listeningLineIdx, setListeningLineIdx] = useState<number | null>(null);
  const [lineScores, setLineScores] = useState<Record<number, { score: number; spoken: string }>>(
    {}
  );
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const storyBottomRef = useRef<HTMLDivElement>(null);
  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    setLoading(true);
    fetchScenes()
      .then(setScenes)
      .catch(() => toast.error("No se pudieron cargar las mini-escenas"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const toggleSpeak = (key: string, text: string, langCode: string, rate = 1) => {
    if (playingKey === key) {
      stopSpeaking();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    speakText(text, langCode, rate, () => {
      setPlayingKey((current) => (current === key ? null : current));
    });
  };

  const openScene = (scene: LearningSceneDTO) => {
    stopSpeaking();
    setPlayingKey(null);
    setSelectedScene(scene);
    setRevealedCount(1);
    setActiveHighlight(null);
    setShowTranslations(false);
    setQuizChoice(null);
    setLineScores({});
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Support opening a specific scene directly from a Situation detail view
  useEffect(() => {
    if (!initialSceneSlug || scenes.length === 0) return;
    const match = scenes.find(
      (s) => s.slug === initialSceneSlug || s.situationSlug === initialSceneSlug
    );
    if (match) {
      openScene(match);
      onInitialSceneConsumed?.();
    }
  }, [initialSceneSlug, scenes, onInitialSceneConsumed]);

  const filteredScenes = useMemo(() => {
    if (levelFilter === "ALL") return scenes;
    return scenes.filter((s) => s.level.toUpperCase() === levelFilter);
  }, [scenes, levelFilter]);

  // Build 1 quick Duolingo-style comprehension check from the scene's highlights
  const comprehensionQuiz = useMemo(() => {
    if (!selectedScene) return null;
    const allHighlights = selectedScene.lines.flatMap((l) => l.highlights);
    if (allHighlights.length === 0) return null;

    const target = allHighlights[allHighlights.length - 1];
    const distractors = scenes
      .flatMap((s) => s.lines.flatMap((l) => l.highlights))
      .map((h) => h.meaningEs)
      .filter((m) => m && m !== target.meaningEs);

    const uniqueDistractors = [...new Set(distractors)].slice(0, 2);
    const options = [target.meaningEs, ...uniqueDistractors].sort((a, b) =>
      `${selectedScene.id}-${a}`.localeCompare(`${selectedScene.id}-${b}`)
    );

    return {
      expression: target.text,
      correctAnswer: target.meaningEs,
      options,
    };
  }, [selectedScene, scenes]);

  const handleContinueStory = () => {
    if (!selectedScene) return;
    const nextCount = Math.min(selectedScene.lines.length, revealedCount + 1);
    setRevealedCount(nextCount);
    const nextLine = selectedScene.lines[nextCount - 1];
    if (nextLine) {
      toggleSpeak(`line-${nextCount - 1}-1x`, nextLine.text, selectedScene.languageCode, 1);
    }
    setTimeout(() => {
      storyBottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 80);
  };

  const handlePronounceLine = (idx: number, expectedText: string, langCode: string) => {
    if (listeningLineIdx === idx) {
      recognitionRef.current?.stop();
      setListeningLineIdx(null);
      return;
    }

    stopSpeaking();
    setPlayingKey(null);
    recognitionRef.current?.abort();
    setListeningLineIdx(idx);
    recognitionRef.current = startSpeechRecognition({
      langCode,
      onResult: (transcript) => {
        const score = scorePronunciation(expectedText, transcript);
        setLineScores((prev) => ({ ...prev, [idx]: { score, spoken: transcript } }));
        if (score >= 70) {
          toast.success(`¡Excelente pronunciación! (${score}%)`);
        } else {
          toast(`Detectado (${score}%): "${transcript}"`);
        }
      },
      onError: (err) => {
        if (err !== "no-speech" && err !== "aborted") {
          toast.error("No se pudo acceder al micrófono.");
        }
      },
      onEnd: () => {
        setListeningLineIdx(null);
      },
    });
  };

  const handleCompleteScene = async () => {
    if (!selectedScene || completing) return;
    setCompleting(true);
    try {
      await incrementChallenge("complete-3-scenes", 1);
      if (selectedScene.situationSlug === "travel") {
        incrementChallenge("master-travel-pack", 1).catch(() => {});
      }
      setCompletedSlugs((prev) => ({ ...prev, [selectedScene.slug]: true }));
      toast.success("¡Escena completada! Progreso sumado a tus retos.");
    } catch {
      toast.error("Inicia sesión para guardar el progreso de tus retos.");
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="neo-raised rounded-2xl p-5 h-44 animate-pulse" />
        ))}
      </div>
    );
  }

  if (selectedScene) {
    const isCompleted = !!completedSlugs[selectedScene.slug];
    const allLinesRevealed = revealedCount >= selectedScene.lines.length;
    const totalSteps = selectedScene.lines.length + (comprehensionQuiz ? 1 : 0);
    const completedSteps =
      revealedCount + (comprehensionQuiz && quizChoice === comprehensionQuiz.correctAnswer ? 1 : 0);
    const progressPct = Math.min(100, Math.round((completedSteps / Math.max(1, totalSteps)) * 100));

    // Assign stable speaker index for chat-bubble alternation
    const uniqueSpeakers = [...new Set(selectedScene.lines.map((l) => l.speaker))];

    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-8">
        {/* Duolingo-style Top Progress Bar Header */}
        <div className="neo-raised rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                recognitionRef.current?.abort();
                stopSpeaking();
                setPlayingKey(null);
                setSelectedScene(null);
              }}
              aria-label="Volver a mini-escenas"
              className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--neo-ink-muted)]">
                <span>
                  {selectedScene.situationName} · Nivel {selectedScene.level}
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowTranslations((prev) => !prev)}
              className="rounded-xl shrink-0 gap-1.5 h-9"
            >
              {showTranslations ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span className="hidden sm:inline">
                {showTranslations ? "Ocultar ES" : "Traducción"}
              </span>
            </Button>
          </div>

          <div className="pt-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--neo-ink)]">
              {selectedScene.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)] mt-0.5">
              {selectedScene.summary}
            </p>
          </div>
        </div>

        <p className="text-xs text-[var(--neo-ink-muted)] px-1 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--neo-accent)] shrink-0" />
          Toca cualquier expresión subrayada para abrir su mini-tarjeta y guardarla en tu Bóveda.
        </p>

        {/* Progressive chat bubbles */}
        <div className="space-y-4">
          {selectedScene.lines.slice(0, revealedCount).map((line, idx) => {
            const speakerIdx = uniqueSpeakers.indexOf(line.speaker);
            const isRight = selectedScene.sceneType !== "STORY" && speakerIdx % 2 === 1;
            const avatarColor = SPEAKER_COLORS[speakerIdx % SPEAKER_COLORS.length];
            const isListening = listeningLineIdx === idx;
            const pron = lineScores[idx];
            const key1x = `line-${idx}-1x`;
            const keySlow = `line-${idx}-slow`;
            const isPlaying1x = playingKey === key1x;
            const isPlayingSlow = playingKey === keySlow;
            const lineHighlight =
              activeHighlight && activeHighlight.lineIdx === idx ? activeHighlight.highlight : null;

            return (
              <div
                key={idx}
                className={`flex flex-col ${isRight ? "items-end" : "items-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                <div
                  className={`w-full sm:max-w-[90%] neo-raised rounded-2xl p-4 sm:p-5 space-y-3 ${
                    isRight
                      ? "border-r-4 border-r-amber-500/60"
                      : "border-l-4 border-l-[var(--neo-accent)]/60"
                  }`}
                >
                  {/* Speaker + Controls */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-7 w-7 rounded-full text-xs font-extrabold flex items-center justify-center ${avatarColor}`}
                      >
                        {line.speaker.charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--neo-ink)]">
                        {line.speaker}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSpeak(key1x, line.text, selectedScene.languageCode, 1)}
                        title={isPlaying1x ? "Detener audio" : "Escuchar normal"}
                        className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                          isPlaying1x
                            ? "bg-[var(--neo-accent)] text-white"
                            : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink)] hover:bg-black/10 dark:hover:bg-white/15"
                        }`}
                      >
                        {isPlaying1x ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        {isPlaying1x ? "Pausar" : "1x"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleSpeak(keySlow, line.text, selectedScene.languageCode, 0.72)
                        }
                        title={isPlayingSlow ? "Detener audio" : "Escuchar lento"}
                        className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                          isPlayingSlow
                            ? "bg-[var(--neo-accent)] text-white"
                            : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                        }`}
                      >
                        {isPlayingSlow ? <Square className="h-3 w-3 fill-current" /> : "0.75x"}
                      </button>

                      {micSupported && (
                        <button
                          type="button"
                          onClick={() =>
                            handlePronounceLine(idx, line.text, selectedScene.languageCode)
                          }
                          title="Practicar pronunciación en voz alta"
                          className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isListening
                              ? "bg-rose-500 text-white ring-2 ring-rose-500/40 animate-pulse"
                              : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                          }`}
                        >
                          {isListening ? (
                            <>
                              <span className="h-2 w-2 rounded-full bg-white" />
                              <MicOff className="h-3.5 w-3.5" />
                              <span>Grabando...</span>
                            </>
                          ) : (
                            <>
                              <Mic className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Repetir</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Line Text with tappable highlights */}
                  <p className="text-[15px] sm:text-base leading-relaxed text-[var(--neo-ink)]">
                    {renderHighlightedText(
                      line.text,
                      line.highlights,
                      (hl) => {
                        if (
                          activeHighlight &&
                          activeHighlight.lineIdx === idx &&
                          activeHighlight.highlight.text === hl.text
                        ) {
                          setActiveHighlight(null);
                        } else {
                          setActiveHighlight({ lineIdx: idx, highlight: hl, line });
                        }
                      },
                      lineHighlight?.text
                    )}
                  </p>

                  {showTranslations && (
                    <p className="text-xs sm:text-sm italic text-[var(--neo-ink-muted)] pt-1.5 border-t border-border/40">
                      {line.translation}
                    </p>
                  )}

                  {/* Inline Duolingo-style Mini-Card right below the tapped expression */}
                  {lineHighlight && (
                    <div className="mt-2 rounded-2xl p-3.5 sm:p-4 bg-[var(--neo-accent)]/[0.06] border border-[var(--neo-accent)]/30 space-y-2.5 animate-in fade-in zoom-in-95 duration-200">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--neo-accent)]">
                            Expresión en contexto
                          </span>
                          <h4 className="text-base font-extrabold text-[var(--neo-ink)] mt-0.5">
                            {lineHighlight.text}
                          </h4>
                          <p className="text-sm font-semibold text-[var(--neo-ink)]">
                            {lineHighlight.meaningEs}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              toggleSpeak(
                                `hl-${idx}-${lineHighlight.text}`,
                                lineHighlight.text,
                                selectedScene.languageCode,
                                0.9
                              )
                            }
                            aria-label="Escuchar expresión"
                            className="h-8 w-8 rounded-lg bg-white/70 dark:bg-black/30 flex items-center justify-center text-[var(--neo-accent)]"
                          >
                            {playingKey === `hl-${idx}-${lineHighlight.text}` ? (
                              <Square className="h-3.5 w-3.5 fill-current" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveHighlight(null)}
                            aria-label="Cerrar tarjeta"
                            className="h-8 w-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[var(--neo-ink-muted)]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {lineHighlight.nuance && (
                        <p className="text-xs text-[var(--neo-ink-muted)] leading-relaxed">
                          💡 {lineHighlight.nuance}
                        </p>
                      )}

                      {(() => {
                        const isSaved = !!savedVaultKeys?.has(
                          lineHighlight.text.trim().toLowerCase()
                        );
                        return (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isSaved}
                            className={`rounded-xl gap-1.5 h-9 text-xs ${
                              isSaved
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 opacity-100"
                                : ""
                            }`}
                            onClick={() =>
                              onSaveToVault({
                                itemType: lineHighlight.text.includes(" ") ? "EXPRESSION" : "WORD",
                                sourceLanguageCode: selectedScene.languageCode || "en",
                                targetLanguageCode: "es",
                                sourceText: lineHighlight.text,
                                translatedText: lineHighlight.meaningEs,
                                contextSentence: line.text,
                                personalNote: lineHighlight.nuance,
                              })
                            }
                          >
                            {isSaved ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Guardado en Bóveda
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="h-3.5 w-3.5" />
                                Guardar en mi Bóveda
                              </>
                            )}
                          </Button>
                        );
                      })()}
                    </div>
                  )}

                  {pron && (
                    <div
                      className={`text-xs px-3 py-2 rounded-xl flex items-center justify-between gap-2 ${
                        pron.score >= 70
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/12 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      <span className="truncate">Dijiste: &ldquo;{pron.spoken}&rdquo;</span>
                      <span className="font-bold shrink-0">{pron.score}%</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Step-by-step Continue button */}
        {!allLinesRevealed && (
          <div className="flex justify-center pt-2">
            <Button
              type="button"
              size="lg"
              onClick={handleContinueStory}
              className="rounded-2xl px-8 h-12 text-sm font-bold gap-2 shadow-md"
            >
              Continuar historia ({revealedCount}/{selectedScene.lines.length})
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Quick Duolingo-style Comprehension Check after finishing dialogue */}
        {allLinesRevealed && comprehensionQuiz && (
          <div className="neo-raised rounded-2xl p-5 space-y-3.5 border border-[var(--neo-accent)]/25 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--neo-accent)]">
              <Sparkles className="h-4 w-4" />
              Mini-reto de comprensión
            </div>
            <p className="text-sm sm:text-base font-bold text-[var(--neo-ink)]">
              En esta escena, ¿qué significa{" "}
              <span className="text-[var(--neo-accent)]">
                &ldquo;{comprehensionQuiz.expression}&rdquo;
              </span>
              ?
            </p>
            <div className="grid grid-cols-1 gap-2">
              {comprehensionQuiz.options.map((opt) => {
                const isSelected = quizChoice === opt;
                const isCorrect = opt === comprehensionQuiz.correctAnswer;
                let style =
                  "border-border/60 bg-black/[0.02] dark:bg-white/[0.02] hover:border-[var(--neo-accent)]/60";
                if (quizChoice) {
                  if (isCorrect) {
                    style =
                      "border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300";
                  } else if (isSelected) {
                    style = "border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300";
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setQuizChoice(opt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all flex items-center justify-between gap-2 ${style}`}
                  >
                    <span>{opt}</span>
                    {quizChoice && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {quizChoice && isSelected && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Complete Scene Celebration Card */}
        {allLinesRevealed && (
          <div className="neo-raised rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border border-emerald-500/25">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hidden sm:flex items-center justify-center shrink-0">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--neo-ink)]">
                  {isCompleted ? "¡Escena completada!" : "¡Llegaste al final de la escena!"}
                </p>
                <p className="text-xs text-[var(--neo-ink-muted)]">
                  Márcala como completada para sumar progreso a tu reto de lectura en contexto.
                </p>
              </div>
            </div>
            <Button
              type="button"
              disabled={isCompleted || completing}
              onClick={handleCompleteScene}
              className="rounded-xl gap-1.5 shrink-0 h-11 px-5"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? "Completada" : completing ? "Guardando..." : "Completar escena"}
            </Button>
          </div>
        )}

        <div ref={storyBottomRef} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                levelFilter === lvl
                  ? "bg-[var(--neo-accent)] text-white shadow-sm"
                  : "neo-raised text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              {lvl === "ALL" ? "Todos los niveles" : `Nivel ${lvl}`}
            </button>
          ))}
        </div>
        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {viewMode === "list" ? (
        <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
          {filteredScenes.map((scene, idx) => {
            const highlightCount = scene.lines.reduce((acc, l) => acc + l.highlights.length, 0);
            const done = !!completedSlugs[scene.slug];
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => openScene(scene)}
                className="w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors"
              >
                <span className="h-7 w-7 rounded-full bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] text-xs font-extrabold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-sm text-[var(--neo-ink)] truncate">
                      {scene.title}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                        LEVEL_BADGE[scene.level] || "bg-black/10 text-[var(--neo-ink)]"
                      }`}
                    >
                      {scene.level}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--neo-accent)] shrink-0">
                      {scene.situationName}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--neo-ink-muted)] truncate mt-0.5">
                    {scene.summary}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 text-[11px] text-[var(--neo-ink-muted)]">
                  {done && (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Hecha
                    </span>
                  )}
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {highlightCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredScenes.map((scene, idx) => {
            const highlightCount = scene.lines.reduce((acc, l) => acc + l.highlights.length, 0);
            const done = !!completedSlugs[scene.slug];
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => openScene(scene)}
                className={`neo-raised rounded-2xl p-5 text-left hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3 border ${
                  done ? "border-emerald-500/40" : "border-transparent"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-6 w-6 rounded-full bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] text-[11px] font-extrabold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          LEVEL_BADGE[scene.level] || "bg-black/10 text-[var(--neo-ink)]"
                        }`}
                      >
                        {scene.level}
                      </span>
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Hecha
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--neo-ink-muted)]">
                        {scene.sceneType === "STORY" ? "Micro-historia" : "Diálogo"}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-base text-[var(--neo-ink)] leading-snug">
                    {scene.title}
                  </h3>
                  <p className="text-xs text-[var(--neo-ink-muted)] line-clamp-2">
                    {scene.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[var(--neo-ink-muted)] pt-2 border-t border-border/40">
                  <span className="font-medium text-[var(--neo-accent)]">
                    {scene.situationName}
                  </span>
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {highlightCount} expresiones
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
