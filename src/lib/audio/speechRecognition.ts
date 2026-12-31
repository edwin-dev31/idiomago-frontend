interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex?: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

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
};

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

export function resolveRecognitionLocale(langCode?: string): string {
  if (!langCode) return "en-US";
  const base = langCode.trim().toLowerCase().split("-")[0];
  return LOCALE_MAP[base] || langCode;
}

export function startSpeechRecognition(options: {
  langCode?: string;
  continuous?: boolean;
  silenceTimeoutMs?: number;
  initialTimeoutMs?: number;
  onInterim?: (transcript: string) => void;
  onResult: (transcript: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}): BrowserSpeechRecognition | null {
  const Ctor = getRecognitionConstructor();
  if (!Ctor) {
    options.onError?.("unsupported");
    options.onEnd?.();
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = resolveRecognitionLocale(options.langCode);
  recognition.continuous = options.continuous ?? true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  const silenceMs = options.silenceTimeoutMs ?? 2500;
  const initialMs = options.initialTimeoutMs ?? 6000;

  let latestTranscript = "";
  let deliveredFinal = false;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;

  const clearSilenceTimer = () => {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const scheduleStopAfterSilence = (delayMs: number) => {
    clearSilenceTimer();
    silenceTimer = setTimeout(() => {
      try {
        recognition.stop();
      } catch {
        // ignore if already stopped
      }
    }, delayMs);
  };

  recognition.onresult = (event) => {
    const finalParts: string[] = [];
    const interimParts: string[] = [];

    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      const text = result?.[0]?.transcript?.trim() ?? "";
      if (!text) continue;
      if (result.isFinal) {
        finalParts.push(text);
      } else {
        interimParts.push(text);
      }
    }

    const combined = [...finalParts, ...interimParts].join(" ").replace(/\s+/g, " ").trim();
    if (!combined) return;

    latestTranscript = combined;
    options.onInterim?.(combined);

    // Keep listening while the user is speaking; stop only after sustained silence
    scheduleStopAfterSilence(silenceMs);
  };

  recognition.onerror = (event) => {
    clearSilenceTimer();
    options.onError?.(event.error || "unknown");
  };

  recognition.onend = () => {
    clearSilenceTimer();
    if (!deliveredFinal && latestTranscript) {
      deliveredFinal = true;
      options.onResult(latestTranscript);
    }
    options.onEnd?.();
  };

  try {
    recognition.start();
    scheduleStopAfterSilence(initialMs);
    return recognition;
  } catch {
    clearSilenceTimer();
    options.onError?.("start-failed");
    options.onEnd?.();
    return null;
  }
}

export function normalizeSpokenText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function scorePronunciation(expected: string, spoken: string): number {
  const expectedNorm = normalizeSpokenText(expected);
  const spokenNorm = normalizeSpokenText(spoken);
  if (!expectedNorm || !spokenNorm) return 0;
  if (expectedNorm === spokenNorm) return 100;

  const expectedWords = expectedNorm.split(" ").filter(Boolean);
  const spokenSet = new Set(spokenNorm.split(" ").filter(Boolean));
  if (expectedWords.length === 0) return 0;

  let matched = 0;
  for (const w of expectedWords) {
    if (spokenSet.has(w)) {
      matched += 1;
    }
  }
  return Math.round((matched / expectedWords.length) * 100);
}
