import { javaAPI } from "@/lib/axios";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";

export type ExpressionType = "PHRASAL_VERB" | "IDIOM" | "VOCABULARY" | "FALSE_FRIEND";
export type ExpressionRegister = "CASUAL" | "NEUTRAL" | "FORMAL";

export interface LearningSituationDTO {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  totalCount: number;
  phrasalVerbCount: number;
  idiomCount: number;
  vocabularyCount: number;
  falseFriendCount: number;
}

export interface LearningExpressionDTO {
  id: number;
  situationId: number;
  situationSlug: string;
  situationName: string;
  type: ExpressionType;
  languageCode: string;
  expression: string;
  baseVerb: string | null;
  meaningEs: string;
  literalMeaning: string | null;
  register: ExpressionRegister;
  exampleSentence: string;
  exampleTranslation: string;
  nuanceNote: string | null;
  audioUrl: string | null;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface SearchExpressionsParams {
  situation?: string;
  type?: ExpressionType;
  baseVerb?: string;
  languageCode?: string;
  q?: string;
  page?: number;
  size?: number;
}

export interface CreateLearningExpressionPayload {
  situationSlug: string;
  type: ExpressionType;
  languageCode?: string;
  expression: string;
  baseVerb?: string;
  meaningEs: string;
  literalMeaning?: string;
  register?: ExpressionRegister;
  exampleSentence: string;
  exampleTranslation: string;
  nuanceNote?: string;
  audioUrl?: string;
}

export type PatchLearningExpressionPayload = Partial<CreateLearningExpressionPayload>;

export async function fetchSituations(): Promise<LearningSituationDTO[]> {
  const { data } = await javaAPI.get<LearningSituationDTO[]>("/api/explore/situations");
  return data;
}

export async function fetchExpressions(
  params: SearchExpressionsParams = {}
): Promise<PageResponse<LearningExpressionDTO>> {
  const cleanParams: Record<string, string | number> = {};
  if (params.situation) cleanParams.situation = params.situation;
  if (params.type) cleanParams.type = params.type;
  if (params.baseVerb) cleanParams.baseVerb = params.baseVerb;
  if (params.languageCode) cleanParams.languageCode = params.languageCode;
  if (params.q && params.q.trim()) cleanParams.q = params.q.trim();
  if (typeof params.page === "number") cleanParams.page = params.page;
  if (typeof params.size === "number") cleanParams.size = params.size;

  const { data } = await javaAPI.get<PageResponse<LearningExpressionDTO>>(
    "/api/explore/expressions",
    { params: cleanParams }
  );
  return data;
}

export async function fetchBaseVerbs(): Promise<string[]> {
  const { data } = await javaAPI.get<string[]>("/api/explore/base-verbs");
  return data;
}

export async function createExploreExpression(
  payload: CreateLearningExpressionPayload
): Promise<LearningExpressionDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<LearningExpressionDTO>("/api/explore/expressions", payload, {
    headers: authHeaders,
  });
  return data;
}

export async function patchExploreExpression(
  id: number,
  payload: PatchLearningExpressionPayload
): Promise<LearningExpressionDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.patch<LearningExpressionDTO>(
    `/api/explore/expressions/${id}`,
    payload,
    { headers: authHeaders }
  );
  return data;
}
