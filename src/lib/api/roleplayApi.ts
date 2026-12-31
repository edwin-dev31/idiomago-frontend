import { javaAPI } from "@/lib/axios";
import { getAuthHeaders } from "@/lib/hooks/Words/getAuthHeaders";

export interface RoleplayTurnDTO {
  role: "user" | "assistant";
  content: string;
}

export interface RoleplayRequestDTO {
  scenario: string;
  customContext?: string;
  targetLanguage?: string;
  nativeLanguage?: string;
  level?: string;
  userMessage: string;
  history?: RoleplayTurnDTO[];
  targetExpressions?: string[];
}

export interface RoleplayResponseDTO {
  reply: string;
  translation: string;
  feedback: string;
  usedExpressions: string[];
  suggestedReplies: string[];
}

export async function sendRoleplayReply(payload: RoleplayRequestDTO): Promise<RoleplayResponseDTO> {
  const { authHeaders } = getAuthHeaders();
  const { data } = await javaAPI.post<RoleplayResponseDTO>("/api/roleplay/reply", payload, {
    headers: authHeaders,
  });
  return data;
}
