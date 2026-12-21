import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const LOCALE_MAP: Record<string, string> = {
  en: "en-US",
  english: "en-US",
  es: "es-ES",
  spanish: "es-ES",
  español: "es-ES",
  fr: "fr-FR",
  french: "fr-FR",
  français: "fr-FR",
  de: "de-DE",
  german: "de-DE",
  deutsch: "de-DE",
  pt: "pt-BR",
  portuguese: "pt-BR",
  português: "pt-BR",
  it: "it-IT",
  italian: "it-IT",
  italiano: "it-IT",
  ja: "ja-JP",
  japanese: "ja-JP",
  ko: "ko-KR",
  korean: "ko-KR",
  zh: "zh-CN",
  chinese: "zh-CN",
  ru: "ru-RU",
  russian: "ru-RU",
  nl: "nl-NL",
  dutch: "nl-NL",
  pl: "pl-PL",
  polish: "pl-PL",
  tr: "tr-TR",
  turkish: "tr-TR",
  ar: "ar-SA",
  arabic: "ar-SA",
};

function resolveLocale(langCode?: string): string {
  if (!langCode) return "en-US";
  const normalized = langCode.trim().toLowerCase();
  if (LOCALE_MAP[normalized]) return LOCALE_MAP[normalized];
  const base = normalized.split("-")[0];
  if (LOCALE_MAP[base]) return LOCALE_MAP[base];
  return /^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(langCode.trim()) ? langCode.trim() : "en-US";
}

export function speakText(text: string, langCode?: string, rate = 1): void {
  const trimmed = text.trim();
  if (!trimmed) return;

  if (Capacitor.isNativePlatform()) {
    TextToSpeech.stop()
      .catch(() => {})
      .finally(() => {
        TextToSpeech.speak({
          text: trimmed,
          lang: resolveLocale(langCode),
          rate,
          pitch: 1.0,
          volume: 1.0,
          category: "ambient",
        }).catch(() => {
          // Ignore native TTS errors if voice pack is unavailable
        });
      });
    return;
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(trimmed);
  if (langCode) {
    utterance.lang = resolveLocale(langCode);
  }
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}
