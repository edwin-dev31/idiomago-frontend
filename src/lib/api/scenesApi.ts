import { javaAPI } from "@/lib/axios";

export interface SceneHighlightDTO {
  text: string;
  meaningEs: string;
  nuance: string;
}

export interface SceneLineDTO {
  speaker: string;
  text: string;
  translation: string;
  highlights: SceneHighlightDTO[];
}

export interface LearningSceneDTO {
  id: number;
  slug: string;
  title: string;
  level: string;
  sceneType: "DIALOGUE" | "STORY" | string;
  summary: string;
  languageCode: string;
  situationId: number;
  situationSlug: string;
  situationName: string;
  lines: SceneLineDTO[];
}

export async function fetchScenes(params?: {
  situation?: string;
  level?: string;
}): Promise<LearningSceneDTO[]> {
  const cleanParams: Record<string, string> = {};
  if (params?.situation) cleanParams.situation = params.situation;
  if (params?.level) cleanParams.level = params.level;

  const { data } = await javaAPI.get<LearningSceneDTO[]>("/api/scenes", {
    params: cleanParams,
  });
  return data;
}

export async function fetchSceneBySlug(slug: string): Promise<LearningSceneDTO> {
  const { data } = await javaAPI.get<LearningSceneDTO>(`/api/scenes/${slug}`);
  return data;
}
