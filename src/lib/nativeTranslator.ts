import { LocalTranslationHistoryItem } from "@/types";
import { lookupIdiomMeaning } from "@/lib/data/expressionsData";

export interface TranslatorLanguageOption {
  code: string;
  label: string;
}

export const TRANSLATOR_LANGUAGES: TranslatorLanguageOption[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "pt", label: "Português" },
  { code: "it", label: "Italiano" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "中文" },
  { code: "ru", label: "Русский" },
  { code: "nl", label: "Nederlands" },
  { code: "pl", label: "Polski" },
  { code: "tr", label: "Türkçe" },
  { code: "ar", label: "العربية" },
];

interface NativeTranslatorInstance {
  translate(input: string): Promise<string>;
  destroy?: () => void;
}

interface NativeTranslatorConstructor {
  availability(options: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (monitor: EventTarget) => void;
  }): Promise<NativeTranslatorInstance>;
}

interface NativeLanguageDetectorInstance {
  detect(input: string): Promise<Array<{ detectedLanguage: string; confidence: number }>>;
  destroy?: () => void;
}

interface NativeLanguageDetectorConstructor {
  availability(): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(): Promise<NativeLanguageDetectorInstance>;
}

function getTranslatorApi(): NativeTranslatorConstructor | null {
  if (typeof window === "undefined") return null;
  const api = (window as unknown as { Translator?: NativeTranslatorConstructor }).Translator;
  return api && typeof api.create === "function" ? api : null;
}

function getLanguageDetectorApi(): NativeLanguageDetectorConstructor | null {
  if (typeof window === "undefined") return null;
  const api = (window as unknown as { LanguageDetector?: NativeLanguageDetectorConstructor })
    .LanguageDetector;
  return api && typeof api.create === "function" ? api : null;
}

export function isNativeTranslatorSupported(): boolean {
  return getTranslatorApi() !== null;
}

export type PairAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";

export async function checkPairAvailability(
  sourceLang: string,
  targetLang: string
): Promise<PairAvailability> {
  const translatorApi = getTranslatorApi();
  if (!translatorApi) return "unsupported";
  if (sourceLang === targetLang) return "available";
  try {
    return await translatorApi.availability({
      sourceLanguage: sourceLang,
      targetLanguage: targetLang,
    });
  } catch {
    return "unavailable";
  }
}

let defaultPacksPreloaded = false;

export function preloadDefaultLanguagePacks(): void {
  if (defaultPacksPreloaded) return;
  const translatorApi = getTranslatorApi();
  if (!translatorApi) return;
  defaultPacksPreloaded = true;

  const pairs: Array<[string, string]> = [
    ["en", "es"],
    ["es", "en"],
  ];

  for (const [src, tgt] of pairs) {
    translatorApi
      .availability({ sourceLanguage: src, targetLanguage: tgt })
      .then((status) => {
        if (status === "available" || status === "downloadable") {
          return translatorApi
            .create({ sourceLanguage: src, targetLanguage: tgt })
            .then((instance) => instance.destroy?.());
        }
      })
      .catch(() => {
        // Silent background warmup — ignore if browser requires user gesture
      });
  }
}

export async function detectNativeLanguage(text: string): Promise<string | null> {
  const detectorApi = getLanguageDetectorApi();
  if (!detectorApi || !text.trim()) return null;

  try {
    const availability = await detectorApi.availability();
    if (availability === "unavailable") return null;
    const detector = await detectorApi.create();
    const results = await detector.detect(text);
    detector.destroy?.();
    if (results.length > 0 && results[0].detectedLanguage !== "und") {
      return results[0].detectedLanguage.split("-")[0];
    }
    return null;
  } catch {
    return null;
  }
}

export interface NativeTranslationResult {
  translatedText: string;
  detectedSourceLang: string;
}

export async function translateWithNativeApi(
  text: string,
  sourceLang: string,
  targetLang: string,
  onDownloadProgress?: (percent: number) => void
): Promise<NativeTranslationResult> {
  const translatorApi = getTranslatorApi();
  if (!translatorApi) {
    throw new Error("NATIVE_UNSUPPORTED");
  }

  let resolvedSource = sourceLang;
  if (sourceLang === "auto") {
    const detected = await detectNativeLanguage(text);
    resolvedSource = detected || (targetLang === "en" ? "es" : "en");
  }

  if (resolvedSource === targetLang) {
    return { translatedText: text, detectedSourceLang: resolvedSource };
  }

  const availability = await translatorApi.availability({
    sourceLanguage: resolvedSource,
    targetLanguage: targetLang,
  });

  if (availability === "unavailable") {
    throw new Error("PAIR_UNAVAILABLE");
  }

  // If the entire input is a standalone known idiom, return its natural meaning directly
  const standaloneMeaning = lookupIdiomMeaning(text, targetLang);
  if (standaloneMeaning) {
    return {
      translatedText: standaloneMeaning,
      detectedSourceLang: resolvedSource,
    };
  }

  const translator = await translatorApi.create({
    sourceLanguage: resolvedSource,
    targetLanguage: targetLang,
    monitor: (m) => {
      m.addEventListener("downloadprogress", (e: Event) => {
        const evt = e as unknown as { loaded?: number };
        if (typeof evt.loaded === "number" && onDownloadProgress) {
          onDownloadProgress(Math.round(evt.loaded * 100));
        }
      });
    },
  });

  try {
    // Keep full-sentence NMT output intact so literal contexts & verb conjugations are never corrupted
    const translatedText = await translator.translate(text);
    return { translatedText, detectedSourceLang: resolvedSource };
  } finally {
    translator.destroy?.();
  }
}

// Local translation history (localStorage only — never spams backend)
const HISTORY_STORAGE_KEY = "idiomago_recent_translations";
const MAX_HISTORY_ITEMS = 25;

export function loadTranslationHistory(): LocalTranslationHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushTranslationHistory(
  entry: Omit<LocalTranslationHistoryItem, "id" | "createdAt">
): LocalTranslationHistoryItem[] {
  const current = loadTranslationHistory();
  const normalizedSource = entry.sourceText.trim().toLowerCase();
  const nowMs = Date.now();
  const TWO_MINUTES_MS = 2 * 60 * 1000;

  const filtered = current.filter((item) => {
    if (item.sourceLang !== entry.sourceLang || item.targetLang !== entry.targetLang) {
      return true;
    }
    const existing = item.sourceText.trim().toLowerCase();
    // Exact duplicate
    if (existing === normalizedSource) {
      return false;
    }
    // Collapse partial typing drafts written within the last 2 minutes
    const ageMs = nowMs - new Date(item.createdAt).getTime();
    if (ageMs >= 0 && ageMs <= TWO_MINUTES_MS) {
      if (normalizedSource.startsWith(existing) || existing.startsWith(normalizedSource)) {
        return false;
      }
    }
    return true;
  });

  const next: LocalTranslationHistoryItem[] = [
    {
      ...entry,
      id: `${nowMs}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date(nowMs).toISOString(),
    },
    ...filtered,
  ].slice(0, MAX_HISTORY_ITEMS);

  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function removeTranslationHistoryItems(
  ids: string[]
): LocalTranslationHistoryItem[] {
  const idSet = new Set(ids);
  const next = loadTranslationHistory().filter((item) => !idSet.has(item.id));
  try {
    if (next.length === 0) {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } else {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearTranslationHistory(): void {
  localStorage.removeItem(HISTORY_STORAGE_KEY);
}

export function getLanguageLabel(code: string): string {
  return (
    TRANSLATOR_LANGUAGES.find((l) => l.code === code.toLowerCase())?.label ||
    code.toUpperCase()
  );
}
