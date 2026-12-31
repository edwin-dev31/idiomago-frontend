import { javaAPI } from "@/lib/axios";
import { apiRoutes } from "@/lib/constants/apiRoutes";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";
import {
  BatchImportResult,
  CollectionDTO,
  CreateCollectionPayload,
  CreateLearningItemPayload,
  DailyActivity,
  LearningItem,
  LearningItemType,
  MasteryStatus,
  PageResponse,
  PracticeQueueItem,
  PracticeQueueResponse,
  ProgressSummary,
  RefineTranslationPayload,
  RefineTranslationResponse,
  SubmitReviewPayload,
  SubmitReviewResponse,
  TranslateTextPayload,
  TranslateTextResponse,
  UpdateLearningItemPayload,
} from "@/types";

function authConfig() {
  const { authHeaders } = getAuthHeaders();
  return { headers: authHeaders };
}

// --- Vault Items ---
export interface ListVaultItemsParams {
  q?: string;
  sourceLang?: string;
  targetLang?: string;
  collectionId?: number;
  itemType?: LearningItemType;
  masteryStatus?: MasteryStatus;
  studyEnabled?: boolean;
  page?: number;
  size?: number;
}

export async function fetchVaultItems(
  params: ListVaultItemsParams = {}
): Promise<PageResponse<LearningItem>> {
  const { data } = await javaAPI.get<PageResponse<LearningItem>>(apiRoutes.vault.items, {
    ...authConfig(),
    params,
  });
  return data;
}

export async function createVaultItem(payload: CreateLearningItemPayload): Promise<LearningItem> {
  const { data } = await javaAPI.post<LearningItem>(apiRoutes.vault.items, payload, authConfig());
  return data;
}

export async function updateVaultItem(
  id: number,
  payload: UpdateLearningItemPayload
): Promise<LearningItem> {
  const { data } = await javaAPI.put<LearningItem>(
    apiRoutes.vault.itemById(id),
    payload,
    authConfig()
  );
  return data;
}

export async function toggleVaultItemStudy(
  id: number,
  studyEnabled: boolean
): Promise<LearningItem> {
  const { data } = await javaAPI.patch<LearningItem>(
    apiRoutes.vault.toggleStudy(id),
    { studyEnabled },
    authConfig()
  );
  return data;
}

export async function deleteVaultItem(id: number): Promise<void> {
  await javaAPI.delete(apiRoutes.vault.itemById(id), authConfig());
}

export interface ImportVaultItemsParams {
  file: File;
  defaultSourceLanguageCode?: string;
  defaultTargetLanguageCode?: string;
  studyEnabled?: boolean;
  skipDuplicates?: boolean;
  collectionIds?: number[];
}

export async function importVaultItems(params: ImportVaultItemsParams): Promise<BatchImportResult> {
  const formData = new FormData();
  formData.append("file", params.file);
  if (params.defaultSourceLanguageCode) {
    formData.append("defaultSourceLanguageCode", params.defaultSourceLanguageCode);
  }
  if (params.defaultTargetLanguageCode) {
    formData.append("defaultTargetLanguageCode", params.defaultTargetLanguageCode);
  }
  formData.append("studyEnabled", String(params.studyEnabled ?? true));
  formData.append("skipDuplicates", String(params.skipDuplicates ?? true));
  if (params.collectionIds && params.collectionIds.length > 0) {
    params.collectionIds.forEach((id) => formData.append("collectionIds", String(id)));
  }

  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<BatchImportResult>(apiRoutes.vault.importItems, formData, {
    headers: {
      ...authHeaders,
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function downloadVaultImportTemplate(): Promise<Blob> {
  const { data } = await javaAPI.get<Blob>(apiRoutes.vault.importTemplate, {
    ...authConfig(),
    responseType: "blob",
  });
  return data;
}

// --- Collections (Personal Groups) ---
export async function fetchCollections(): Promise<CollectionDTO[]> {
  const { data } = await javaAPI.get<CollectionDTO[]>(apiRoutes.vault.collections, authConfig());
  return data;
}

export async function createCollection(payload: CreateCollectionPayload): Promise<CollectionDTO> {
  const { data } = await javaAPI.post<CollectionDTO>(
    apiRoutes.vault.collections,
    payload,
    authConfig()
  );
  return data;
}

export async function updateCollection(
  id: number,
  payload: CreateCollectionPayload
): Promise<CollectionDTO> {
  const { data } = await javaAPI.put<CollectionDTO>(
    apiRoutes.vault.collectionById(id),
    payload,
    authConfig()
  );
  return data;
}

export async function deleteCollection(id: number): Promise<void> {
  await javaAPI.delete(apiRoutes.vault.collectionById(id), authConfig());
}

// --- Practice & SRS ---
export async function fetchPracticeQueue(params?: {
  collectionId?: number;
  sourceLang?: string;
  limit?: number;
  includeNew?: boolean;
}): Promise<PracticeQueueResponse> {
  const { data } = await javaAPI.get<PracticeQueueResponse>(apiRoutes.practice.queue, {
    ...authConfig(),
    params,
  });
  return data;
}

export async function fetchDifficultItems(limit = 15): Promise<PracticeQueueItem[]> {
  const { data } = await javaAPI.get<PracticeQueueItem[]>(apiRoutes.practice.difficult, {
    ...authConfig(),
    params: { limit },
  });
  return data;
}

export async function submitPracticeReview(
  payload: SubmitReviewPayload
): Promise<SubmitReviewResponse> {
  const { data } = await javaAPI.post<SubmitReviewResponse>(
    apiRoutes.practice.review,
    payload,
    authConfig()
  );
  return data;
}

// --- Progress & Streak ---
export async function fetchProgressSummary(): Promise<ProgressSummary> {
  const { data } = await javaAPI.get<ProgressSummary>(apiRoutes.progress.summary, authConfig());
  return data;
}

export async function fetchProgressHistory(days = 30): Promise<DailyActivity[]> {
  const { data } = await javaAPI.get<DailyActivity[]>(apiRoutes.progress.history, {
    ...authConfig(),
    params: { days },
  });
  return data;
}

export async function updateDailyGoal(dailyGoal: number): Promise<number> {
  const { data } = await javaAPI.put<{ dailyGoal: number }>(
    apiRoutes.progress.goal,
    { dailyGoal },
    authConfig()
  );
  return data.dailyGoal;
}

// --- Base Translator Fallback (gpt-4.1-nano) ---
export async function translateWithBackend(
  payload: TranslateTextPayload
): Promise<TranslateTextResponse> {
  const { data } = await javaAPI.post<TranslateTextResponse>(
    apiRoutes.translator.translate,
    payload,
    authConfig()
  );
  return data;
}

// --- Contextual Translator Refinement ---
export async function refineContextualTranslation(
  payload: RefineTranslationPayload
): Promise<RefineTranslationResponse> {
  const { data } = await javaAPI.post<RefineTranslationResponse>(
    apiRoutes.translator.refine,
    payload,
    authConfig()
  );
  return data;
}
