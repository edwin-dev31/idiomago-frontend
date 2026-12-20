import { Visibility } from "./common";

export interface Category {
  id: number;
  name: string;
  color?: string;
}

export interface Language {
  id: number;
  name: string;
  code: string;
  label: string;
  color?: string;
}

export interface Word {
  wordTranslationId: number;
  userId: number;
  wordId: number;
  originalWord: string;
  languageId: number;
  translatedWord: string;
  translatedExample: string;
  translatedDescription: string;
  imageUrl: string | null;
  audioUrl: string | null;
  createdAt: string;
  languageName: string;
  isFavorite: boolean;
  visibility: Visibility;
}

export interface WordFooter {
  wordTranslationId: number;
  translatedWord: string;
  username: string;
  imageUrl: string;
  language: string;
  createdAt: string;
  reactionLike: number;
  reactionDislike: number;
  reactionLove: number;
  reactionFire: number;
  reactionPerfect: number;
}

export interface SaveSingleWordDTO {
  user: number;
  word: string;
  languageCode: string;
  categoryId: number;
  description: string;
  example: string;
  visibility: Visibility;
}

export interface UpdateWordTranslationDTO {
  userId: number;
  translatedWord: string;
  translatedExample: string;
  translatedDescription: string;
}
