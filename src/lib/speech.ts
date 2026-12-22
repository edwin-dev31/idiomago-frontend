import { Capacitor } from "@capacitor/core";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

const LOCALE_MAP: Record<string, string> = {
  en: "en-US",
  english: "en-US",
  inglés: "en-US",
  ingles: "en-US",
  es: "es-ES",
  spanish: "es-ES",
  español: "es-ES",
  espanol: "es-ES",
  fr: "fr-FR",
  french: "fr-FR",
  français: "fr-FR",
  francés: "fr-FR",
  frances: "fr-FR",
  de: "de-DE",
  german: "de-DE",
  deutsch: "de-DE",
  alemán: "de-DE",
  aleman: "de-DE",
  pt: "pt-BR",
  portuguese: "pt-BR",
  português: "pt-BR",
  portugués: "pt-BR",
  portugues: "pt-BR",
  it: "it-IT",
  italian: "it-IT",
  italiano: "it-IT",
  ja: "ja-JP",
  japanese: "ja-JP",
  japonés: "ja-JP",
  japones: "ja-JP",
  ko: "ko-KR",
  korean: "ko-KR",
  coreano: "ko-KR",
  zh: "zh-CN",
  chinese: "zh-CN",
  chino: "zh-CN",
  ru: "ru-RU",
  russian: "ru-RU",
  ruso: "ru-RU",
  nl: "nl-NL",
  dutch: "nl-NL",
  holandés: "nl-NL",
  holandes: "nl-NL",
  neerlandés: "nl-NL",
  pl: "pl-PL",
  polish: "pl-PL",
  polaco: "pl-PL",
  tr: "tr-TR",
  turkish: "tr-TR",
  turco: "tr-TR",
  ar: "ar-SA",
  arabic: "ar-SA",
  árabe: "ar-SA",
  arabe: "ar-SA",
};

function resolveLocale(langCode?: string): string {
  if (!langCode) return "en-US";
  const normalized = langCode.trim().toLowerCase();
  if (LOCALE_MAP[normalized]) return LOCALE_MAP[normalized];
  const base = normalized.split("-")[0];
  if (LOCALE_MAP[base]) return LOCALE_MAP[base];
  return /^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(langCode.trim()) ? langCode.trim() : "en-US";
}

function pickBestWebVoice(locale: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const lowerLocale = locale.toLowerCase();
  const langPrefix = lowerLocale.split("-")[0];

  const exactMatches = voices.filter((v) => v.lang.toLowerCase() === lowerLocale);
  if (exactMatches.length) {
    return exactMatches.find((v) => !v.localService) || exactMatches[0];
  }

  const prefixMatches = voices.filter(
    (v) => v.lang.toLowerCase().startsWith(`${langPrefix}-`) || v.lang.toLowerCase() === langPrefix
  );
  if (prefixMatches.length) {
    return prefixMatches.find((v) => !v.localService) || prefixMatches[0];
  }

  return null;
}

export function stopSpeaking(): void {
  if (Capacitor.isNativePlatform()) {
    TextToSpeech.stop().catch(() => {});
    return;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text: string, langCode?: string, rate = 1, onEnd?: () => void): void {
  const trimmed = text.trim();
  if (!trimmed) {
    onEnd?.();
    return;
  }

  const targetLocale = resolveLocale(langCode);

  if (Capacitor.isNativePlatform()) {
    TextToSpeech.stop()
      .catch(() => {})
      .finally(() => {
        TextToSpeech.speak({
          text: trimmed,
          lang: targetLocale,
          rate,
          pitch: 1.0,
          volume: 1.0,
          category: "ambient",
        })
          .catch(() => {
            // Ignore native TTS errors if voice pack is unavailable
          })
          .finally(() => {
            onEnd?.();
          });
      });
    return;
  }

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(trimmed);
  if (langCode) {
    utterance.lang = targetLocale;
    const matchedVoice = pickBestWebVoice(targetLocale);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
  }
  utterance.rate = rate;
  if (onEnd) {
    utterance.onend = () => onEnd();
    utterance.onerror = () => onEnd();
  }
  window.speechSynthesis.speak(utterance);
}
