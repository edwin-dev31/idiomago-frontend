export type LearningItemType = "WORD" | "EXPRESSION" | "PHRASE";

export type MasteryStatus = "NEW" | "LEARNING" | "REVIEWING" | "MASTERED";

export type ReviewRating = "AGAIN" | "HARD" | "GOOD" | "EASY";

export type ExerciseMode = "FLASHCARD" | "CLOZE" | "REVERSE_TRANSLATION" | "LISTENING";

export interface CollectionSummary {
  id: number;
  name: string;
  color: string | null;
  icon: string | null;
}

export interface CollectionDTO {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  itemCount: number;
  dueCount: number;
  createdAt: string;
}

export interface CreateCollectionPayload {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface LearningItem {
  id: number;
  itemType: LearningItemType;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  sourceText: string;
  translatedText: string;
  literalTranslation: string | null;
  contextSentence: string | null;
  usageNote: string | null;
  personalNote: string | null;
  audioUrl: string | null;
  studyEnabled: boolean;
  masteryStatus: MasteryStatus;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: string | null;
  lastReviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  collections: CollectionSummary[];
}

export interface CreateLearningItemPayload {
  itemType: LearningItemType;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  sourceText: string;
  translatedText: string;
  literalTranslation?: string;
  contextSentence?: string;
  usageNote?: string;
  personalNote?: string;
  studyEnabled?: boolean;
  collectionIds?: number[];
}

export interface UpdateLearningItemPayload {
  itemType?: LearningItemType;
  sourceLanguageCode?: string;
  targetLanguageCode?: string;
  sourceText: string;
  translatedText: string;
  literalTranslation?: string;
  contextSentence?: string;
  usageNote?: string;
  personalNote?: string;
  studyEnabled?: boolean;
  collectionIds?: number[];
}

export interface BatchImportRowError {
  row: number;
  sourceText: string;
  message: string;
}

export interface BatchImportResult {
  totalRows: number;
  importedCount: number;
  skippedDuplicatesCount: number;
  errorCount: number;
  createdCollections: string[];
  errors: BatchImportRowError[];
  items: LearningItem[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface PracticeQueueItem {
  item: LearningItem;
  suggestedMode: ExerciseMode;
  intervalPreviews: Record<ReviewRating, number>;
}

export interface PracticeQueueResponse {
  dueCount: number;
  newCount: number;
  items: PracticeQueueItem[];
}

export interface SubmitReviewPayload {
  learningItemId: number;
  rating: ReviewRating;
  exerciseMode: ExerciseMode;
}

export interface SubmitReviewResponse {
  learningItemId: number;
  previousStatus: MasteryStatus;
  newStatus: MasteryStatus;
  newIntervalDays: number;
  newEaseFactor: number;
  nextReviewAt: string;
}

export interface ProgressSummary {
  dueToday: number;
  reviewedToday: number;
  dailyGoal: number;
  currentStreakDays: number;
  longestStreakDays: number;
  totalItems: number;
  difficultItemsCount: number;
  countsByStatus: Record<MasteryStatus, number>;
}

export interface DailyActivity {
  date: string;
  reviewsCount: number;
  masteredCount: number;
}

export interface LocalTranslationHistoryItem {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  createdAt: string;
}

export interface TranslateTextPayload {
  text: string;
  sourceLang: string;
  targetLang: string;
}

export interface TranslateTextResponse {
  translatedText: string;
  detectedSourceLang: string;
}

export interface RefineTranslationPayload {
  text: string;
  sourceLang: string;
  targetLang: string;
  draftTranslation?: string;
}

export interface RefinedIdiom {
  expression: string;
  meaning: string;
}

export interface RefineTranslationResponse {
  refinedTranslation: string;
  idioms: RefinedIdiom[];
  nuanceNote: string;
}
