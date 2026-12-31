import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Brain, Loader2, PenSquare, RotateCcw, Sparkles } from "lucide-react";
import SaveMultipleWordForm from "@/components/layout/SaveMultipleWordForm";
import SaveCustomWordForm from "@/components/layout/SaveCustomWordForm";
import { Visibility, Word } from "@/types";
import { useSearchWords } from "@/lib/hooks/Search/useSearchWords";
import { FlashCardNavigation } from "@/pages/seachWord/flashcard/FlashCardNavigation";
import WordCard from "@/components/wordCard/WordCard";
import { addFavorite, deleteFavorite } from "@/lib/hooks/Favorites/useFavoriteActions";
import { changeImage } from "@/lib/hooks/Words/useChangeImage";

type CreateMode = "ai" | "manual";

const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode: CreateMode = searchParams.get("mode") === "manual" ? "manual" : "ai";
  const [mode, setMode] = useState<CreateMode>(initialMode);

  const { saveMultiple, saveSingle, loading } = useSearchWords();
  const userId = localStorage.getItem("userId");

  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentWord = words[currentIndex];
  const hasResultsPanel = loading || words.length > 0;

  useEffect(() => {
    const paramMode = searchParams.get("mode");
    if (paramMode === "manual") setMode("manual");
    else if (paramMode === "ai") setMode("ai");
  }, [searchParams]);

  const switchMode = (next: CreateMode) => {
    setMode(next);
    setSearchParams(next === "manual" ? { mode: "manual" } : {}, { replace: true });
  };

  const handleSaveMultiple = async (
    searchWord: string,
    languageCodes: string[],
    category: number
  ) => {
    const results = await saveMultiple(searchWord, languageCodes, category);
    setWords(results);
    setCurrentIndex(0);
  };

  const handleSaveSingle = async (wordData: {
    user: number;
    word: string;
    languageCode: string;
    categoryId: number;
    description: string;
    example: string;
    visibility: Visibility;
  }) => {
    const results = await saveSingle(wordData);
    if (results) {
      setWords(results);
      setCurrentIndex(0);
    }
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + words.length) % words.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % words.length);
  };

  const handleFavoriteToggle = async (id: number, isFavorite: boolean) => {
    if (!userId) return;

    try {
      if (isFavorite) await deleteFavorite(id);
      else await addFavorite(id);

      setWords((prev) =>
        prev.map((w) => (w.wordTranslationId === id ? { ...w, isFavorite: !isFavorite } : w))
      );
    } catch (err) {
      console.error("Error updating favorite:", err);
    }
  };

  const handleChangeImage = async (id: number) => {
    const newUrl = await changeImage(id);
    if (newUrl) {
      setWords((prev) =>
        prev.map((w) => (w.wordTranslationId === id ? { ...w, imageUrl: newUrl } : w))
      );
    }
  };

  return (
    <div
      className={`mx-auto py-4 sm:py-6 pb-12 transition-all duration-300 ${
        hasResultsPanel ? "max-w-5xl" : "max-w-xl"
      }`}
    >
      {/* Fixed header (never changes height between tabs) */}
      <div className={`mb-5 space-y-1 ${hasResultsPanel ? "text-left" : "text-center"}`}>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--neo-ink)] tracking-tight">
          Create Cards
        </h1>
        <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
          Generate multi-language flashcards with AI or create a custom card manually.
        </p>
      </div>

      <div
        className={
          hasResultsPanel ? "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" : "w-full"
        }
      >
        {/* Creation form card — fixed min-height so switching tabs never jumps */}
        <div
          className={`neo-raised rounded-3xl p-5 sm:p-6 flex flex-col gap-5 min-h-[420px] ${
            hasResultsPanel ? "lg:col-span-5" : "w-full"
          }`}
        >
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] border border-border/50">
            <button
              type="button"
              onClick={() => switchMode("ai")}
              className={`py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === "ai"
                  ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                  : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              Generate with AI
            </button>
            <button
              type="button"
              onClick={() => switchMode("manual")}
              className={`py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === "manual"
                  ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                  : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              <PenSquare className="h-3.5 w-3.5" />
              Create manually
            </button>
          </div>

          {mode === "ai" ? (
            <SaveMultipleWordForm onSearch={handleSaveMultiple} />
          ) : (
            <SaveCustomWordForm onSearch={handleSaveSingle} />
          )}
        </div>

        {/* Results panel — only mounted when loading or when cards were created */}
        {hasResultsPanel && (
          <div className="lg:col-span-7 space-y-4">
            {loading ? (
              <div className="neo-raised rounded-3xl p-10 flex flex-col items-center justify-center text-center gap-3 min-h-[340px]">
                <Loader2 className="h-8 w-8 text-[var(--neo-accent)] animate-spin" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[var(--neo-ink)]">
                    {mode === "ai" ? "Generating cards with AI..." : "Saving your card..."}
                  </p>
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Preparing translations, examples, and image
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--neo-ink)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--neo-accent)]" />
                    {words.length === 1
                      ? "1 card created"
                      : `${currentIndex + 1} of ${words.length} cards`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setWords([]);
                      setCurrentIndex(0);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear view
                  </button>
                </div>

                <div className="flex justify-center">
                  {words.length > 1 ? (
                    <FlashCardNavigation onPrevious={handlePrevious} onNext={handleNext}>
                      <WordCard
                        word={currentWord}
                        onFavoriteToggle={() =>
                          handleFavoriteToggle(
                            currentWord.wordTranslationId,
                            currentWord.isFavorite
                          )
                        }
                        onChangeImage={() => handleChangeImage(currentWord.wordTranslationId)}
                        onDelete={() => {
                          setWords((prev) => {
                            const newWords = prev.filter(
                              (w) => w.wordTranslationId !== currentWord.wordTranslationId
                            );
                            if (currentIndex >= newWords.length) {
                              setCurrentIndex(newWords.length - 1 >= 0 ? newWords.length - 1 : 0);
                            }
                            return newWords;
                          });
                        }}
                        onUpdate={(updatedWord) => {
                          setWords((prev) =>
                            prev.map((w) =>
                              w.wordTranslationId === updatedWord.wordTranslationId
                                ? updatedWord
                                : w
                            )
                          );
                        }}
                      />
                    </FlashCardNavigation>
                  ) : (
                    <div className="w-full max-w-sm">
                      <WordCard
                        word={currentWord}
                        onFavoriteToggle={() =>
                          handleFavoriteToggle(
                            currentWord.wordTranslationId,
                            currentWord.isFavorite
                          )
                        }
                        onChangeImage={() => handleChangeImage(currentWord.wordTranslationId)}
                        onDelete={() => setWords([])}
                        onUpdate={(updatedWord) => setWords([updatedWord])}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
