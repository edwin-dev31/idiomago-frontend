import { javaAPI } from "@/lib/axios";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";

export interface ChallengeProgressDTO {
  id: number;
  slug: string;
  title: string;
  description: string;
  challengeType: string;
  icon: string;
  situationSlug: string | null;
  situationName: string | null;
  targetCount: number;
  currentCount: number;
  completed: boolean;
  completedAt: string | null;
}

export async function fetchMyChallenges(): Promise<ChallengeProgressDTO[]> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.get<ChallengeProgressDTO[]>("/api/challenges", {
    headers: authHeaders,
  });
  return data;
}

export async function incrementChallenge(slug: string, amount = 1): Promise<ChallengeProgressDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<ChallengeProgressDTO>(
    `/api/challenges/${slug}/increment`,
    null,
    {
      headers: authHeaders,
      params: { amount },
    }
  );
  return data;
}
