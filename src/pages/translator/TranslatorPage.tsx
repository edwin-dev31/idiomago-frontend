import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  History,
  Loader2,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LocalTranslationHistoryItem, RefineTranslationResponse } from "@/types";
import { refineContextualTranslation, translateWithBackend } from "@/lib/api/learningApi";
import {
  TRANSLATOR_LANGUAGES,
  checkPairAvailability,
  clearTranslationHistory,
  detectNativeLanguage,
  getLanguageLabel,
  isNativeTranslatorSupported,
  loadTranslationHistory,
  preloadDefaultLanguagePacks,
  pushTranslationHistory,
  removeTranslationHistoryItems,
  translateWithNativeApi,
} from "@/lib/nativeTranslator";
import { speakText } from "@/lib/audio/speech";
import { DetectedExpression, extractExpressionsAndWords } from "@/lib/expressionDetector";
import { lookupIdiomMeaning } from "@/lib/data/expressionsData";
import { SaveToVaultInitialValues, SaveToVaultModal } from "@/components/vault/SaveToVaultModal";

const makeTranslationKey = (text: string, src: string, tgt: string) =>
  `${src}|${tgt}|${text.trim()}`;

const TranslatorPage: React.FC = () => {
  const nativeSupported = useMemo(() => isNativeTranslatorSupported(), []);

  const [sourceLang, setSourceLang] = useState("auto");
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState("es");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [translating, setTranslating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [refinedResult, setRefinedResult] = useState<RefineTranslationResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const latestRequestIdRef = useRef(0);
  const lastTranslatedKeyRef = useRef("");
  const inFlightKeyRef = useRef("");

  // Clean download modal state for non-preloaded language packs
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [downloadPairLabel, setDownloadPairLabel] = useState("");
  const [downloadProgress, setDownloadProgress] = useState(0);

  const [history, setHistory] = useState<LocalTranslationHistoryItem[]>(() =>
    loadTranslationHistory()
  );
  const [selectingHistory, setSelectingHistory] = useState(false);
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Set<string>>(() => new Set());

  const toggleExpandHistory = (id: string) => {
    setExpandedHistoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveInitialValues, setSaveInitialValues] = useState<SaveToVaultInitialValues | undefined>(
    undefined
  );
  const [savedVaultKeys, setSavedVaultKeys] = useState<Set<string>>(() => new Set());
  const [selectedFragment, setSelectedFragment] = useState("");

  useEffect(() => {
    if (nativeSupported) {
      preloadDefaultLanguagePacks();
    }
  }, [nativeSupported]);

  const recordInHistory = useCallback(
    (srcText: string, trText: string, srcCode: string, tgtCode: string) => {
      const cleanSrc = srcText.trim();
      const cleanTr = trText.trim();
      if (!cleanSrc || !cleanTr) return;
      const updatedHistory = pushTranslationHistory({
        sourceLang: srcCode,
        targetLang: tgtCode,
        sourceText: cleanSrc,
        translatedText: cleanTr,
      });
      setHistory(updatedHistory);
    },
    []
  );

  const runTranslation = useCallback(
    async (
      textToTranslate: string,
      src: string,
      tgt: string,
      allowDownloadModal: boolean,
      saveToHistory = false
    ) => {
      const trimmed = textToTranslate.trim();
      if (!trimmed) {
        setTranslatedText("");
        setErrorMsg(null);
        lastTranslatedKeyRef.current = "";
        inFlightKeyRef.current = "";
        return;
      }

      const key = makeTranslationKey(trimmed, src, tgt);
      if (inFlightKeyRef.current === key) {
        return;
      }
      if (!nativeSupported && lastTranslatedKeyRef.current === key) {
        return;
      }

      const requestId = ++latestRequestIdRef.current;
      inFlightKeyRef.current = key;
      setErrorMsg(null);

      const runBackendFallback = async () => {
        if (src !== "auto" && src === tgt) {
          if (requestId !== latestRequestIdRef.current) return;
          setTranslatedText(trimmed);
          setDetectedLang(src);
          lastTranslatedKeyRef.current = key;
          return;
        }

        const directIdiomMeaning = lookupIdiomMeaning(trimmed, tgt);
        if (directIdiomMeaning && src !== "auto") {
          if (requestId !== latestRequestIdRef.current) return;
          setTranslatedText(directIdiomMeaning);
          setDetectedLang(src);
          lastTranslatedKeyRef.current = key;
          if (saveToHistory) {
            recordInHistory(trimmed, directIdiomMeaning, src, tgt);
          }
          return;
        }

        setTranslating(true);
        try {
          const result = await translateWithBackend({
            text: trimmed,
            sourceLang: src,
            targetLang: tgt,
          });
          if (requestId !== latestRequestIdRef.current) return;
          setTranslatedText(result.translatedText);
          setDetectedLang(result.detectedSourceLang);
          lastTranslatedKeyRef.current = key;

          if (saveToHistory) {
            recordInHistory(trimmed, result.translatedText, result.detectedSourceLang, tgt);
          }
        } catch {
          if (requestId !== latestRequestIdRef.current) return;
          lastTranslatedKeyRef.current = "";
          setErrorMsg("Could not translate right now. Please try again.");
        } finally {
          if (inFlightKeyRef.current === key) {
            inFlightKeyRef.current = "";
          }
          if (requestId === latestRequestIdRef.current) {
            setTranslating(false);
            setDownloadModalOpen(false);
          }
        }
      };

      if (!nativeSupported) {
        await runBackendFallback();
        return;
      }

      let resolvedSource = src;
      if (src === "auto") {
        const detected = await detectNativeLanguage(trimmed);
        if (requestId !== latestRequestIdRef.current) {
          if (inFlightKeyRef.current === key) inFlightKeyRef.current = "";
          return;
        }
        resolvedSource = detected || (tgt === "en" ? "es" : "en");
      }

      if (resolvedSource === tgt) {
        if (inFlightKeyRef.current === key) inFlightKeyRef.current = "";
        if (requestId !== latestRequestIdRef.current) return;
        setTranslatedText(trimmed);
        setDetectedLang(resolvedSource);
        lastTranslatedKeyRef.current = key;
        return;
      }

      const availability = await checkPairAvailability(resolvedSource, tgt);
      if (requestId !== latestRequestIdRef.current) {
        if (inFlightKeyRef.current === key) inFlightKeyRef.current = "";
        return;
      }
      if (availability === "unavailable" || availability === "unsupported") {
        await runBackendFallback();
        return;
      }

      const needsDownload = availability === "downloadable" || availability === "downloading";

      // If auto-translating on typing and pack is not yet downloaded, wait for explicit button click
      if (needsDownload && !allowDownloadModal) {
        if (inFlightKeyRef.current === key) inFlightKeyRef.current = "";
        return;
      }

      if (needsDownload) {
        setDownloadPairLabel(`${getLanguageLabel(resolvedSource)} → ${getLanguageLabel(tgt)}`);
        setDownloadProgress(0);
        setDownloadModalOpen(true);
      }

      setTranslating(true);
      try {
        // Direct natural meaning if the user typed an exact idiom (e.g. "piece of cake")
        const directIdiomMeaning = lookupIdiomMeaning(trimmed, tgt);
        if (directIdiomMeaning) {
          if (requestId !== latestRequestIdRef.current) return;
          setTranslatedText(directIdiomMeaning);
          setDetectedLang(resolvedSource);
          lastTranslatedKeyRef.current = key;
          if (saveToHistory) {
            recordInHistory(trimmed, directIdiomMeaning, resolvedSource, tgt);
          }
          return;
        }

        const result = await translateWithNativeApi(trimmed, resolvedSource, tgt, (pct) =>
          setDownloadProgress(pct)
        );
        if (requestId !== latestRequestIdRef.current) return;
        setTranslatedText(result.translatedText);
        setDetectedLang(result.detectedSourceLang);
        lastTranslatedKeyRef.current = key;

        if (saveToHistory) {
          recordInHistory(trimmed, result.translatedText, result.detectedSourceLang, tgt);
        }
      } catch (err: unknown) {
        if (requestId !== latestRequestIdRef.current) return;
        const errMsg = err instanceof Error ? err.message : "";
        if (errMsg === "PAIR_UNAVAILABLE" || errMsg === "NATIVE_UNSUPPORTED") {
          setDownloadModalOpen(false);
          await runBackendFallback();
          return;
        }
        lastTranslatedKeyRef.current = "";
        setErrorMsg("Could not translate right now. Please try again.");
      } finally {
        if (inFlightKeyRef.current === key) {
          inFlightKeyRef.current = "";
        }
        if (requestId === latestRequestIdRef.current) {
          setTranslating(false);
          setDownloadModalOpen(false);
        }
      }
    },
    [nativeSupported, recordInHistory]
  );

  // Instant debounced auto-translation (works for both native API and backend fallback)
  useEffect(() => {
    setRefinedResult(null);
    if (!sourceText.trim()) {
      setTranslatedText("");
      setErrorMsg(null);
      lastTranslatedKeyRef.current = "";
      return;
    }
    const timer = setTimeout(() => {
      runTranslation(sourceText, sourceLang, targetLang, false, false);
    }, 550);
    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang, runTranslation]);

  // Record in Recent Translations only after 3 seconds of complete inactivity
  useEffect(() => {
    const cleanSrc = sourceText.trim();
    const cleanTr = translatedText.trim();
    if (!cleanSrc || !cleanTr || translating) return;

    const idleTimer = setTimeout(() => {
      const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;
      recordInHistory(cleanSrc, cleanTr, effectiveSource, targetLang);
    }, 3000);

    return () => clearTimeout(idleTimer);
  }, [
    sourceText,
    translatedText,
    translating,
    sourceLang,
    detectedLang,
    targetLang,
    recordInHistory,
  ]);

  const handleManualTranslate = () => {
    runTranslation(sourceText, sourceLang, targetLang, true, true);
  };

  // Trigger download modal smoothly if user picks a non-cached target language (native),
  // or translate immediately via backend fallback if text is already present
  const handleSelectLanguage = async (nextSource: string, nextTarget: string) => {
    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    lastTranslatedKeyRef.current = "";
    if (nextSource === "auto") {
      setDetectedLang(null);
    }

    if (!nativeSupported) {
      if (sourceText.trim()) {
        await runTranslation(sourceText, nextSource, nextTarget, true, false);
      }
      return;
    }

    const effectiveSource = nextSource === "auto" ? detectedLang || "en" : nextSource;
    if (effectiveSource === nextTarget) return;

    const availability = await checkPairAvailability(effectiveSource, nextTarget);
    if (availability === "downloadable" || availability === "downloading") {
      setDownloadPairLabel(
        `${getLanguageLabel(effectiveSource)} → ${getLanguageLabel(nextTarget)}`
      );
      setDownloadProgress(0);
      setDownloadModalOpen(true);
      try {
        await translateWithNativeApi(
          sourceText.trim() || "hello",
          effectiveSource,
          nextTarget,
          (pct) => setDownloadProgress(pct)
        );
        if (sourceText.trim()) {
          await runTranslation(sourceText, nextSource, nextTarget, true);
        }
      } catch {
        setErrorMsg("No se pudo descargar el paquete de idioma en este momento.");
      } finally {
        setDownloadModalOpen(false);
      }
    }
  };

  const handleSwap = () => {
    const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;
    const currentOut = refinedResult ? refinedResult.refinedTranslation : translatedText;
    setRefinedResult(null);
    setSourceLang(targetLang);
    setTargetLang(effectiveSource);
    setSourceText(currentOut);
    setTranslatedText(sourceText);
    setDetectedLang(null);
    lastTranslatedKeyRef.current = currentOut.trim()
      ? makeTranslationKey(currentOut, targetLang, effectiveSource)
      : "";
  };

  const displayedTranslation = refinedResult ? refinedResult.refinedTranslation : translatedText;

  const handleRefineContextual = async () => {
    const cleanSrc = sourceText.trim();
    if (!cleanSrc || !translatedText || refining) return;

    const requestId = latestRequestIdRef.current;
    const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;
    setRefining(true);
    try {
      const res = await refineContextualTranslation({
        text: cleanSrc,
        sourceLang: effectiveSource,
        targetLang,
        draftTranslation: translatedText,
      });
      if (requestId !== latestRequestIdRef.current) return;
      setRefinedResult(res);
      recordInHistory(cleanSrc, res.refinedTranslation, effectiveSource, targetLang);
    } catch {
      if (requestId === latestRequestIdRef.current) {
        toast.error("Could not refine contextual translation right now.");
      }
    } finally {
      if (requestId === latestRequestIdRef.current) {
        setRefining(false);
      }
    }
  };

  const openSaveFull = () => {
    const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;
    recordInHistory(sourceText, displayedTranslation, effectiveSource, targetLang);
    setSaveInitialValues({
      sourceLanguageCode: effectiveSource,
      targetLanguageCode: targetLang,
      sourceText: sourceText.trim(),
      translatedText: displayedTranslation.trim(),
      studyEnabled: true,
    });
    setSaveModalOpen(true);
  };

  const handleSaveFragmentFromPhrase = async (
    fragment: string,
    kind: "EXPRESSION" | "WORD",
    idiomaticMeaning?: string
  ) => {
    const cleanFragment = fragment.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").trim();
    if (!cleanFragment) return;
    const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;

    let fragmentTranslation =
      idiomaticMeaning || lookupIdiomMeaning(cleanFragment, targetLang) || "";

    if (!fragmentTranslation) {
      if (nativeSupported) {
        try {
          const res = await translateWithNativeApi(cleanFragment, effectiveSource, targetLang);
          fragmentTranslation = res.translatedText;
        } catch {
          try {
            const res = await translateWithBackend({
              text: cleanFragment,
              sourceLang: effectiveSource,
              targetLang,
            });
            fragmentTranslation = res.translatedText;
          } catch {
            fragmentTranslation = "";
          }
        }
      } else {
        try {
          const res = await translateWithBackend({
            text: cleanFragment,
            sourceLang: effectiveSource,
            targetLang,
          });
          fragmentTranslation = res.translatedText;
        } catch {
          fragmentTranslation = "";
        }
      }
    }

    const inferredKind: "EXPRESSION" | "WORD" =
      kind === "EXPRESSION" || cleanFragment.split(/\s+/).length >= 2 ? "EXPRESSION" : "WORD";

    setSaveInitialValues({
      itemType: inferredKind,
      sourceLanguageCode: effectiveSource,
      targetLanguageCode: targetLang,
      sourceText: cleanFragment,
      translatedText: fragmentTranslation,
      contextSentence: sourceText.trim(),
      studyEnabled: true,
    });
    setSaveModalOpen(true);
  };

  const detectedChips: DetectedExpression[] = useMemo(() => {
    if (!translatedText) return [];
    return extractExpressionsAndWords(sourceText, targetLang);
  }, [sourceText, translatedText, targetLang]);

  const idiomNotes = useMemo(
    () => detectedChips.filter((c) => c.kind === "EXPRESSION" && c.meaning),
    [detectedChips]
  );

  const handleTextSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const raw = el.value.slice(el.selectionStart, el.selectionEnd).trim();
    if (raw.length >= 2 && raw.length < sourceText.trim().length) {
      setSelectedFragment(raw);
    } else {
      setSelectedFragment("");
    }
  };

  const handleCopy = async () => {
    if (!displayedTranslation) return;
    const effectiveSource = sourceLang === "auto" ? detectedLang || "en" : sourceLang;
    recordInHistory(sourceText, displayedTranslation, effectiveSource, targetLang);
    await navigator.clipboard.writeText(displayedTranslation);
    toast.success("Translation copied");
  };

  const handleClearHistory = () => {
    clearTranslationHistory();
    setHistory([]);
    setSelectingHistory(false);
    setSelectedHistoryIds([]);
    toast.success("Local history cleared");
  };

  const handleDeleteHistoryItem = (id: string) => {
    const next = removeTranslationHistoryItems([id]);
    setHistory(next);
    setSelectedHistoryIds((prev) => prev.filter((itemId) => itemId !== id));
    if (next.length === 0) {
      setSelectingHistory(false);
    }
  };

  const toggleHistorySelection = (id: string) => {
    setSelectedHistoryIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleDeleteSelectedHistory = () => {
    if (selectedHistoryIds.length === 0) return;
    const count = selectedHistoryIds.length;
    const next = removeTranslationHistoryItems(selectedHistoryIds);
    setHistory(next);
    setSelectedHistoryIds([]);
    setSelectingHistory(false);
    toast.success(
      count === 1 ? "Removed 1 recent translation" : `Removed ${count} recent translations`
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-8">
      {/* Unified Wide Translator Workspace */}
      <div className="neo-raised rounded-3xl overflow-hidden">
        {/* Integrated Language Header Bar */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-border/60 px-4 md:px-6 h-14 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <select
              value={sourceLang}
              onChange={(e) => handleSelectLanguage(e.target.value, targetLang)}
              className="bg-transparent text-sm md:text-base font-semibold text-[var(--neo-ink)] focus:outline-none cursor-pointer truncate max-w-full"
            >
              <option value="auto" className="bg-popover text-popover-foreground">
                {detectedLang ? `Auto · ${getLanguageLabel(detectedLang)}` : "Auto-detect"}
              </option>
              {TRANSLATOR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-popover text-popover-foreground">
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap languages"
            aria-label="Swap languages"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between gap-2 min-w-0 pl-2">
            <select
              value={targetLang}
              onChange={(e) => handleSelectLanguage(sourceLang, e.target.value)}
              className="bg-transparent text-sm md:text-base font-semibold text-[var(--neo-accent)] focus:outline-none cursor-pointer truncate max-w-full"
            >
              {TRANSLATOR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-popover text-popover-foreground">
                  {l.label}
                </option>
              ))}
            </select>

            <Button
              type="button"
              size="sm"
              onClick={handleManualTranslate}
              disabled={translating || !sourceText.trim()}
              className="rounded-xl px-4 h-8 text-xs shrink-0"
            >
              {translating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Translate"}
            </Button>
          </div>
        </div>

        {/* Dual-Pane Writing & Output Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-border/60">
          {/* Source pane */}
          <div className="p-4 sm:p-5 md:p-7 flex flex-col justify-between min-h-[155px] md:min-h-[300px] relative">
            <div className="flex-1 flex items-start gap-2">
              <textarea
                value={sourceText}
                onChange={(e) => {
                  const next = e.target.value;
                  latestRequestIdRef.current += 1;
                  lastTranslatedKeyRef.current = "";
                  inFlightKeyRef.current = "";
                  setSourceText(next);
                  setTranslatedText("");
                  setSelectedFragment("");
                  setErrorMsg(null);
                  if (sourceLang === "auto") {
                    setDetectedLang(null);
                  }
                }}
                onSelect={handleTextSelect}
                onBlur={(e) => {
                  const nextFocus = e.relatedTarget as HTMLElement | null;
                  if (nextFocus?.closest("[data-skip-blur-translate='true']")) {
                    return;
                  }
                  if (!nativeSupported && sourceText.trim()) {
                    runTranslation(sourceText, sourceLang, targetLang, true, false);
                    return;
                  }
                  if (sourceText.trim() && translatedText.trim()) {
                    const effectiveSource =
                      sourceLang === "auto" ? detectedLang || "en" : sourceLang;
                    recordInHistory(sourceText, translatedText, effectiveSource, targetLang);
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    handleManualTranslate();
                  }
                }}
                placeholder="Type or paste a word, expression, or sentence..."
                className="w-full h-full min-h-[105px] md:min-h-[230px] bg-transparent resize-none text-lg md:text-2xl font-normal text-[var(--neo-ink)] placeholder:text-[var(--neo-ink-muted)]/50 focus:outline-none leading-relaxed"
              />
              {sourceText && (
                <button
                  type="button"
                  data-skip-blur-translate="true"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    latestRequestIdRef.current += 1;
                    lastTranslatedKeyRef.current = "";
                    inFlightKeyRef.current = "";
                    setSourceText("");
                    setTranslatedText("");
                    setRefinedResult(null);
                    setErrorMsg(null);
                  }}
                  title="Clear text"
                  aria-label="Clear text"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border/30 text-xs text-[var(--neo-ink-muted)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!sourceText.trim()}
                  onClick={() =>
                    speakText(
                      sourceText,
                      sourceLang === "auto" ? detectedLang || undefined : sourceLang
                    )
                  }
                  className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-35 transition-colors"
                  title="Listen"
                >
                  <Volume2 className="h-4 w-4 text-[var(--neo-accent)]" />
                </button>
                <span className="hidden sm:inline opacity-75">Ctrl + Enter</span>
              </div>
              <span className="tabular-nums opacity-75">{sourceText.length} chars</span>
            </div>
          </div>

          {/* Target pane */}
          <div className="p-4 sm:p-5 md:p-7 flex flex-col justify-between min-h-[155px] md:min-h-[300px] bg-black/[0.015] dark:bg-white/[0.015]">
            <div className="flex-1">
              {errorMsg ? (
                <div className="flex items-start gap-2.5 text-amber-600 dark:text-amber-400 text-sm md:text-base">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{errorMsg}</p>
                </div>
              ) : displayedTranslation ? (
                <div className="space-y-4">
                  {refinedResult && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 px-2.5 py-0.5 rounded-full">
                        <Sparkles className="h-3 w-3" />
                        Contextual
                      </span>
                      <button
                        type="button"
                        onClick={() => setRefinedResult(null)}
                        className="text-[11px] text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] transition-colors"
                      >
                        Show draft
                      </button>
                    </div>
                  )}

                  <p className="text-lg md:text-2xl font-normal text-[var(--neo-ink)] leading-relaxed whitespace-pre-wrap">
                    {displayedTranslation}
                  </p>

                  {refinedResult
                    ? (refinedResult.idioms.length > 0 || refinedResult.nuanceNote) && (
                        <div className="space-y-1.5 pt-2.5 border-t border-border/40">
                          {refinedResult.idioms.length > 0 && (
                            <>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]/80">
                                Expressions in this context
                              </p>
                              {refinedResult.idioms.map((item) => (
                                <div
                                  key={item.expression}
                                  className="flex items-start gap-2 text-xs md:text-sm text-[var(--neo-ink-muted)]"
                                >
                                  <Sparkles className="h-3.5 w-3.5 text-[var(--neo-accent)] shrink-0 mt-0.5" />
                                  <span>
                                    <strong className="text-[var(--neo-ink)]">
                                      {item.expression}
                                    </strong>
                                    {" → "}
                                    <span className="text-[var(--neo-accent)] font-medium">
                                      {item.meaning}
                                    </span>
                                  </span>
                                </div>
                              ))}
                            </>
                          )}
                          {refinedResult.nuanceNote && (
                            <p className="text-xs text-[var(--neo-ink-muted)] italic pt-0.5">
                              {refinedResult.nuanceNote}
                            </p>
                          )}
                        </div>
                      )
                    : idiomNotes.length > 0 && (
                        <div className="space-y-1.5 pt-2.5 border-t border-border/40">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]/80">
                            Possible idiomatic meaning (depending on context)
                          </p>
                          {idiomNotes.map((note) => (
                            <div
                              key={note.text}
                              className="flex items-start gap-2 text-xs md:text-sm text-[var(--neo-ink-muted)]"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-[var(--neo-accent)] shrink-0 mt-0.5" />
                              <span>
                                <strong className="text-[var(--neo-ink)]">{note.text}</strong>
                                {" → "}
                                <span className="text-[var(--neo-accent)] font-medium">
                                  {note.meaning}
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                </div>
              ) : translating ? (
                <p className="text-lg md:text-2xl text-[var(--neo-ink-muted)]/60 animate-pulse">
                  Translating...
                </p>
              ) : (
                <p className="text-lg md:text-2xl text-[var(--neo-ink-muted)]/40">Translation</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-4 border-t border-border/30">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!displayedTranslation}
                  onClick={() => speakText(displayedTranslation, targetLang)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-35 transition-colors"
                  title="Listen to translation"
                >
                  <Volume2 className="h-4 w-4 text-[var(--neo-accent)]" />
                </button>
                <button
                  type="button"
                  disabled={!displayedTranslation}
                  onClick={handleCopy}
                  className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-35 transition-colors"
                  title="Copy translation"
                >
                  <Copy className="h-4 w-4 text-[var(--neo-ink-muted)]" />
                </button>
              </div>

              {displayedTranslation && (
                <div className="flex items-center gap-2">
                  {!refinedResult && (
                    <button
                      type="button"
                      disabled={refining || translating}
                      onClick={handleRefineContextual}
                      title="Refine contextual translation"
                      className="h-9 px-3.5 rounded-xl border border-[var(--neo-accent)]/35 bg-[var(--neo-accent)]/5 hover:bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                    >
                      {refining ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Refining...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          Refine
                        </>
                      )}
                    </button>
                  )}
                  {(() => {
                    const isAlreadySaved = savedVaultKeys.has(sourceText.trim().toLowerCase());
                    return (
                      <Button
                        type="button"
                        disabled={isAlreadySaved}
                        onClick={openSaveFull}
                        className={`rounded-xl px-5 h-9 gap-2 text-sm ${
                          isAlreadySaved
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 opacity-100"
                            : ""
                        }`}
                      >
                        {isAlreadySaved ? (
                          <>
                            <Check className="h-4 w-4" />
                            Saved in Vault
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-4 w-4" />
                            Save to Vault
                          </>
                        )}
                      </Button>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Detected expressions/idioms, selected text capture & individual words */}
      {(selectedFragment || detectedChips.length > 0) && (
        <div className="space-y-2.5 px-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
            Save an expression or word keeping this sentence as context
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedFragment && (
              <button
                type="button"
                onClick={() => handleSaveFragmentFromPhrase(selectedFragment, "EXPRESSION")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--neo-accent)] text-white shadow-sm hover:brightness-105 transition-all"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save selected: &ldquo;{selectedFragment}&rdquo;
              </button>
            )}

            {detectedChips.map((chip) => (
              <button
                key={`${chip.kind}-${chip.text}`}
                type="button"
                onClick={() => handleSaveFragmentFromPhrase(chip.text, chip.kind, chip.meaning)}
                title={chip.meaning ? `Meaning: ${chip.meaning}` : undefined}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors border ${
                  chip.kind === "EXPRESSION"
                    ? "border-[var(--neo-accent)]/50 bg-[var(--neo-accent)]/10 text-[var(--neo-accent)] font-semibold hover:bg-[var(--neo-accent)]/15"
                    : "border-border/70 text-[var(--neo-ink)] hover:border-[var(--neo-accent)] hover:text-[var(--neo-accent)]"
                }`}
              >
                {chip.kind === "EXPRESSION" && <Sparkles className="h-3 w-3" />}+ {chip.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Local recent history */}
      {history.length > 0 && (
        <div className="space-y-3 pt-2 px-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              Recent translations
            </h3>

            <div className="flex items-center gap-3">
              {selectingHistory ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const visibleIds = history.slice(0, 9).map((h) => h.id);
                      const allSelected = visibleIds.every((id) => selectedHistoryIds.includes(id));
                      setSelectedHistoryIds(allSelected ? [] : visibleIds);
                    }}
                    className="text-xs text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] transition-colors"
                  >
                    {history.slice(0, 9).every((h) => selectedHistoryIds.includes(h.id))
                      ? "Deselect all"
                      : "Select all"}
                  </button>
                  <button
                    type="button"
                    disabled={selectedHistoryIds.length === 0}
                    onClick={handleDeleteSelectedHistory}
                    className="text-xs font-medium text-rose-500 hover:text-rose-600 disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete ({selectedHistoryIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectingHistory(false);
                      setSelectedHistoryIds([]);
                    }}
                    className="text-xs text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] transition-colors"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  {history.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectingHistory(true);
                        setSelectedHistoryIds([]);
                      }}
                      className="text-xs text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] inline-flex items-center gap-1 transition-colors"
                    >
                      <CheckSquare className="h-3.5 w-3.5" /> Select
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-xs text-[var(--neo-ink-muted)] hover:text-rose-500 inline-flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear all
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
            {history.slice(0, 9).map((entry) => {
              const isSelected = selectedHistoryIds.includes(entry.id);
              const isExpanded = expandedHistoryIds.has(entry.id);
              const isLong = entry.sourceText.length > 36 || entry.translatedText.length > 36;
              return (
                <div
                  key={entry.id}
                  className={`group flex items-start justify-between gap-2.5 px-4 py-3 rounded-2xl border transition-colors ${
                    isSelected
                      ? "border-[var(--neo-accent)] bg-[var(--neo-accent)]/5"
                      : isExpanded
                        ? "border-[var(--neo-accent)]/40 bg-black/[0.02] dark:bg-white/[0.03]"
                        : "border-border/60 hover:border-border"
                  }`}
                >
                  {selectingHistory && (
                    <button
                      type="button"
                      aria-label={isSelected ? "Deseleccionar" : "Seleccionar"}
                      onClick={() => toggleHistorySelection(entry.id)}
                      className={`mt-0.5 h-4 w-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        isSelected
                          ? "bg-[var(--neo-accent)] border-[var(--neo-accent)] text-white"
                          : "border-border hover:border-[var(--neo-accent)]"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (selectingHistory) {
                        toggleHistorySelection(entry.id);
                        return;
                      }
                      setRefinedResult(null);
                      setSourceLang(entry.sourceLang);
                      setTargetLang(entry.targetLang);
                      setSourceText(entry.sourceText);
                      setTranslatedText(entry.translatedText);
                      setDetectedLang(entry.sourceLang);
                      lastTranslatedKeyRef.current = makeTranslationKey(
                        entry.sourceText,
                        entry.sourceLang,
                        entry.targetLang
                      );
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p
                      className={`text-sm font-medium text-[var(--neo-ink)] ${
                        isExpanded ? "whitespace-pre-wrap break-words leading-snug" : "truncate"
                      }`}
                    >
                      {entry.sourceText}
                    </p>
                    <p
                      className={`text-xs text-[var(--neo-ink-muted)] mt-1 ${
                        isExpanded ? "whitespace-pre-wrap break-words leading-relaxed" : "truncate"
                      }`}
                    >
                      {entry.translatedText}
                    </p>
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]/75 mt-1">
                      {entry.sourceLang} → {entry.targetLang}
                    </span>
                  </button>

                  {!selectingHistory && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      {isLong && (
                        <button
                          type="button"
                          title={isExpanded ? "Collapse sentence" : "Show full sentence"}
                          aria-label={isExpanded ? "Collapse sentence" : "Show full sentence"}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleExpandHistory(entry.id);
                          }}
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        title="Save to Vault"
                        onClick={() => {
                          setSaveInitialValues({
                            sourceLanguageCode: entry.sourceLang,
                            targetLanguageCode: entry.targetLang,
                            sourceText: entry.sourceText,
                            translatedText: entry.translatedText,
                            studyEnabled: true,
                          });
                          setSaveModalOpen(true);
                        }}
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/10 transition-colors"
                      >
                        <BookmarkPlus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Remove from recent"
                        aria-label="Remove from recent"
                        onClick={() => handleDeleteHistoryItem(entry.id)}
                        className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--neo-ink-muted)] hover:text-rose-500 hover:bg-rose-500/10 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Language Pack Download Popup */}
      <Dialog open={downloadModalOpen} onOpenChange={() => {}}>
        <DialogContent className="neo-raised border border-border rounded-3xl p-7 max-w-sm text-center">
          <DialogHeader>
            <DialogTitle className="sr-only">Downloading language pack</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[var(--neo-accent)]/12 flex items-center justify-center text-[var(--neo-accent)]">
              <Download className="h-6 w-6 animate-bounce" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-[var(--neo-ink)]">Preparando idioma</h3>
              <p className="text-xs font-semibold text-[var(--neo-accent)]">{downloadPairLabel}</p>
              <p className="text-xs text-[var(--neo-ink-muted)] pt-1">
                Descargando paquete local en tu navegador por única vez…
              </p>
            </div>
            <div className="w-full space-y-1.5 pt-1">
              <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[var(--neo-accent)] transition-all duration-300"
                  style={{ width: `${Math.max(8, downloadProgress)}%` }}
                />
              </div>
              <p className="text-xs font-medium tabular-nums text-[var(--neo-ink-muted)]">
                {downloadProgress > 0 ? `${downloadProgress}%` : "Iniciando..."}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <SaveToVaultModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        initialValues={saveInitialValues}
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

export default TranslatorPage;
