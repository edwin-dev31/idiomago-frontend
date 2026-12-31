// src/pages/Favorites.tsx
import React, { useEffect, useState } from "react";
import WordCardPaginator from "@/components/wordCard/WordCardPaginator";
import { useWordsTFavorite } from "@/lib/hooks/Words/useWords";
import { deleteFavorite } from "@/lib/hooks/Favorites/useFavoriteActions";
import { Word } from "@/types";
import DashboardHeader from "../dashboard/FilterAndSearchHeader";
import { changeImage } from "@/lib/hooks/Words/useChangeImage";

const FavoritePage: React.FC = () => {
  const { words, loading } = useWordsTFavorite();
  const [favoriteWords, setFavoriteWords] = useState<Word[]>([]);
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    setFavoriteWords(words.filter((word) => word.isFavorite));
  }, [words]);

  const handleUnfavorite = async (wordTranslationId: number) => {
    if (!userId) return;

    try {
      await deleteFavorite(wordTranslationId);

      setFavoriteWords((prev) =>
        prev.filter((word) => word.wordTranslationId !== wordTranslationId)
      );
    } catch (error) {
      console.error("Error removing favorite:", error);
    }
  };

  const handleChangeImage = async (wordTranslationId: number) => {
    const newImageUrl = await changeImage(wordTranslationId);

    if (newImageUrl) {
      setFavoriteWords((prev) =>
        prev.map((word) =>
          word.wordTranslationId === wordTranslationId ? { ...word, imageUrl: newImageUrl } : word
        )
      );
    }
  };

  return (
    <div className="mt-6">
      <DashboardHeader />
      <div className="mb-5 space-y-0.5">
        <h1 className="text-xl font-extrabold text-[var(--neo-ink)] tracking-tight">
          Your Favorites
        </h1>
        <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
          Community flashcards you liked with a heart.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--neo-ink-muted)] animate-pulse">Loading favorites...</p>
      ) : favoriteWords.length === 0 ? (
        <p className="text-sm text-[var(--neo-ink-muted)]">
          You don&apos;t have any favorite cards yet.
        </p>
      ) : (
        <WordCardPaginator
          words={favoriteWords}
          onFavoriteToggle={handleUnfavorite}
          onChangeImage={handleChangeImage}
        />
      )}
    </div>
  );
};

export default FavoritePage;
