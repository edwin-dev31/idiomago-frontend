import React, { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Eye,
  Flame,
  PauseCircle,
  Pencil,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LearningItem, MasteryStatus, ReviewRating } from "@/types";
import { submitPracticeReview } from "@/lib/learningApi";
import { speakText } from "@/lib/speech";

const MASTERY_BADGES: Record<MasteryStatus, { label: string; className: string }> = {
  NEW: { label: "Nuevo", className: "bg-sky-500/12 text-sky-600 dark:text-sky-400" },
  LEARNING: { label: "Aprendiendo", className: "bg-amber-500/12 text-amber-600 dark:text-amber-400" },
  REVIEWING: {
    label: "Repasando",
    className: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  },
  MASTERED: {
    label: "Dominado",
    className: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  },
};

const RATING_OPTIONS: { rating: ReviewRating; label: string; hint: string; className: string }[] = [
  {
    rating: "AGAIN",
    label: "Otra vez",
    hint: "No la recordé",
    className: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15",
  },
  {
    rating: "HARD",
    label: "Difícil",
    hint: "Me costó",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/15",
  },
  {
    rating: "GOOD",
    label: "Bien",
    hint: "La recordé",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/15",
  },
  {
    rating: "EASY",
    label: "Fácil",
    hint: "Al instante",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15",
  },
];

function normalizeAnswer(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[¡!¿?.,;:()"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatDateLabel(iso: string | null): string {
  if (!iso) return "Pendiente";
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    if (diffMs <= 0) return "Disponible ahora";
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    if (diffHours < 24) return `En ${diffHours}h`;
    const diffDays = Math.round(diffHours / 24);
    return `En ${diffDays}d (${date.toLocaleDateString()})`;
  } catch {
    return "Pendiente";
  }
}

interface VaultItemDetailModalProps {
  item: LearningItem | null;
  open: boolean;
  onClose: () => void;
  initialTab?: "details" | "exercise";
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onEdit: (item: LearningItem) => void;
  onDelete: (id: number) => void;
  onToggleStudy: (item: LearningItem) => void;
  onReviewed?: (updatedItem: LearningItem) => void;
}

