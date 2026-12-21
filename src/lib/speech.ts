import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const LOCALE_MAP: Record<string, string> = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  pt: "pt-BR",
  it: "it-IT",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "zh-CN",
  ru: "ru-RU",
  nl: "nl-NL",
  pl: "pl-PL",
  tr: "tr-TR",
  ar: "ar-SA",
};

function resolveLocale(langCode?: string): string {
  if (!langCode) return "en-US";
  const base = langCode.toLowerCase().split("-")[0];
  return LOCALE_MAP[base] || langCode;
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
