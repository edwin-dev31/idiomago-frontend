import { javaAPI } from "@/lib/axios";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";

export type InterviewRoleFocus = "GENERAL" | "BACKEND" | "FRONTEND" | "FULLSTACK";
export type InterviewCategory = "PERSONAL" | "BEHAVIORAL" | "SITUATIONAL" | "TECHNICAL";
export type InterviewActivityType =
  "TRANSLATE_BUILD" | "FILL_BLANK" | "LISTENING_RESPONSE" | "WORD_ORDER" | "SPEAKING_DRILL";

export interface InterviewVocabDTO {
  expression: string;
  meaningEs: string;
}

export interface InterviewActivityDTO {
  id: number;
  slug: string;
  domain: string;
  roleFocus: InterviewRoleFocus | string;
  category: InterviewCategory | string;
  activityType: InterviewActivityType | string;
  level: string;
  languageCode: string;
  nativeLanguageCode: string;
  title: string;
  promptEs: string;
  promptTarget: string | null;
  sampleAnswer: string;
  sampleAnswerEs: string | null;
  tipEs: string | null;
  options: string[];
  correctAnswer: string | null;
  wordBank: string[];
  keyVocab: InterviewVocabDTO[];
  completed: boolean;
  bestScore: number;
  attempts: number;
  completedAt: string | null;
}

export interface CategoryProgressDTO {
  category: InterviewCategory | string;
  total: number;
  completed: number;
}

export interface InterviewHubResponseDTO {
  totalActivities: number;
  completedActivities: number;
  averageScore: number;
  progressByCategory: CategoryProgressDTO[];
  activities: InterviewActivityDTO[];
}

export interface EvaluateInterviewAnswerPayload {
  promptEs: string;
  userAnswer: string;
  sampleAnswer?: string;
  roleFocus?: string;
  targetLanguage?: string;
  nativeLanguage?: string;
}

export interface EvaluateInterviewAnswerResponseDTO {
  score: number;
  verdict: string;
  improvedAnswer: string;
  feedback: string;
  keyVocab: InterviewVocabDTO[];
}

export async function fetchInterviewHub(params?: {
  roleFocus?: string;
  category?: string;
  activityType?: string;
  languageCode?: string;
}): Promise<InterviewHubResponseDTO> {
  const { authHeaders } = getAuthHeaders();
  const cleanParams: Record<string, string> = {};
  if (params?.roleFocus && params.roleFocus !== "ALL") cleanParams.roleFocus = params.roleFocus;
  if (params?.category && params.category !== "ALL") cleanParams.category = params.category;
  if (params?.activityType && params.activityType !== "ALL") {
    cleanParams.activityType = params.activityType;
  }
  if (params?.languageCode) cleanParams.languageCode = params.languageCode;

  const { data } = await javaAPI.get<InterviewHubResponseDTO>("/api/interview/activities", {
    headers: authHeaders,
    params: cleanParams,
  });
  return data;
}

export async function completeInterviewActivity(
  slug: string,
  payload: { score: number; userAnswer?: string }
): Promise<InterviewActivityDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<InterviewActivityDTO>(
    `/api/interview/activities/${slug}/complete`,
    payload,
    { headers: authHeaders }
  );
  return data;
}

export async function evaluateInterviewAnswer(
  payload: EvaluateInterviewAnswerPayload
): Promise<EvaluateInterviewAnswerResponseDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<EvaluateInterviewAnswerResponseDTO>(
    "/api/interview/evaluate",
    payload,
    { headers: authHeaders }
  );
  return data;
}
