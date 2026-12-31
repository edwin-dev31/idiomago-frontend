import React, { useEffect, useState } from "react";
import WordCardPaginator from "@/components/wordCard/WordCardPaginator";
import { useWords } from "@/lib/hooks/Words/useWords";
import { Word } from "@/types";
import FilterAndSearchHeader from "@/pages/dashboard/FilterAndSearchHeader";
import { addFavorite, deleteFavorite } from "@/lib/hooks/Favorites/useFavoriteActions";
import { changeImage } from "@/lib/hooks/Words/useChangeImage";

const DashboardPage: React.FC = () => {
  const { words, loading } = useWords();
  const [localWords, setLocalWords] = useState<Word[]>([]);
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    setLocalWords(words);
  }, [words]);

  const handleFavoriteToggle = async (wordTranslationId: number, isCurrentlyFavorite: boolean) => {
    if (!userId) return;

    try {
      if (isCurrentlyFavorite) {
        await deleteFavorite(wordTranslationId);
      } else {
        await addFavorite(wordTranslationId);
      }

      setLocalWords((prevWords) =>
        prevWords.map((word) =>
          word.wordTranslationId === wordTranslationId
            ? { ...word, isFavorite: !isCurrentlyFavorite }
            : word
        )
      );
    } catch (error) {
      console.error("Error updating favorite:", error);
    }
  };

  const handleChangeImage = async (wordTranslationId: number) => {
    const newImageUrl = await changeImage(wordTranslationId);

    if (newImageUrl) {
      setLocalWords((prevWords) =>
        prevWords.map((word) =>
          word.wordTranslationId === wordTranslationId ? { ...word, imageUrl: newImageUrl } : word
        )
      );
    }
  };
  return (
    <>
      <FilterAndSearchHeader />

      <div className="mb-4 space-y-0.5">
        <h2 className="text-xl font-extrabold text-[var(--neo-ink)] tracking-tight">
          Explore Community
        </h2>
        <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
          Flashcards shared by the community across all languages.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--neo-ink-muted)] animate-pulse">Loading cards...</p>
      ) : localWords.length === 0 ? (
        <p className="text-sm text-[var(--neo-ink-muted)]">No cards available yet.</p>
      ) : (
        <WordCardPaginator
          words={localWords}
          onFavoriteToggle={handleFavoriteToggle}
          onChangeImage={handleChangeImage}
        />
      )}
    </>
  );
};

export default DashboardPage;
