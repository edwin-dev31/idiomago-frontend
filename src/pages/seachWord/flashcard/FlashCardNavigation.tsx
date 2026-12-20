import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import React from "react";

type Props = {
  onPrevious: () => void;
  onNext: () => void;
  children: React.ReactNode;
};

export const FlashCardNavigation: React.FC<Props> = ({
  onPrevious,
  onNext,
  children,
}) => {
  return (
    <div className="flex items-center justify-center w-full gap-4 md:gap-8">
      <motion.button
        type="button"
        aria-label="Previous card"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={onPrevious}
        className="neo-icon-btn rounded-full w-12 h-12 flex items-center justify-center shrink-0"
      >
        <ChevronLeft className="h-5 w-5 text-[var(--neo-ink)]" />
      </motion.button>

      <div className="flex-1 max-w-md">{children}</div>

      <motion.button
        type="button"
        aria-label="Next card"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={onNext}
        className="neo-icon-btn rounded-full w-12 h-12 flex items-center justify-center shrink-0"
      >
        <ChevronRight className="h-5 w-5 text-[var(--neo-ink)]" />
      </motion.button>
    </div>
  );
};
