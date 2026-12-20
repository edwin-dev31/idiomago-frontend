import React from "react";
import { Heart, Volume2 } from "lucide-react";
import { motion } from "framer-motion";
import { Word } from "@/types";
import WordCardFooterManager from "./WordCardFooterManager";
import WordCardOptionsDropdown from "./WordCardOptionsDropdown";
import { deleteTranslation } from "@/lib/hooks/Words/useWordEdit";
import useShareModal from "@/lib/hooks/Words/useShareModal";
import useEditModal from "@/lib/hooks/Words/useEditModal";

interface WordCardProps {
  word: Word;
  onFavoriteToggle: (id: number) => void;
  onChangeImage: () => void;
  onDelete: () => void;
  onUpdate: (updated: Word) => void;
  width?: number;
  height?: number;
  hideShape?: boolean;
  hideReactions?: boolean;
}

const WordCard: React.FC<WordCardProps> = ({
  word,
  onFavoriteToggle,
  onChangeImage,
  onDelete,
  onUpdate,
  hideShape,
  hideReactions,
}) => {
  const { openModal: openShareModal, ShareModal } = useShareModal();
  const { openModal: openEditModal, EditModal } = useEditModal();

  const handleDeleteCard = async () => {
    try {
      await deleteTranslation(word.wordTranslationId);
      onDelete();
    } catch (err) {
      console.error("Failed to delete word card:", err);
    }
  };

  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word.translatedWord);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <>
      <motion.div
        id={`word-card-${word.wordTranslationId}`}
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
        className="neo-raised relative rounded-3xl overflow-hidden flex flex-col justify-between"
      >
        <div className="p-3 pb-0">
          <div className="relative rounded-2xl overflow-hidden shadow-inner">
            <img
              alt={word.translatedWord}
              className="w-full h-40 md:h-48 object-cover"
              src={
                word.imageUrl ||
                "https://images.unsplash.com/photo-1613235527857-bf2d37e5b350"
              }
            />

            {!hideShape && (
              <div className="absolute top-2.5 left-2.5">
                <WordCardOptionsDropdown
                  onChangeImage={onChangeImage}
                  onEditTranslation={() => openEditModal(word, onUpdate)}
                  onDeleteCard={handleDeleteCard}
                  onShare={openShareModal}
                  word={word}
                />
              </div>
            )}

            <div className="absolute top-2.5 right-2.5">
              <button
                type="button"
                aria-label="Toggle favorite"
                onClick={() => onFavoriteToggle(word.wordId)}
                className="h-9 w-9 rounded-full bg-black/35 backdrop-blur-md flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
              >
                <Heart
                  className={`h-5 w-5 ${
                    word.isFavorite
                      ? "fill-rose-500 text-rose-500"
                      : "text-white"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col gap-3.5">
          <div className="flex justify-between items-center gap-2">
            <h2 className="text-lg md:text-xl font-bold text-[var(--neo-ink)] tracking-tight break-words">
              {word.translatedWord.toUpperCase()}
            </h2>
            <button
              type="button"
              aria-label="Pronounce word"
              onClick={handleSpeak}
              className="neo-icon-btn h-10 w-10 rounded-full flex items-center justify-center shrink-0 text-[var(--neo-accent)]"
            >
              <Volume2 className="h-4 w-4 md:h-5 md:w-5" />
            </button>
          </div>

          <div className="space-y-3">
            <div className="neo-inset-sm rounded-2xl p-3.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-accent)] mb-1">
                Description
              </h4>
              <p className="text-[var(--neo-ink)] text-sm leading-relaxed">
                {word.translatedDescription}
              </p>
            </div>

            {word.translatedExample && (
              <div className="neo-inset-sm rounded-2xl p-3.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] mb-1">
                  Example
                </h4>
                <p className="text-[var(--neo-ink-muted)] italic text-xs md:text-sm leading-relaxed">
                  &ldquo;{word.translatedExample}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 pb-3">
          <WordCardFooterManager word={word} hideReactions={hideReactions} />
        </div>
      </motion.div>

      {ShareModal}
      {EditModal}
    </>
  );
};

export default WordCard;