export const VaultItemDetailModal: React.FC<VaultItemDetailModalProps> = ({
  item,
  open,
  onClose,
  initialTab = "details",
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onEdit,
  onDelete,
  onToggleStudy,
  onReviewed,
}) => {
  const [activeTab, setActiveTab] = useState<"details" | "exercise">(initialTab);
  const [exerciseType, setExerciseType] = useState<"flashcard" | "typing">("flashcard");
  const [revealed, setRevealed] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [checkedResult, setCheckedResult] = useState<"correct" | "incorrect" | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [lastReviewFeedback, setLastReviewFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    setRevealed(false);
    setTypedAnswer("");
    setCheckedResult(null);
    setLastReviewFeedback(null);
  }, [item?.id, activeTab, exerciseType]);

  if (!item) return null;

  const badge = MASTERY_BADGES[item.masteryStatus];

  const handleCheckTyping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedAnswer.trim()) return;
    const normalizedInput = normalizeAnswer(typedAnswer);
    const possibleAnswers = item.translatedText
      .split(/[\/,;]+/)
      .map((part) => normalizeAnswer(part))
      .filter(Boolean);
    const fullNormalized = normalizeAnswer(item.translatedText);

    const isMatch =
      normalizedInput === fullNormalized ||
      possibleAnswers.some((ans) => ans === normalizedInput || (ans.length >= 4 && ans.includes(normalizedInput)));

    setCheckedResult(isMatch ? "correct" : "incorrect");
    setRevealed(true);
  };

  const handleRate = async (rating: ReviewRating) => {
    if (submittingReview) return;
    setSubmittingReview(true);
    try {
      const res = await submitPracticeReview({
        learningItemId: item.id,
        rating,
        exerciseMode: exerciseType === "typing" ? "REVERSE_TRANSLATION" : "FLASHCARD",
      });

      const updated: LearningItem = {
        ...item,
        masteryStatus: res.newStatus,
        intervalDays: res.newIntervalDays,
        easeFactor: res.newEaseFactor,
        nextReviewAt: res.nextReviewAt,
        repetitions: rating === "AGAIN" ? 0 : item.repetitions + 1,
        lapses: rating === "AGAIN" ? item.lapses + 1 : item.lapses,
        lastReviewedAt: new Date().toISOString(),
      };

      const msg =
        res.newIntervalDays > 0
          ? `Repaso guardado · Próximo en ${res.newIntervalDays}d`
          : "Repaso guardado · Lo volverás a ver pronto";
      setLastReviewFeedback(msg);
      toast.success(msg);
      onReviewed?.(updated);
    } catch {
      toast.error("No se pudo registrar el repaso");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="bg-[var(--neo-surface-alt)] dark:bg-[#141416] border border-border/80 shadow-2xl rounded-2xl p-5 sm:p-6 max-w-lg max-h-[90vh] overflow-y-auto scrollbar-hide">
        <DialogHeader className="space-y-3">
          <div className="flex items-center justify-between gap-2 pr-7">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${badge.className}`}>
                {badge.label}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase bg-black/[0.04] dark:bg-white/[0.06] text-[var(--neo-ink-muted)]">
                {item.itemType}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                {item.sourceLanguageCode} → {item.targetLanguageCode}
              </span>
            </div>

            {(hasPrev || hasNext) && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={onPrev}
                  title="Anterior"
                  className="h-7 w-7 rounded-lg flex items-center justify-center border border-border/60 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={onNext}
                  title="Siguiente"
                  className="h-7 w-7 rounded-lg flex items-center justify-center border border-border/60 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <DialogTitle className="sr-only">{item.sourceText}</DialogTitle>
          <DialogDescription className="sr-only">
            Detalles y ejercicio interactivo para {item.sourceText}
          </DialogDescription>

          {/* Tabs: Detalles | Ejercicio rápido */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-border/50">
            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "details"
                  ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                  : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Detalles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("exercise")}
              className={`py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "exercise"
                  ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                  : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5" />
              Ejercicio rápido
            </button>
          </div>
        </DialogHeader>

        {/* TAB 1: DETAILS */}
        {activeTab === "details" ? (
          <div className="space-y-4 pt-2">
            {/* Hero word card */}
            <div className="rounded-2xl p-4 bg-black/[0.025] dark:bg-white/[0.035] border border-border/60 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h2 className="text-2xl font-extrabold text-[var(--neo-ink)] leading-tight break-words">
                    {item.sourceText}
                  </h2>
                  <p className="text-base font-semibold text-[var(--neo-accent)]">
                    {item.translatedText}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakText(item.sourceText, item.sourceLanguageCode, 1.0)}
                    title="Escuchar pronunciación"
                    className="h-9 w-9 rounded-xl flex items-center justify-center bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/20 transition-colors"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(item.sourceText, item.sourceLanguageCode, 0.7)}
                    title="Escuchar lento (0.7x)"
                    className="h-9 px-2 rounded-xl text-[11px] font-bold border border-border/70 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:border-border transition-colors"
                  >
                    0.7x
                  </button>
                </div>
              </div>

              {item.literalTranslation && (
                <p className="text-xs text-[var(--neo-ink-muted)]">
                  <span className="font-semibold">Literal:</span> &ldquo;{item.literalTranslation}&rdquo;
                </p>
              )}
            </div>

            {/* Context sentence */}
            {item.contextSentence && (
              <div className="rounded-xl p-3.5 bg-black/[0.02] dark:bg-white/[0.03] border border-border/50 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                    Ejemplo en contexto
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(item.contextSentence!, item.sourceLanguageCode)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--neo-accent)] hover:underline"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Escuchar
                  </button>
                </div>
                <p className="text-sm italic text-[var(--neo-ink)] leading-relaxed">
                  &ldquo;{item.contextSentence}&rdquo;
                </p>
              </div>
            )}

            {/* Notes */}
            {(item.usageNote || item.personalNote) && (
              <div className="space-y-2">
                {item.usageNote && (
                  <div className="rounded-xl p-3 bg-amber-500/5 border border-amber-500/20 text-xs text-[var(--neo-ink)] flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-semibold">Nota de uso: </span>
                      {item.usageNote}
                    </div>
                  </div>
                )}
                {item.personalNote && (
                  <div className="rounded-xl p-3 bg-black/[0.02] dark:bg-white/[0.03] border border-border/50 text-xs text-[var(--neo-ink-muted)]">
                    <span className="font-semibold text-[var(--neo-ink)]">Nota personal: </span>
                    {item.personalNote}
                  </div>
                )}
              </div>
            )}

            {/* Collections */}
            {item.collections.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Grupos
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {item.collections.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-black/[0.04] dark:bg-white/[0.06] text-[var(--neo-ink)]"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: c.color || "#0ea5e9" }}
                      />
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* SRS Stats */}
            <div className="rounded-2xl p-3.5 border border-border/60 bg-black/[0.02] dark:bg-white/[0.025] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--neo-ink)] inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--neo-accent)]" />
                  Estado SRS
                </span>
                <span className="text-[var(--neo-ink-muted)]">
                  {item.studyEnabled ? formatDateLabel(item.nextReviewAt) : "Pausada"}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] py-2">
                  <p className="text-sm font-bold text-[var(--neo-ink)]">{item.repetitions}</p>
                  <p className="text-[10px] text-[var(--neo-ink-muted)]">Repasos</p>
                </div>
                <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] py-2">
                  <p className="text-sm font-bold text-[var(--neo-ink)]">
                    {item.intervalDays > 0 ? `${item.intervalDays}d` : "—"}
                  </p>
                  <p className="text-[10px] text-[var(--neo-ink-muted)]">Intervalo</p>
                </div>
                <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] py-2">
                  <p className="text-sm font-bold text-[var(--neo-ink)]">
                    {item.easeFactor.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-[var(--neo-ink-muted)]">Facilidad</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: QUICK EXERCISE */
          <div className="space-y-4 pt-2">
            {/* Mode switch: Flashcard | Escribir */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--neo-ink-muted)]">
                Tipo de ejercicio
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-border/50">
                <button
                  type="button"
                  onClick={() => setExerciseType("flashcard")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    exerciseType === "flashcard"
                      ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                      : "text-[var(--neo-ink-muted)]"
                  }`}
                >
                  Tarjeta
                </button>
                <button
                  type="button"
                  onClick={() => setExerciseType("typing")}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    exerciseType === "typing"
                      ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                      : "text-[var(--neo-ink-muted)]"
                  }`}
                >
                  Escribir
                </button>
              </div>
            </div>

            {/* Prompt Box */}
            <div className="rounded-2xl p-5 bg-black/[0.025] dark:bg-white/[0.035] border border-border/70 text-center space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                ¿Qué significa en {item.targetLanguageCode.toUpperCase()}?
              </p>
              <div className="flex items-center justify-center gap-2">
                <h3 className="text-2xl font-extrabold text-[var(--neo-ink)] break-words">
                  {item.sourceText}
                </h3>
                <button
                  type="button"
                  onClick={() => speakText(item.sourceText, item.sourceLanguageCode)}
                  className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/20 shrink-0"
                  title="Escuchar"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {exerciseType === "typing" && !revealed && (
                <form onSubmit={handleCheckTyping} className="flex gap-2 pt-2 max-w-sm mx-auto">
                  <Input
                    value={typedAnswer}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder="Escribe la traducción..."
                    className="h-10 text-sm"
                    autoFocus
                  />
                  <Button type="submit" className="rounded-xl h-10 px-4">
                    Comprobar
                  </Button>
                </form>
              )}

              {exerciseType === "flashcard" && !revealed && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRevealed(true)}
                  className="rounded-xl mt-1 gap-1.5"
                >
                  <Eye className="h-4 w-4" />
                  Mostrar respuesta
                </Button>
              )}

              {revealed && (
                <div className="pt-3 border-t border-border/50 space-y-2">
                  {checkedResult && (
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                        checkedResult === "correct"
                          ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/12 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {checkedResult === "correct" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          ¡Excelente! Respuesta correcta
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          Casi — revisa la traducción
                        </>
                      )}
                    </div>
                  )}

                  <p className="text-lg font-bold text-[var(--neo-accent)]">
                    {item.translatedText}
                  </p>
                  {item.contextSentence && (
                    <p className="text-xs italic text-[var(--neo-ink-muted)]">
                      &ldquo;{item.contextSentence}&rdquo;
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* SRS Rating buttons */}
            {revealed && (
              <div className="space-y-2">
                {lastReviewFeedback ? (
                  <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="h-4 w-4" />
                      {lastReviewFeedback}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRevealed(false);
                        setTypedAnswer("");
                        setCheckedResult(null);
                        setLastReviewFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 underline font-semibold"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Repetir
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] text-center">
                      Califica tu recuerdo para actualizar el SRS
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {RATING_OPTIONS.map((opt) => (
                        <button
                          key={opt.rating}
                          type="button"
                          disabled={submittingReview}
                          onClick={() => handleRate(opt.rating)}
                          className={`rounded-xl border px-2.5 py-2 text-center transition-colors disabled:opacity-50 ${opt.className}`}
                        >
                          <p className="text-xs font-bold">{opt.label}</p>
                          <p className="text-[10px] opacity-80">{opt.hint}</p>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/50">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onToggleStudy(item)}
              className="rounded-xl text-xs gap-1.5"
            >
              {item.studyEnabled ? (
                <>
                  <PauseCircle className="h-3.5 w-3.5" />
                  Pausar
                </>
              ) : (
                <>
                  <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                  Reanudar
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="rounded-xl text-xs gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              className="rounded-xl text-xs gap-1.5 hover:text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar
            </Button>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-xl">
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
