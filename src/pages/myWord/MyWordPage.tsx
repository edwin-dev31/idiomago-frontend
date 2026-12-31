import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Brain, Library } from "lucide-react";
import WordCardPaginator from "@/components/wordCard/WordCardPaginator";
import { useMyWords } from "@/lib/hooks/Words/useMyWords";
import { Word } from "@/types";
import FilterAndSearchHeader from "@/pages/dashboard/FilterAndSearchHeader";
import { addFavorite, deleteFavorite } from "@/lib/hooks/Favorites/useFavoriteActions";
import { changeImage } from "@/lib/hooks/Words/useChangeImage";
import { Button } from "@/components/ui/button";

const MyWordsPage: React.FC = () => {
  const { words, loading } = useMyWords();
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
      <div className="mb-5 space-y-1">
        <h2 className="text-xl font-extrabold text-[var(--neo-ink)] tracking-tight">
          My Community Words
        </h2>
        <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
          Public or private flashcards you created from{" "}
          <span className="font-semibold text-[var(--neo-ink)]">AI &amp; Create</span>. Your
          personal SRS study vocabulary lives in{" "}
          <Link to="/vault" className="font-semibold text-[var(--neo-accent)] hover:underline">
            My Vault
          </Link>
          .
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--neo-ink-muted)] animate-pulse">Loading your cards...</p>
      ) : localWords.length === 0 ? (
        <div className="neo-raised rounded-3xl p-8 sm:p-10 text-center space-y-3 max-w-lg mx-auto my-8">
          <p className="text-base font-bold text-[var(--neo-ink)]">
            You haven&apos;t created any Community cards yet
          </p>
          <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)] leading-relaxed">
            Image flashcards you create manually or generate with AI appear here. If you&apos;re
            looking for the words you saved for daily practice, head to{" "}
            <strong className="text-[var(--neo-ink)]">My Vault</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Button asChild className="rounded-xl gap-1.5">
              <Link to="/search">
                <Brain className="h-4 w-4" />
                Create card
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-xl gap-1.5">
              <Link to="/vault">
                <Library className="h-4 w-4" />
                Go to My Vault
              </Link>
            </Button>
          </div>
        </div>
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

export default MyWordsPage;
