import React, { useEffect, useState } from "react";
import { SmilePlus } from "lucide-react";
import { useUserInfo } from "@/lib/hooks/Users/useUserInfo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { emojiMap, getReactionKeyByEmoji, reactionTypes } from "@/types";

interface Reaction {
  id: number;
  userId: number;
  wordTranslationId: number;
  emoji: string;
}

interface Props {
  reactions: Reaction[];
  addReaction: (emoji: string) => Promise<void>;
  deleteReaction: (reactionId: number) => Promise<void>;
}

const WordReactionsController: React.FC<Props> = ({ reactions, addReaction, deleteReaction }) => {
  const { user } = useUserInfo();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [userReactionId, setUserReactionId] = useState<number | null>(null);
  const [userReactionKey, setUserReactionKey] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setUserReactionId(null);
      setUserReactionKey(null);
      return;
    }
    const myReaction = reactions.find((r) => r.userId === user.id);
    if (myReaction) {
      setUserReactionId(myReaction.id);
      setUserReactionKey(getReactionKeyByEmoji(myReaction.emoji) || null);
    } else {
      setUserReactionId(null);
      setUserReactionKey(null);
    }
  }, [reactions, user?.id]);

  const handleReaction = async (key: string) => {
    const emoji = emojiMap[key as keyof typeof emojiMap];
    if (!emoji || !user?.id || busy) return;

    setBusy(true);
    setOpen(false);
    try {
      if (key === userReactionKey && userReactionId) {
        await deleteReaction(userReactionId);
      } else {
        if (userReactionId) {
          await deleteReaction(userReactionId);
        }
        await addReaction(emoji);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          disabled={busy}
          className={cn(
            "ml-1 h-7 w-7 rounded-full inline-flex items-center justify-center transition-colors",
            userReactionKey
              ? "text-[var(--neo-accent)] bg-[var(--neo-accent)]/12 hover:bg-[var(--neo-accent)]/20"
              : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] hover:bg-black/5 dark:hover:bg-white/10"
          )}
          title={userReactionKey ? "Cambiar o quitar reacción" : "Reaccionar"}
          aria-label="Reaccionar"
        >
          <SmilePlus className="w-4 h-4" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        onClick={(e) => e.stopPropagation()}
        className="w-auto p-1.5 rounded-full bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-border/80 shadow-xl flex items-center gap-1"
      >
        {reactionTypes.map(({ emoji, key }) => {
          const isSelected = userReactionKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleReaction(key)}
              title={isSelected ? `Quitar ${key}` : key}
              className={cn(
                "h-9 w-9 rounded-full flex items-center justify-center text-xl leading-none transition-transform duration-150 hover:scale-125 active:scale-95",
                isSelected && "bg-[var(--neo-accent)]/15 ring-2 ring-[var(--neo-accent)]"
              )}
            >
              {emoji}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
};

export default WordReactionsController;
