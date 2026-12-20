import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Word } from "@/types";
import { updateTranslation } from "@/lib/hooks/Words/useWordEdit";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";
import toast from "react-hot-toast";

interface Props {
  word: Word;
  open: boolean;
  onClose: () => void;
  onUpdate?: (updated: Word) => void;
}

const EditTranslationModal: React.FC<Props> = ({ word, onClose, open, onUpdate }) => {
  const [translatedWord, setTranslatedWord] = useState(word.translatedWord);
  const [translatedDescription, setTranslatedDescription] = useState(word.translatedDescription);
  const [translatedExample, setTranslatedExample] = useState(word.translatedExample);

  const handleSubmit = async () => {
    if (!translatedWord.trim()) return toast.error("Translated word is required");
    if (!translatedDescription.trim()) return toast.error("Description is required");
    if (!translatedExample.trim()) return toast.error("Example is required");

    const { userId } = getAuthHeaders();
    if (!userId) return toast.error("User not authenticated");

    try {
      await updateTranslation(word.wordTranslationId, {
        userId: Number(userId),
        translatedWord,
        translatedDescription,
        translatedExample,
      });

      const updated: Word = {
        ...word,
        translatedWord,
        translatedDescription,
        translatedExample,
      };
      onClose();
      onUpdate?.(updated);
    } catch {
      // Error handled by hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="neo-raised border border-border p-6 rounded-3xl w-full max-w-sm mx-auto md:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-center text-[var(--neo-ink)]">
            Edit translation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Translated Word *
            </label>
            <Input
              maxLength={21}
              value={translatedWord}
              onChange={(e) => setTranslatedWord(e.target.value.slice(0, 20))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Description *
            </label>
            <Textarea
              rows={2}
              maxLength={101}
              value={translatedDescription}
              onChange={(e) => setTranslatedDescription(e.target.value.slice(0, 100))}
              className="resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Example *
            </label>
            <Textarea
              rows={2}
              maxLength={101}
              value={translatedExample}
              onChange={(e) => setTranslatedExample(e.target.value.slice(0, 100))}
              className="resize-none"
            />
          </div>

          <Button onClick={handleSubmit} size="lg" className="w-full rounded-2xl mt-2">
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditTranslationModal;
