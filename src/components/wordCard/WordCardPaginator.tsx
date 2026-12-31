import React, { useState, useEffect } from "react";
import { ChevronRight, Heart, Volume2 } from "lucide-react";
import { motion } from "framer-motion";
import WordCard from "./WordCard";
import WordCardFooterActions from "./WordCardFooterActions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { STORAGE_KEYS } from "@/lib/constants/vault";
import { speakText } from "@/lib/audio/speech";
import { Word } from "@/types";
import { cn } from "@/lib/utils";

interface WordCardPaginatorProps {
  words: Word[];
  onFavoriteToggle: (id: number, isFavorite: boolean) => void;
  onChangeImage: (id: number) => void;
  cardWidth?: number;
  cardHeight?: number;
}

const GRID_CARDS_PER_PAGE = 8;
const LIST_ROWS_PER_PAGE = 16;

const WordCardPaginator: React.FC<WordCardPaginatorProps> = ({
  words: initialWords,
  onFavoriteToggle,
  onChangeImage,
  cardWidth,
  cardHeight,
}) => {
  const [words, setWords] = useState<Word[]>(initialWords);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useViewMode(STORAGE_KEYS.COMMUNITY_VIEW_MODE, "grid");
  const [selectedWordId, setSelectedWordId] = useState<number | null>(null);

  useEffect(() => {
    setWords(initialWords);
  }, [initialWords]);

  const itemsPerPage = viewMode === "list" ? LIST_ROWS_PER_PAGE : GRID_CARDS_PER_PAGE;
  const totalPages = Math.max(1, Math.ceil(words.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const visibleWords = words.slice(startIndex, startIndex + itemsPerPage);
  const selectedWord = words.find((w) => w.wordTranslationId === selectedWordId) ?? null;

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const removeWordFromState = (id: number) => {
    setWords((prev) => prev.filter((w) => w.wordTranslationId !== id));
    if (selectedWordId === id) {
      setSelectedWordId(null);
    }
  };

  const updateWordInState = (updatedWord: Word) => {
    setWords((prev) =>
      prev.map((w) => (w.wordTranslationId === updatedWord.wordTranslationId ? updatedWord : w))
    );
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxPagesToShow = 5;

    if (totalPages <= maxPagesToShow) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (safePage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (safePage >= totalPages - 2) {
      pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", safePage - 1, safePage, safePage + 1, "...", totalPages);
    }
    return pages;
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* Top bar: count + Grid/List toggle */}
      <div className="w-full flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--neo-ink-muted)]">
          Showing{" "}
          <span className="font-semibold text-[var(--neo-ink)]">
            {words.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + itemsPerPage, words.length)}
          </span>{" "}
          of <span className="font-semibold text-[var(--neo-ink)]">{words.length}</span> cards
        </p>
        <ViewModeToggle
          value={viewMode}
          onChange={(mode) => {
            setViewMode(mode);
            setCurrentPage(1);
          }}
        />
      </div>

      {viewMode === "list" ? (
        <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden w-full">
          {visibleWords.map((word) => (
            <div
              key={word.wordTranslationId}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedWordId(word.wordTranslationId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedWordId(word.wordTranslationId);
                }
              }}
              className="group px-4 py-3 flex items-center gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              {/* Thumbnail */}
              <img
                src={
                  word.imageUrl || "https://images.unsplash.com/photo-1613235527857-bf2d37e5b350"
                }
                alt={word.translatedWord}
                className="h-11 w-11 rounded-xl object-cover shrink-0 border border-border/50"
              />

              {/* Audio */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakText(word.translatedWord, word.languageName);
                }}
                title="Escuchar"
                className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 hover:bg-[var(--neo-accent)]/20 shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>

              {/* Word + description + example */}
              <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-center">
                <div className="sm:col-span-4 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-sm text-[var(--neo-ink)] truncate">
                      {word.translatedWord}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[var(--neo-accent)]/10 text-[var(--neo-accent)] shrink-0">
                      {word.languageName}
                    </span>
                  </div>
                  {word.categoryName && (
                    <span className="text-[10px] text-[var(--neo-ink-muted)] truncate block">
                      {word.categoryName}
                    </span>
                  )}
                </div>

                <p className="sm:col-span-4 text-xs text-[var(--neo-ink-muted)] truncate">
                  {word.translatedDescription}
                </p>

                <p className="hidden sm:block sm:col-span-4 text-xs italic text-[var(--neo-ink-muted)]/85 truncate">
                  {word.translatedExample ? `"${word.translatedExample}"` : ""}
                </p>
              </div>

              {/* Reactions + Favorite */}
              <div
                className="flex items-center gap-2 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="hidden md:flex items-center -mt-2">
                  <WordCardFooterActions word={word} />
                </div>

                <button
                  type="button"
                  aria-label="Toggle favorite"
                  onClick={() => onFavoriteToggle(word.wordTranslationId, word.isFavorite)}
                  className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Heart
                    className={cn(
                      "h-4 w-4",
                      word.isFavorite
                        ? "fill-rose-500 text-rose-500"
                        : "text-[var(--neo-ink-muted)]"
                    )}
                  />
                </button>

                <ChevronRight className="h-4 w-4 text-[var(--neo-ink-muted)]/60 group-hover:text-[var(--neo-accent)]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full">
          {visibleWords.map((word, index) => (
            <motion.div
              key={word.wordTranslationId}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <WordCard
                word={word}
                onFavoriteToggle={() => onFavoriteToggle(word.wordTranslationId, word.isFavorite)}
                onChangeImage={() => onChangeImage(word.wordTranslationId)}
                onDelete={() => removeWordFromState(word.wordTranslationId)}
                onUpdate={(updated: Word) => updateWordInState(updated)}
                width={cardWidth}
                height={cardHeight}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Detail Modal when clicking a row in List view */}
      <Dialog open={selectedWord !== null} onOpenChange={(o) => !o && setSelectedWordId(null)}>
        <DialogContent className="p-0 bg-transparent border-0 shadow-none max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>{selectedWord?.translatedWord || "Word detail"}</DialogTitle>
            <DialogDescription>Detalle completo de la tarjeta de comunidad</DialogDescription>
          </DialogHeader>
          {selectedWord && (
            <WordCard
              word={selectedWord}
              onFavoriteToggle={() =>
                onFavoriteToggle(selectedWord.wordTranslationId, selectedWord.isFavorite)
              }
              onChangeImage={() => onChangeImage(selectedWord.wordTranslationId)}
              onDelete={() => removeWordFromState(selectedWord.wordTranslationId)}
              onUpdate={(updated: Word) => updateWordInState(updated)}
            />
          )}
        </DialogContent>
      </Dialog>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <button
            type="button"
            className="neo-btn px-3.5 py-1.5 text-xs font-medium rounded-xl disabled:opacity-40"
            onClick={() => handlePageChange(safePage - 1)}
            disabled={safePage === 1}
          >
            Previous
          </button>

          {getPageNumbers().map((page, index) => (
            <button
              key={index}
              type="button"
              className={cn(
                "min-w-[34px] h-8 px-2.5 text-xs font-medium rounded-xl transition-colors",
                page === "..."
                  ? "text-[var(--neo-ink-muted)] cursor-default"
                  : page === safePage
                    ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                    : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5"
              )}
              onClick={() => typeof page === "number" && handlePageChange(page)}
              disabled={page === "..."}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="neo-btn px-3.5 py-1.5 text-xs font-medium rounded-xl disabled:opacity-40"
            onClick={() => handlePageChange(safePage + 1)}
            disabled={safePage === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default WordCardPaginator;
