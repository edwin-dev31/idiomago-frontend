import { LearningItemType, MasteryStatus } from "@/types";

export const MASTERY_BADGES: Record<MasteryStatus, { label: string; className: string }> = {
  NEW: { label: "Nuevo", className: "bg-sky-500/12 text-sky-600 dark:text-sky-400" },
  LEARNING: {
    label: "Aprendiendo",
    className: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  },
  REVIEWING: {
    label: "Repasando",
    className: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  },
  MASTERED: {
    label: "Dominado",
    className: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  },
};

export const GROUP_COLORS = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
] as const;

export const LEARNING_ITEM_TYPES: { value: LearningItemType; label: string }[] = [
  { value: "WORD", label: "Word" },
  { value: "EXPRESSION", label: "Expression" },
  { value: "PHRASE", label: "Phrase" },
];

export const STORAGE_KEYS = {
  TOKEN: "token",
  USER_ID: "userId",
  SIDEBAR_COLLAPSED: "sidebar-collapsed",
  VAULT_VIEW_MODE: "vault-view-mode",
  LEARN_SITUATIONS_VIEW_MODE: "learn-situations-view-mode",
  LEARN_EXPRESSIONS_VIEW_MODE: "learn-expressions-view-mode",
  LEARN_SCENES_VIEW_MODE: "learn-scenes-view-mode",
  INTERVIEW_VIEW_MODE: "interview-activities-view-mode",
  ROLEPLAY_VIEW_MODE: "roleplay-scenarios-view-mode",
  COMMUNITY_VIEW_MODE: "community-words-view-mode",
} as const;
