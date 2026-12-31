import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  Heart,
  Home as HomeIcon,
  Info,
  Laptop,
  MapPin,
  MessageCircle,
  Plane,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Utensils,
  Volume2,
  Wallet,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SaveToVaultInitialValues, SaveToVaultModal } from "@/components/vault/SaveToVaultModal";
import { ScenesTab } from "@/components/learn/ScenesTab";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { incrementChallenge } from "@/lib/api/challengesApi";
import { fetchVaultItems } from "@/lib/api/learningApi";
import {
  createExploreExpression,
  ExpressionRegister,
  ExpressionType,
  fetchExpressions,
  fetchSituations,
  LearningExpressionDTO,
  LearningSituationDTO,
} from "@/lib/api/exploreApi";
import { speakText } from "@/lib/audio/speech";

type HubTab = "situations" | "scenes" | "catalog" | "false-friends-quiz";

const TYPE_META: Record<ExpressionType, { label: string; badgeClass: string }> = {
  PHRASAL_VERB: {
    label: "Phrasal Verb",
    badgeClass: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  },
  IDIOM: {
    label: "Idiom",
    badgeClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  VOCABULARY: {
    label: "Vocabulario",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  },
  FALSE_FRIEND: {
    label: "False Friend",
    badgeClass: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  },
};

const REGISTER_LABEL: Record<ExpressionRegister, string> = {
  CASUAL: "Casual",
  NEUTRAL: "Neutral",
  FORMAL: "Formal",
};

function renderSituationIcon(icon: string, className = "h-5 w-5") {
  switch (icon) {
    case "home":
      return <HomeIcon className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "utensils":
      return <Utensils className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "message-circle":
      return <MessageCircle className={className} />;
    case "heart":
      return <Heart className={className} />;
    case "laptop":
      return <Laptop className={className} />;
    case "activity":
      return <Activity className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "book-open":
      return <BookOpen className={className} />;
    case "map-pin":
      return <MapPin className={className} />;
    case "film":
      return <Film className={className} />;
    default:
      return <Compass className={className} />;
  }
}

function playExpressionAudio(text: string, langCode: string, audioUrl?: string | null) {
  if (audioUrl) {
    const audio = new Audio(audioUrl);
    audio.play().catch(() => speakText(text, langCode));
    return;
  }
  speakText(text, langCode);
}

interface ExpressionFormState {
  situationSlug: string;
  type: ExpressionType;
  expression: string;
  baseVerb: string;
  meaningEs: string;
  literalMeaning: string;
  register: ExpressionRegister;
  exampleSentence: string;
  exampleTranslation: string;
  nuanceNote: string;
}

const EMPTY_FORM: ExpressionFormState = {
  situationSlug: "home",
  type: "PHRASAL_VERB",
  expression: "",
  baseVerb: "",
  meaningEs: "",
  literalMeaning: "",
  register: "NEUTRAL",
  exampleSentence: "",
  exampleTranslation: "",
  nuanceNote: "",
};

const PAGE_SIZE = 12;

const LearnHubPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const initialTab: HubTab =
    initialTabParam === "scenes" ||
    initialTabParam === "catalog" ||
    initialTabParam === "false-friends-quiz"
      ? initialTabParam
      : "situations";

  const [activeTab, setActiveTab] = useState<HubTab>(initialTab);
  const [situationsViewMode, setSituationsViewMode] = useViewMode(
    "learn-situations-view-mode",
    "grid"
  );
  const [expressionsViewMode, setExpressionsViewMode] = useViewMode(
    "learn-expressions-view-mode",
    "grid"
  );
  const [pendingSceneSlug, setPendingSceneSlug] = useState<string | null>(null);
  const [showFalseFriendsInfo, setShowFalseFriendsInfo] = useState(false);
  const [savedVaultKeys, setSavedVaultKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    fetchVaultItems({ size: 250 })
      .then((res) => {
        setSavedVaultKeys(new Set(res.content.map((i) => i.sourceText.trim().toLowerCase())));
      })
      .catch(() => {});
  }, []);
  const [situations, setSituations] = useState<LearningSituationDTO[]>([]);
  const [situationSearch, setSituationSearch] = useState("");
  const [selectedSituation, setSelectedSituation] = useState<LearningSituationDTO | null>(null);

  useEffect(() => {
    const slug = searchParams.get("situation");
    if (!slug || situations.length === 0) return;
    const match = situations.find((s) => s.slug === slug);
    if (match) {
      setActiveTab("situations");
      setSelectedSituation(match);
      setTypeFilter("ALL");
      setPage(0);
    }
  }, [searchParams, situations]);

  const [typeFilter, setTypeFilter] = useState<ExpressionType | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [expressions, setExpressions] = useState<LearningExpressionDTO[]>([]);
  const [loadingSituations, setLoadingSituations] = useState(true);
  const [loadingExpressions, setLoadingExpressions] = useState(false);

  // False Friends micro-quiz state
  const [quizItems, setQuizItems] = useState<LearningExpressionDTO[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Save to Vault modal
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [vaultInitialValues, setVaultInitialValues] = useState<
    SaveToVaultInitialValues | undefined
  >(undefined);

  // Create expression modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState<ExpressionFormState>(EMPTY_FORM);
  const [savingForm, setSavingForm] = useState(false);

  const loadMetadata = useCallback(async () => {
    try {
      setLoadingSituations(true);
      const sitData = await fetchSituations();
      setSituations(sitData);
    } catch (err) {
      console.error("Error loading explore metadata:", err);
      toast.error("No se pudo cargar el catálogo de situaciones.");
    } finally {
      setLoadingSituations(false);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  const loadExpressions = useCallback(async () => {
    if (activeTab === "situations" && !selectedSituation) return;
    if (activeTab === "false-friends-quiz") return;

    try {
      setLoadingExpressions(true);
      const res = await fetchExpressions({
        situation: activeTab === "situations" ? selectedSituation?.slug : undefined,
        type: typeFilter === "ALL" ? undefined : typeFilter,
        q: activeTab === "catalog" ? searchQuery || undefined : undefined,
        page,
        size: PAGE_SIZE,
      });
      setExpressions(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      console.error("Error loading expressions:", err);
      toast.error("No se pudieron cargar las expresiones.");
    } finally {
      setLoadingExpressions(false);
    }
  }, [activeTab, selectedSituation, typeFilter, searchQuery, page]);

  useEffect(() => {
    setPage(0);
  }, [activeTab, selectedSituation, typeFilter, searchQuery]);

  const filteredSituations = useMemo(() => {
    const q = situationSearch.trim().toLowerCase();
    if (!q) return situations;
    return situations.filter(
      (s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }, [situations, situationSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadExpressions();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadExpressions]);

  const startFalseFriendsQuiz = useCallback(async () => {
    try {
      setLoadingExpressions(true);
      const page = await fetchExpressions({ type: "FALSE_FRIEND", page: 0, size: 50 });
      const shuffled = [...page.content].sort(() => Math.random() - 0.5).slice(0, 8);
      setQuizItems(shuffled);
      setQuizIndex(0);
      setQuizSelected(null);
      setQuizScore(0);
      setQuizFinished(false);
    } catch (err) {
      console.error("Error starting False Friends quiz:", err);
      toast.error("No se pudo iniciar el quiz.");
    } finally {
      setLoadingExpressions(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "false-friends-quiz" && quizItems.length === 0) {
      startFalseFriendsQuiz();
    }
  }, [activeTab, quizItems.length, startFalseFriendsQuiz]);

  const currentQuizItem = quizItems[quizIndex];

  const quizOptions = useMemo(() => {
    if (!currentQuizItem) return [];
    const trap = currentQuizItem.literalMeaning
      ? currentQuizItem.literalMeaning.replace(/^Parece:\s*/i, "").trim()
      : "Significado literal engañoso";
    const distractor =
      quizItems.find((x) => x.id !== currentQuizItem.id)?.meaningEs || "Otro significado común";
    const opts = [currentQuizItem.meaningEs, trap, distractor];
    // Deterministic shuffle per item id so options don't jump on re-render
    return [...new Set(opts)].sort((a, b) =>
      `${currentQuizItem.id}-${a}`.localeCompare(`${currentQuizItem.id}-${b}`)
    );
  }, [currentQuizItem, quizItems]);

  const openSaveToVault = (expr: LearningExpressionDTO) => {
    const noteParts: string[] = [];
    if (expr.literalMeaning) noteParts.push(`Literal/Trampa: ${expr.literalMeaning}`);
    if (expr.nuanceNote) noteParts.push(expr.nuanceNote);

    if (expr.situationSlug === "travel") {
      incrementChallenge("master-travel-pack", 1).catch(() => {});
    } else if (expr.situationSlug === "work") {
      incrementChallenge("ace-work-english", 1).catch(() => {});
    } else if (expr.situationSlug === "home") {
      incrementChallenge("everyday-home-phrases", 1).catch(() => {});
    }

    setVaultInitialValues({
      itemType: expr.type === "VOCABULARY" || expr.type === "FALSE_FRIEND" ? "WORD" : "EXPRESSION",
      sourceLanguageCode: expr.languageCode || "en",
      targetLanguageCode: "es",
      sourceText: expr.expression,
      translatedText: expr.meaningEs,
      contextSentence: expr.exampleSentence,
      personalNote: noteParts.join(" · "),
      studyEnabled: true,
    });
    setVaultModalOpen(true);
  };

  const openCreateModal = () => {
    setFormState({
      ...EMPTY_FORM,
      situationSlug: selectedSituation?.slug || situations[0]?.slug || "home",
      type: typeFilter === "ALL" ? "PHRASAL_VERB" : typeFilter,
    });
    setEditorOpen(true);
  };

  const handleSaveExpression = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingForm(true);
      await createExploreExpression({
        situationSlug: formState.situationSlug,
        type: formState.type,
        languageCode: "en",
        expression: formState.expression.trim(),
        baseVerb: formState.baseVerb.trim() || undefined,
        meaningEs: formState.meaningEs.trim(),
        literalMeaning: formState.literalMeaning.trim() || undefined,
        register: formState.register,
        exampleSentence: formState.exampleSentence.trim(),
        exampleTranslation: formState.exampleTranslation.trim(),
        nuanceNote: formState.nuanceNote.trim() || undefined,
      });
      toast.success("Expresión agregada al catálogo.");

      setEditorOpen(false);
      loadMetadata();
      loadExpressions();
    } catch (err) {
      console.error("Error saving expression:", err);
      toast.error("No se pudo guardar la expresión.");
    } finally {
      setSavingForm(false);
    }
  };

  const handleQuizSelect = (option: string) => {
    if (quizSelected || !currentQuizItem) return;
    setQuizSelected(option);
    if (option === currentQuizItem.meaningEs) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 >= quizItems.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((prev) => prev + 1);
      setQuizSelected(null);
    }
  };

  const renderExpressionCard = (expr: LearningExpressionDTO) => {
    const meta = TYPE_META[expr.type];
    return (
      <div
        key={expr.id}
        className="neo-raised rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5"
      >
        <div className="space-y-2.5">
          {/* Top badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${meta.badgeClass}`}
            >
              {meta.label}
            </span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[var(--neo-ink-muted)]">
              {REGISTER_LABEL[expr.register]}
            </span>
            {activeTab === "catalog" && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--neo-accent)]/10 text-[var(--neo-accent)]">
                {expr.situationName}
              </span>
            )}
          </div>

          {/* Main expression + TTS */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[var(--neo-ink)] leading-snug">
                {expr.expression}
              </h3>
              <p className="text-sm font-medium text-[var(--neo-accent)] mt-0.5">
                {expr.meaningEs}
              </p>
            </div>
            <button
              type="button"
              onClick={() => playExpressionAudio(expr.expression, expr.languageCode, expr.audioUrl)}
              title="Escuchar pronunciación"
              aria-label="Escuchar pronunciación"
              className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0 text-[var(--neo-accent)]"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          {/* Literal / Trap meaning */}
          {expr.literalMeaning && (
            <div
              className={`text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 ${
                expr.type === "FALSE_FRIEND"
                  ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                  : "bg-black/[0.03] dark:bg-white/[0.04] text-[var(--neo-ink-muted)]"
              }`}
            >
              {expr.type === "FALSE_FRIEND" && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
              <span>
                {expr.type === "FALSE_FRIEND"
                  ? expr.literalMeaning
                  : `Literal: "${expr.literalMeaning}"`}
              </span>
            </div>
          )}

          {/* Contextual example */}
          <div className="rounded-xl bg-black/[0.025] dark:bg-white/[0.03] p-3 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-[var(--neo-ink)] leading-relaxed">
                &ldquo;{expr.exampleSentence}&rdquo;
              </p>
              <button
                type="button"
                onClick={() =>
                  playExpressionAudio(expr.exampleSentence, expr.languageCode, expr.audioUrl)
                }
                title="Escuchar ejemplo"
                aria-label="Escuchar ejemplo"
                className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)]"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-xs text-[var(--neo-ink-muted)] italic">{expr.exampleTranslation}</p>
          </div>

          {expr.nuanceNote && (
            <p className="text-xs text-[var(--neo-ink-muted)] leading-relaxed flex items-start gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--neo-gold)]" />
              <span>{expr.nuanceNote}</span>
            </p>
          )}
        </div>

        {(() => {
          const isSaved = savedVaultKeys.has(expr.expression.trim().toLowerCase());
          return (
            <Button
              type="button"
              variant="outline"
              disabled={isSaved}
              onClick={() => openSaveToVault(expr)}
              className={`w-full h-10 rounded-xl gap-2 text-xs font-semibold ${
                isSaved
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 opacity-100"
                  : ""
              }`}
            >
              {isSaved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Guardado en Bóveda
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4 text-[var(--neo-accent)]" />
                  Guardar en mi Bóveda
                </>
              )}
            </Button>
          );
        })()}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Header + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--neo-ink)] tracking-tight">
            Aprende en contexto
          </h2>
          <p className="text-sm text-[var(--neo-ink-muted)]">
            Phrasal verbs, idioms, vocabulario real y falsos amigos agrupados por situación.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateModal}
          className="h-10 rounded-xl gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Agregar expresión
        </Button>
      </div>

      {/* Mode tabs — clean single-row segmented control on mobile */}
      <div className="neo-inset-sm p-1 rounded-2xl grid grid-cols-4 sm:inline-flex gap-1">
        {(
          [
            { id: "situations", label: "Por situación", shortLabel: "Situaciones" },
            { id: "scenes", label: "Mini-escenas", shortLabel: "Escenas" },
            { id: "catalog", label: "Catálogo general", shortLabel: "Catálogo" },
            { id: "false-friends-quiz", label: "Quiz: Falsos amigos", shortLabel: "Quiz" },
          ] as { id: HubTab; label: string; shortLabel: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id !== "situations") {
                setSelectedSituation(null);
              }
            }}
            className={`px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-semibold text-center truncate transition-all ${
              activeTab === tab.id
                ? "neo-btn-primary text-white shadow-sm"
                : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
            }`}
          >
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB: INTERACTIVE MINI-SCENES */}
      {activeTab === "scenes" && (
        <ScenesTab
          initialSceneSlug={pendingSceneSlug}
          onInitialSceneConsumed={() => setPendingSceneSlug(null)}
          savedVaultKeys={savedVaultKeys}
          onSaveToVault={(initialValues) => {
            setVaultInitialValues({ ...initialValues, studyEnabled: true });
            setVaultModalOpen(true);
          }}
        />
      )}

      {/* TAB 1: SITUATIONS GRID */}
      {activeTab === "situations" && !selectedSituation && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[var(--neo-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={situationSearch}
                onChange={(e) => setSituationSearch(e.target.value)}
                placeholder="Buscar categoría o situación (ej. viajes, dinero, salud)..."
                className="pl-10 h-11"
              />
            </div>
            <ViewModeToggle value={situationsViewMode} onChange={setSituationsViewMode} />
          </div>

          {loadingSituations ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="neo-raised rounded-3xl p-5 h-44 animate-pulse" />
              ))}
            </div>
          ) : filteredSituations.length === 0 ? (
            <div className="neo-raised rounded-3xl p-8 text-center">
              <p className="text-sm font-medium text-[var(--neo-ink-muted)]">
                No se encontraron categorías para &ldquo;{situationSearch}&rdquo;.
              </p>
            </div>
          ) : situationsViewMode === "list" ? (
            <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
              {filteredSituations.map((sit) => (
                <button
                  key={sit.id}
                  type="button"
                  onClick={() => {
                    setSelectedSituation(sit);
                    setTypeFilter("ALL");
                    setPage(0);
                  }}
                  className="w-full px-4 py-3.5 text-left flex items-center gap-3.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors group"
                >
                  <span className="h-10 w-10 rounded-xl bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] flex items-center justify-center shrink-0">
                    {renderSituationIcon(sit.icon, "h-5 w-5")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--neo-ink)] truncate">
                        {sit.name}
                      </h3>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[var(--neo-ink-muted)] shrink-0">
                        {sit.totalCount}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--neo-ink-muted)] truncate mt-0.5">
                      {sit.description}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[var(--neo-ink-muted)]/60 group-hover:text-[var(--neo-accent)] shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSituations.map((sit) => (
                <button
                  key={sit.id}
                  type="button"
                  onClick={() => {
                    setSelectedSituation(sit);
                    setTypeFilter("ALL");
                    setPage(0);
                  }}
                  className="neo-raised rounded-3xl p-5 text-left flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="h-11 w-11 rounded-2xl bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] flex items-center justify-center">
                        {renderSituationIcon(sit.icon, "h-5 w-5")}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-[var(--neo-ink-muted)]">
                        {sit.totalCount} expresiones
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[var(--neo-ink)]">{sit.name}</h3>
                      <p className="text-xs text-[var(--neo-ink-muted)] mt-1 leading-relaxed">
                        {sit.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                    {sit.phrasalVerbCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300">
                        {sit.phrasalVerbCount} phrasal verbs
                      </span>
                    )}
                    {sit.idiomCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-300">
                        {sit.idiomCount} idioms
                      </span>
                    )}
                    {sit.vocabularyCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        {sit.vocabularyCount} vocab
                      </span>
                    )}
                    {sit.falseFriendCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300">
                        {sit.falseFriendCount} falsos amigos
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1 (DETAIL) OR TAB 2 (GENERAL CATALOG) */}
      {((activeTab === "situations" && selectedSituation) || activeTab === "catalog") && (
        <div className="space-y-4">
          {selectedSituation && (
            <div className="neo-raised rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedSituation(null)}
                  className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                  aria-label="Volver a situaciones"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[var(--neo-ink)]">
                    {selectedSituation.name}
                  </h3>
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    {selectedSituation.description}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPendingSceneSlug(selectedSituation.slug);
                  setActiveTab("scenes");
                }}
                className="rounded-xl gap-1.5 shrink-0 self-start sm:self-auto border-[var(--neo-accent)]/40 text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/10"
              >
                <BookOpen className="h-4 w-4" />
                Practicar mini-escena
              </Button>
            </div>
          )}

          {/* Filter bar — single-row horizontal chip scroll on mobile */}
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-0.5 -mx-1 px-1">
              {(
                [
                  { id: "ALL", label: "Todos" },
                  { id: "PHRASAL_VERB", label: "Phrasal Verbs" },
                  { id: "IDIOM", label: "Idioms" },
                  { id: "VOCABULARY", label: "Vocabulario" },
                  { id: "FALSE_FRIEND", label: "Falsos amigos" },
                ] as { id: ExpressionType | "ALL"; label: string }[]
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setTypeFilter(pill.id)}
                  className={`shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    typeFilter === pill.id
                      ? "bg-[var(--neo-accent)] text-white shadow-sm"
                      : "neo-btn text-[var(--neo-ink-muted)]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
              {typeFilter === "FALSE_FRIEND" && (
                <button
                  type="button"
                  onClick={() => setShowFalseFriendsInfo((v) => !v)}
                  title="¿Qué son los falsos amigos?"
                  aria-label="¿Qué son los falsos amigos?"
                  className="shrink-0 h-8 w-8 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 flex items-center justify-center transition-colors"
                >
                  <Info className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeTab === "catalog" && (
                <div className="relative flex-1 md:w-64">
                  <Search className="h-4 w-4 text-[var(--neo-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSearchQuery(next);
                      if (next.trim() && typeFilter !== "ALL") {
                        setTypeFilter("ALL");
                      }
                    }}
                    placeholder="Buscar en todo el catálogo..."
                    className="pl-10 h-10"
                  />
                </div>
              )}
              <ViewModeToggle value={expressionsViewMode} onChange={setExpressionsViewMode} />
            </div>
          </div>

          {/* Optional False Friends explanation card */}
          {typeFilter === "FALSE_FRIEND" && showFalseFriendsInfo && (
            <div className="neo-raised rounded-2xl p-4 border border-rose-500/25 bg-rose-500/[0.04] text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <Info className="h-4 w-4 shrink-0" />
                ¿Qué son los Falsos Amigos (False Friends)?
              </p>
              <p className="text-[var(--neo-ink-muted)] leading-relaxed">
                Son palabras en inglés que se escriben o suenan muy parecido a una palabra en
                español, pero tienen un significado totalmente distinto. Por ejemplo:{" "}
                <strong className="text-[var(--neo-ink)]">actually</strong> no significa
                &ldquo;actualmente&rdquo;, sino <em>en realidad</em>;{" "}
                <strong className="text-[var(--neo-ink)]">embarrassed</strong> significa{" "}
                <em>avergonzado</em> (no embarazada); y{" "}
                <strong className="text-[var(--neo-ink)]">library</strong> es <em>biblioteca</em>{" "}
                (no librería).
              </p>
            </div>
          )}

          {/* Expressions grid */}
          {loadingExpressions ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="neo-raised rounded-2xl p-5 h-56 animate-pulse" />
              ))}
            </div>
          ) : expressions.length === 0 ? (
            <div className="neo-raised rounded-3xl p-10 text-center space-y-2">
              <p className="text-base font-semibold text-[var(--neo-ink)]">
                No se encontraron expresiones con ese filtro.
              </p>
              <p className="text-sm text-[var(--neo-ink-muted)]">
                Prueba otro filtro o agrega una nueva expresión al catálogo.
              </p>
            </div>
          ) : (
            <>
              {expressionsViewMode === "list" ? (
                <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
                  {expressions.map((expr) => {
                    const meta = TYPE_META[expr.type];
                    const isSaved = savedVaultKeys.has(expr.expression.trim().toLowerCase());
                    return (
                      <div
                        key={expr.id}
                        className="px-4 py-3 flex items-center gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.025] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            playExpressionAudio(expr.expression, expr.languageCode, expr.audioUrl)
                          }
                          title="Escuchar"
                          className="h-8 w-8 rounded-full flex items-center justify-center bg-[var(--neo-accent)]/10 text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/20 shrink-0"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-center">
                          <div className="sm:col-span-4 min-w-0 flex items-center gap-2">
                            <span className="font-bold text-sm text-[var(--neo-ink)] truncate">
                              {expr.expression}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <p className="sm:col-span-4 text-xs sm:text-sm text-[var(--neo-ink-muted)] truncate">
                            {expr.meaningEs}
                          </p>
                          <p className="hidden sm:block sm:col-span-4 text-xs italic text-[var(--neo-ink-muted)]/85 truncate">
                            &ldquo;{expr.exampleSentence}&rdquo;
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isSaved}
                          onClick={() => openSaveToVault(expr)}
                          className={`h-8 px-2.5 rounded-xl gap-1 text-xs shrink-0 ${
                            isSaved
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 opacity-100"
                              : ""
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              <span className="hidden sm:inline">Guardado</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3.5 w-3.5 text-[var(--neo-accent)]" />
                              <span className="hidden sm:inline">Guardar</span>
                            </>
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {expressions.map(renderExpressionCard)}
                </div>
              )}

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Mostrando{" "}
                    <span className="font-semibold text-[var(--neo-ink)]">
                      {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalElements)}
                    </span>{" "}
                    de <span className="font-semibold text-[var(--neo-ink)]">{totalElements}</span>{" "}
                    expresiones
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
        </div>
      )}

      {/* TAB 3: FALSE FRIENDS MICRO-QUIZ */}
      {activeTab === "false-friends-quiz" && (
        <div className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-semibold text-[var(--neo-ink-muted)]">
              Entrena tu oído contra palabras trampa
            </span>
            <button
              type="button"
              onClick={() => setShowFalseFriendsInfo((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
            >
              <Info className="h-4 w-4" />
              ¿Qué son los falsos amigos?
            </button>
          </div>

          {showFalseFriendsInfo && (
            <div className="neo-raised rounded-2xl p-4 border border-rose-500/25 bg-rose-500/[0.04] text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <Info className="h-4 w-4 shrink-0" />
                ¿Qué son los Falsos Amigos (False Friends)?
              </p>
              <p className="text-[var(--neo-ink-muted)] leading-relaxed">
                Son palabras en inglés que parecen idénticas a una en español, pero significan otra
                cosa. Ejemplos clásicos: <strong className="text-[var(--neo-ink)]">actually</strong>{" "}
                = <em>en realidad</em> (no actualmente),{" "}
                <strong className="text-[var(--neo-ink)]">fabric</strong> = <em>tela</em> (no
                fábrica), y <strong className="text-[var(--neo-ink)]">carpet</strong> ={" "}
                <em>alfombra</em> (no carpeta).
              </p>
            </div>
          )}

          {loadingExpressions ? (
            <div className="neo-raised rounded-3xl p-8 h-64 animate-pulse" />
          ) : quizItems.length === 0 ? (
            <div className="neo-raised rounded-3xl p-8 text-center">
              <p className="text-sm text-[var(--neo-ink-muted)]">
                No hay falsos amigos cargados todavía.
              </p>
            </div>
          ) : quizFinished ? (
            <div className="neo-raised rounded-3xl p-8 text-center space-y-4">
              <Sparkles className="h-10 w-10 mx-auto text-[var(--neo-gold)]" />
              <h3 className="text-2xl font-extrabold text-[var(--neo-ink)]">¡Quiz completado!</h3>
              <p className="text-base text-[var(--neo-ink-muted)]">
                Acertaste{" "}
                <span className="font-bold text-[var(--neo-accent)]">
                  {quizScore} / {quizItems.length}
                </span>{" "}
                falsos amigos.
              </p>
              <Button onClick={startFalseFriendsQuiz} className="rounded-2xl gap-2 h-11 px-6">
                <RotateCcw className="h-4 w-4" />
                Jugar de nuevo
              </Button>
            </div>
          ) : (
            currentQuizItem && (
              <div className="neo-raised rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--neo-ink-muted)]">
                  <span>
                    Pregunta {quizIndex + 1} de {quizItems.length}
                  </span>
                  <span className="text-[var(--neo-accent)]">Puntaje: {quizScore}</span>
                </div>

                <div className="text-center space-y-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Cuidado con la trampa
                  </span>
                  <div className="flex items-center justify-center gap-2">
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-[var(--neo-ink)]">
                      {currentQuizItem.expression}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        playExpressionAudio(
                          currentQuizItem.expression,
                          currentQuizItem.languageCode,
                          currentQuizItem.audioUrl
                        )
                      }
                      className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center text-[var(--neo-accent)]"
                      aria-label="Escuchar palabra"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-sm text-[var(--neo-ink-muted)] italic">
                    &ldquo;{currentQuizItem.exampleSentence}&rdquo;
                  </p>
                </div>

                <div className="space-y-2.5">
                  {quizOptions.map((opt) => {
                    const isCorrect = opt === currentQuizItem.meaningEs;
                    const isPicked = quizSelected === opt;
                    let style = "neo-btn text-[var(--neo-ink)]";
                    if (quizSelected) {
                      if (isCorrect) {
                        style =
                          "bg-emerald-500/15 border border-emerald-500/50 text-emerald-700 dark:text-emerald-300";
                      } else if (isPicked) {
                        style =
                          "bg-rose-500/15 border border-rose-500/50 text-rose-700 dark:text-rose-300";
                      } else {
                        style = "opacity-50 neo-btn";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={!!quizSelected}
                        onClick={() => handleQuizSelect(opt)}
                        className={`w-full text-left px-4 py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-between gap-2 transition-all ${style}`}
                      >
                        <span>{opt}</span>
                        {quizSelected && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {quizSelected && isPicked && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {quizSelected && (
                  <div className="space-y-3 pt-2 border-t border-border/50">
                    <p className="text-xs text-[var(--neo-ink-muted)]">
                      <span className="font-semibold text-[var(--neo-ink)]">Traducción:</span>{" "}
                      {currentQuizItem.exampleTranslation}
                    </p>
                    {currentQuizItem.nuanceNote && (
                      <p className="text-xs text-[var(--neo-ink-muted)]">
                        <span className="font-semibold text-[var(--neo-ink)]">Tip:</span>{" "}
                        {currentQuizItem.nuanceNote}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openSaveToVault(currentQuizItem)}
                        className="flex-1 h-11 rounded-xl gap-1.5"
                      >
                        <BookmarkPlus className="h-4 w-4" />
                        Guardar en Bóveda
                      </Button>
                      <Button
                        type="button"
                        onClick={handleNextQuiz}
                        className="flex-1 h-11 rounded-xl"
                      >
                        {quizIndex + 1 >= quizItems.length ? "Ver resultado" : "Siguiente"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Save to Vault Modal */}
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

      {/* Create Expression Modal */}
      <Dialog open={editorOpen} onOpenChange={(o) => !o && setEditorOpen(false)}>
        <DialogContent className="neo-raised border border-border max-w-lg rounded-3xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[var(--neo-ink)]">Agregar nueva expresión</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveExpression} className="space-y-3.5 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                  Situación
                </label>
                <select
                  value={formState.situationSlug}
                  onChange={(e) => setFormState({ ...formState, situationSlug: e.target.value })}
                  className="neo-input w-full h-11 px-3 rounded-xl text-sm mt-1"
                  required
                >
                  {situations.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">Tipo</label>
                <select
                  value={formState.type}
                  onChange={(e) =>
                    setFormState({ ...formState, type: e.target.value as ExpressionType })
                  }
                  className="neo-input w-full h-11 px-3 rounded-xl text-sm mt-1"
                >
                  <option value="PHRASAL_VERB">Phrasal Verb</option>
                  <option value="IDIOM">Idiom</option>
                  <option value="VOCABULARY">Vocabulario</option>
                  <option value="FALSE_FRIEND">False Friend</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                  Expresión (EN)
                </label>
                <Input
                  value={formState.expression}
                  onChange={(e) => setFormState({ ...formState, expression: e.target.value })}
                  placeholder="ej. figure out"
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                  Verbo base (opcional)
                </label>
                <Input
                  value={formState.baseVerb}
                  onChange={(e) => setFormState({ ...formState, baseVerb: e.target.value })}
                  placeholder="ej. figure"
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                Significado natural (ES)
              </label>
              <Input
                value={formState.meaningEs}
                onChange={(e) => setFormState({ ...formState, meaningEs: e.target.value })}
                placeholder="ej. descifrar / resolver"
                className="mt-1"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                  Sentido literal / Trampa (opcional)
                </label>
                <Input
                  value={formState.literalMeaning}
                  onChange={(e) => setFormState({ ...formState, literalMeaning: e.target.value })}
                  placeholder="ej. Parece: actualmente"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                  Registro
                </label>
                <select
                  value={formState.register}
                  onChange={(e) =>
                    setFormState({ ...formState, register: e.target.value as ExpressionRegister })
                  }
                  className="neo-input w-full h-11 px-3 rounded-xl text-sm mt-1"
                >
                  <option value="CASUAL">Casual</option>
                  <option value="NEUTRAL">Neutral</option>
                  <option value="FORMAL">Formal</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                Ejemplo en contexto (EN)
              </label>
              <Input
                value={formState.exampleSentence}
                onChange={(e) => setFormState({ ...formState, exampleSentence: e.target.value })}
                placeholder="We need to figure out this bug."
                className="mt-1"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                Traducción del ejemplo (ES)
              </label>
              <Input
                value={formState.exampleTranslation}
                onChange={(e) => setFormState({ ...formState, exampleTranslation: e.target.value })}
                placeholder="Necesitamos resolver este bug."
                className="mt-1"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--neo-ink-muted)]">
                Nota de uso (opcional)
              </label>
              <Input
                value={formState.nuanceNote}
                onChange={(e) => setFormState({ ...formState, nuanceNote: e.target.value })}
                placeholder="Tip corto sobre cuándo usarlo..."
                className="mt-1"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditorOpen(false)}
                className="rounded-xl"
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingForm} className="rounded-xl">
                {savingForm ? "Guardando..." : "Crear"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LearnHubPage;
