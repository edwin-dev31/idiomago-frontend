import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  MessageCircle,
  Mic,
  MicOff,
  Plane,
  Play,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Square,
  Utensils,
  Volume2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { sendRoleplayReply, RoleplayTurnDTO } from "@/lib/api/roleplayApi";
import { fetchVaultItems } from "@/lib/api/learningApi";
import { incrementChallenge } from "@/lib/api/challengesApi";
import { speakText, stopSpeaking } from "@/lib/audio/speech";
import {
  BrowserSpeechRecognition,
  isSpeechRecognitionSupported,
  startSpeechRecognition,
} from "@/lib/audio/speechRecognition";

interface RoleplayScenario {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  contextPlaceholder: string;
  starterAiMessage: string;
  starterTranslation: string;
  starterSuggestions: string[];
  icon: React.FC<{ className?: string }>;
  situationSlug?: string;
}

const SCENARIOS: RoleplayScenario[] = [
  {
    id: "airport",
    title: "Aeropuerto y Check-in",
    subtitle: "Vuelo demorado, pase de abordar y equipaje de mano.",
    prompt:
      "Friendly airport check-in agent helping a traveler check in and find their boarding gate.",
    contextPlaceholder:
      "Ej: Vuelo a Madrid con escala en Bogotá, llevo solo equipaje de mano y quiero asiento junto a la ventana...",
    starterAiMessage: "Good morning! Welcome to SkyAir. Are you checking in for a flight today?",
    starterTranslation:
      "¡Buenos días! Bienvenido a SkyAir. ¿Va a hacer el check-in para un vuelo hoy?",
    starterSuggestions: [
      "Yes, I'm flying to Madrid and I'd like to check in.",
      "Hi! I already checked in online, I just need to drop off my bag.",
    ],
    icon: Plane,
    situationSlug: "travel",
  },
  {
    id: "restaurant",
    title: "En un Restaurante",
    subtitle: "Pedir mesa, recomendaciones del chef y dividir la cuenta.",
    prompt: "Warm restaurant waiter taking an order, suggesting specials, and handling the bill.",
    contextPlaceholder:
      "Ej: Cena de aniversario para 2 personas, uno es vegetariano y queremos vino tinto...",
    starterAiMessage:
      "Hi there! Welcome in. Do you have a reservation or would you like a table for two?",
    starterTranslation: "¡Hola! Bienvenidos. ¿Tienen reservación o les gustaría una mesa para dos?",
    starterSuggestions: [
      "No reservation—could we get a table by the window?",
      "Table for two, please. What do you recommend tonight?",
    ],
    icon: Utensils,
    situationSlug: "dining",
  },
  {
    id: "interview",
    title: "Entrevista de Trabajo",
    subtitle: "Hablar de experiencia, fortalezas y trabajo en equipo.",
    prompt: "Encouraging hiring manager conducting a realistic, friendly job interview.",
    contextPlaceholder:
      "Ej: Entrevista para Desarrollador Backend Java Senior en una fintech remota. Tengo 4 años de experiencia con Spring Boot...",
    starterAiMessage:
      "Thanks for coming in today! To get the ball rolling, could you tell me a bit about yourself?",
    starterTranslation: "¡Gracias por venir hoy! Para empezar, ¿podrías contarme un poco sobre ti?",
    starterSuggestions: [
      "Sure! I'm a software developer who loves solving real problems.",
      "Thanks for having me! I have three years of experience working in agile teams.",
    ],
    icon: Briefcase,
    situationSlug: "work",
  },
  {
    id: "coffee",
    title: "Café con un Amigo",
    subtitle: "Ponerse al día, planes de fin de semana y modismos casuales.",
    prompt:
      "Close friend catching up over coffee after a few months apart, using casual everyday English.",
    contextPlaceholder:
      "Ej: Nos reencontramos después de 6 meses, acabo de cambiar de trabajo y planeo viajar el próximo mes...",
    starterAiMessage: "Hey! It's been ages! How have you been? What's new in your life?",
    starterTranslation: "¡Hola! ¡Hace siglos! ¿Cómo has estado? ¿Qué hay de nuevo en tu vida?",
    starterSuggestions: [
      "I've been super busy with work, but things are great!",
      "So good to catch up! Let's grab a coffee and talk.",
    ],
    icon: MessageCircle,
    situationSlug: "casual",
  },
  {
    id: "doctor",
    title: "Consulta Médica",
    subtitle: "Explicar síntomas leves, descanso y recomendaciones.",
    prompt: "Kind clinic doctor asking about mild cold/flu symptoms and giving simple advice.",
    contextPlaceholder:
      "Ej: Tengo dolor de garganta desde hace 3 días, un poco de tos seca y trabajo frente al computador...",
    starterAiMessage: "Hello! Come on in and have a seat. What brings you into the clinic today?",
    starterTranslation: "¡Hola! Pase y tome asiento. ¿Qué lo trae hoy por la clínica?",
    starterSuggestions: [
      "I've been feeling under the weather since Tuesday with a sore throat.",
      "Hi Doctor, I have a mild fever and I've been feeling really tired.",
    ],
    icon: HeartPulse,
    situationSlug: "health",
  },
  {
    id: "shopping",
    title: "Tienda y Cambios",
    subtitle: "Pedir tallas, preguntar precios o cambiar una prenda.",
    prompt:
      "Helpful retail store associate assisting a customer looking for a jacket or exchanging an item.",
    contextPlaceholder:
      "Ej: Quiero cambiar una chaqueta que compré ayer en talla M por una talla L, tengo el recibo...",
    starterAiMessage: "Hi! Welcome to our store. Are you looking for anything specific today?",
    starterTranslation: "¡Hola! Bienvenido a nuestra tienda. ¿Busca algo en específico hoy?",
    starterSuggestions: [
      "Yes, I'm looking for a light jacket in size medium.",
      "Hi! I bought this sweater last week and I'd like to exchange it.",
    ],
    icon: ShoppingBag,
    situationSlug: "money",
  },
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  translation?: string;
  feedback?: string;
  usedExpressions?: string[];
  showTranslation?: boolean;
}

const LEVELS = ["A2", "B1", "B2"] as const;

interface SavedRoleplaySession {
  scenarioId: string;
  level: (typeof LEVELS)[number];
  customContext: string;
  useVaultPhrases: boolean;
  messages: ChatMessage[];
  suggestedReplies: string[];
  usedSoFar: string[];
  updatedAt: number;
}

function getStorageKeys() {
  const userId = localStorage.getItem("userId") || "guest";
  return {
    sessionsKey: `idiomago:roleplay:sessions:${userId}`,
    activeKey: `idiomago:roleplay:active:${userId}`,
  };
}

function readSavedSessions(): Record<string, SavedRoleplaySession> {
  try {
    const raw = localStorage.getItem(getStorageKeys().sessionsKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSavedSessions(sessions: Record<string, SavedRoleplaySession>) {
  try {
    localStorage.setItem(getStorageKeys().sessionsKey, JSON.stringify(sessions));
  } catch {
    // ignore storage quota errors
  }
}

const RoleplayPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useViewMode("roleplay-scenarios-view-mode", "grid");
  const [savedSessions, setSavedSessions] = useState<Record<string, SavedRoleplaySession>>(() =>
    readSavedSessions()
  );
  const [configuringScenario, setConfiguringScenario] = useState<RoleplayScenario | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario | null>(() => {
    const activeId = localStorage.getItem(getStorageKeys().activeKey);
    if (!activeId) return null;
    const saved = readSavedSessions()[activeId];
    if (!saved) return null;
    return SCENARIOS.find((s) => s.id === activeId) || null;
  });

  const initialRestored = useMemo(() => {
    if (!selectedScenario) return null;
    return readSavedSessions()[selectedScenario.id] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [customContext, setCustomContext] = useState(initialRestored?.customContext ?? "");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>(initialRestored?.level ?? "B1");
  const [useVaultPhrases, setUseVaultPhrases] = useState(initialRestored?.useVaultPhrases ?? true);
  const [vaultExpressions, setVaultExpressions] = useState<string[]>([]);
  const [usedSoFar, setUsedSoFar] = useState<Set<string>>(
    () => new Set(initialRestored?.usedSoFar ?? [])
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => initialRestored?.messages ?? []);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>(
    () => initialRestored?.suggestedReplies ?? []
  );
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Audio play/pause & Mic status state
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const draftBeforeMicRef = useRef("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const micSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    fetchVaultItems({ size: 6 })
      .then((res) => {
        const items = res.content
          .map((item) => item.sourceText.trim())
          .filter(Boolean)
          .slice(0, 5);
        setVaultExpressions(items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const scenarioParam = searchParams.get("scenario");
    const contextParam = searchParams.get("context");
    if (!scenarioParam) return;
    const match = SCENARIOS.find((s) => s.id === scenarioParam);
    if (match) {
      setSelectedScenario(null);
      setConfiguringScenario(match);
      if (contextParam) {
        setCustomContext(contextParam.slice(0, 500));
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  // Auto-resize multiline chat composer (1 line up to ~128px)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  // Persist active roleplay conversation automatically to localStorage
  useEffect(() => {
    const { activeKey } = getStorageKeys();
    if (!selectedScenario) {
      localStorage.removeItem(activeKey);
      return;
    }
    localStorage.setItem(activeKey, selectedScenario.id);
    if (messages.length === 0) return;

    const snapshot: SavedRoleplaySession = {
      scenarioId: selectedScenario.id,
      level,
      customContext,
      useVaultPhrases,
      messages: messages.slice(-40),
      suggestedReplies,
      usedSoFar: Array.from(usedSoFar),
      updatedAt: Date.now(),
    };

    setSavedSessions((prev) => {
      const next = { ...prev, [selectedScenario.id]: snapshot };
      writeSavedSessions(next);
      return next;
    });
  }, [
    selectedScenario,
    level,
    customContext,
    useVaultPhrases,
    messages,
    suggestedReplies,
    usedSoFar,
  ]);

  // Persist active roleplay conversation automatically to localStorage
  useEffect(() => {
    const { activeKey } = getStorageKeys();
    if (!selectedScenario) {
      localStorage.removeItem(activeKey);
      return;
    }
    localStorage.setItem(activeKey, selectedScenario.id);
    if (messages.length === 0) return;

    const snapshot: SavedRoleplaySession = {
      scenarioId: selectedScenario.id,
      level,
      customContext,
      useVaultPhrases,
      messages: messages.slice(-40),
      suggestedReplies,
      usedSoFar: Array.from(usedSoFar),
      updatedAt: Date.now(),
    };

    setSavedSessions((prev) => {
      const next = { ...prev, [selectedScenario.id]: snapshot };
      writeSavedSessions(next);
      return next;
    });
  }, [
    selectedScenario,
    level,
    customContext,
    useVaultPhrases,
    messages,
    suggestedReplies,
    usedSoFar,
  ]);

  const toggleSpeak = (key: string, text: string, rate = 1) => {
    if (playingKey === key) {
      stopSpeaking();
      setPlayingKey(null);
      return;
    }
    setPlayingKey(key);
    speakText(text, "en", rate, () => {
      setPlayingKey((current) => (current === key ? null : current));
    });
  };

  const stopAllAudio = () => {
    stopSpeaking();
    setPlayingKey(null);
  };

  const startScenario = (scenario: RoleplayScenario) => {
    stopAllAudio();
    setConfiguringScenario(null);
    setSelectedScenario(scenario);
    setUsedSoFar(new Set());
    setDraft("");
    setMessages([
      {
        id: "starter",
        role: "assistant",
        content: scenario.starterAiMessage,
        translation: scenario.starterTranslation,
        showTranslation: false,
      },
    ]);
    setSuggestedReplies(scenario.starterSuggestions);
    toggleSpeak("starter-1x", scenario.starterAiMessage, 1);
  };

  const resumeSavedScenario = (scenario: RoleplayScenario, saved: SavedRoleplaySession) => {
    stopAllAudio();
    setConfiguringScenario(null);
    setSelectedScenario(scenario);
    setLevel(saved.level);
    setCustomContext(saved.customContext);
    setUseVaultPhrases(saved.useVaultPhrases);
    setMessages(saved.messages);
    setSuggestedReplies(saved.suggestedReplies);
    setUsedSoFar(new Set(saved.usedSoFar));
    setDraft("");
  };

  const handleResetScenario = () => {
    if (!selectedScenario) return;
    stopAllAudio();
    recognitionRef.current?.abort();
    setListening(false);
    setSavedSessions((prev) => {
      const next = { ...prev };
      delete next[selectedScenario.id];
      writeSavedSessions(next);
      return next;
    });
    startScenario(selectedScenario);
    toast.success("Conversación reiniciada");
  };

  const handleSend = async (overrideText?: string) => {
    if (!selectedScenario || sending) return;
    const text = (overrideText ?? draft).trim();
    if (!text) return;

    stopAllAudio();
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const history: RoleplayTurnDTO[] = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setSendError(null);
    setSending(true);

    try {
      const response = await sendRoleplayReply({
        scenario: selectedScenario.prompt,
        customContext: customContext.trim() || undefined,
        targetLanguage: "en",
        nativeLanguage: "es",
        level,
        userMessage: text,
        history,
        targetExpressions: useVaultPhrases ? vaultExpressions : [],
      });

      const aiId = `ai-${Date.now()}`;
      const aiMsg: ChatMessage = {
        id: aiId,
        role: "assistant",
        content: response.reply,
        translation: response.translation,
        feedback: response.feedback,
        usedExpressions: response.usedExpressions,
        showTranslation: false,
      };

      setMessages((prev) => [...prev, aiMsg]);
      setSuggestedReplies(response.suggestedReplies || []);
      if (response.usedExpressions && response.usedExpressions.length > 0) {
        setUsedSoFar((prev) => {
          const next = new Set(prev);
          response.usedExpressions.forEach((e) => next.add(e.toLowerCase()));
          return next;
        });
      }

      toggleSpeak(`${aiId}-1x`, response.reply, 1);
      incrementChallenge("roleplay-explorer", 1).catch(() => {});
      if (selectedScenario.situationSlug === "work") {
        incrementChallenge("ace-work-english", 1).catch(() => {});
      }
    } catch (err: unknown) {
      // Restore draft and remove failed optimistic message so user doesn't lose text
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setDraft(text);

      const axiosErr = err as {
        response?: {
          status?: number;
          data?: { message?: string; errors?: Record<string, string> };
        };
      };
      const status = axiosErr?.response?.status;
      const data = axiosErr?.response?.data;
      const fieldError = data?.errors ? Object.values(data.errors)[0] : undefined;
      let friendlyMsg = fieldError || data?.message;

      if (status === 400 && text.length > 1000) {
        friendlyMsg = `Tu mensaje tiene ${text.length} caracteres y el máximo permitido por turno es 1000. Acórtalo un poco para enviarlo.`;
      } else if (!friendlyMsg) {
        friendlyMsg = "No se pudo obtener respuesta del Roleplay. Intenta de nuevo.";
      }

      setSendError(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setSending(false);
    }
  };

  const handleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopAllAudio();
    recognitionRef.current?.abort();
    draftBeforeMicRef.current = draft.trim();
    setListening(true);

    const mergeWithBase = (spoken: string) => {
      const base = draftBeforeMicRef.current;
      return base ? `${base} ${spoken}`.trim() : spoken;
    };

    recognitionRef.current = startSpeechRecognition({
      langCode: "en",
      onInterim: (liveTranscript) => {
        setDraft(mergeWithBase(liveTranscript));
      },
      onResult: (finalTranscript) => {
        setDraft(mergeWithBase(finalTranscript));
      },
      onError: (err) => {
        if (err !== "no-speech" && err !== "aborted") {
          toast.error("No se pudo usar el micrófono.");
        }
      },
      onEnd: () => setListening(false),
    });
  };

  const toggleTranslation = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, showTranslation: !m.showTranslation } : m))
    );
  };

  // --- PRE-CHAT CONTEXT SETUP ---
  if (configuringScenario && !selectedScenario) {
    const Icon = configuringScenario.icon;
    return (
      <div className="max-w-2xl mx-auto space-y-5 pb-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setConfiguringScenario(null)}
            aria-label="Volver a escenarios"
            className="neo-icon-btn h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--neo-ink)]">
              {configuringScenario.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
              {configuringScenario.subtitle}
            </p>
          </div>
        </div>

        <div className="neo-raised rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] flex items-center justify-center shrink-0">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-bold text-base text-[var(--neo-ink)]">
                Personaliza el contexto (opcional)
              </h2>
              <p className="text-xs text-[var(--neo-ink-muted)]">
                Cuéntale a la IA detalles específicos para que el roleplay se adapte a ti.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="roleplay-context"
              className="text-xs font-semibold text-[var(--neo-ink)]"
            >
              Contexto de la situación
            </label>
            <textarea
              id="roleplay-context"
              rows={3}
              maxLength={500}
              value={customContext}
              onChange={(e) => setCustomContext(e.target.value)}
              placeholder={configuringScenario.contextPlaceholder}
              className="w-full rounded-2xl border border-border/60 bg-background/70 px-4 py-3 text-base sm:text-sm text-[var(--neo-ink)] placeholder:text-[var(--neo-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--neo-accent)]/50 resize-none"
            />
            <p className="text-[11px] text-[var(--neo-ink-muted)] text-right">
              {customContext.length}/500
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[var(--neo-ink-muted)]">Nivel:</span>
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    level === lvl
                      ? "bg-[var(--neo-accent)] text-white"
                      : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {vaultExpressions.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--neo-ink)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useVaultPhrases}
                  onChange={(e) => setUseVaultPhrases(e.target.checked)}
                  className="rounded border-border accent-[var(--neo-accent)]"
                />
                Usar expresiones de mi Bóveda ({vaultExpressions.length})
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfiguringScenario(null)}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => startScenario(configuringScenario)}
              className="rounded-xl gap-2 px-6"
            >
              <Play className="h-4 w-4 fill-current" />
              Comenzar conversación
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --- SCENARIO PICKER ---
  if (!selectedScenario) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--neo-ink)] tracking-tight">
              Roleplay con IA
            </h1>
            <p className="text-sm text-[var(--neo-ink-muted)] max-w-2xl">
              Practica conversaciones reales sin presión. Elige un escenario, dale tu propio
              contexto si quieres y recibe feedback natural al instante.
            </p>
          </div>
          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>

        {viewMode === "list" ? (
          <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
            {SCENARIOS.map((sc) => {
              const Icon = sc.icon;
              const saved = savedSessions[sc.id];
              const hasSavedChat = !!saved && saved.messages.length > 1;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    if (hasSavedChat) {
                      resumeSavedScenario(sc, saved);
                    } else {
                      setCustomContext("");
                      setConfiguringScenario(sc);
                    }
                  }}
                  className="w-full px-4 py-3.5 text-left flex items-center gap-3.5 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] flex items-center justify-center shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-sm text-[var(--neo-ink)] truncate">{sc.title}</h2>
                    <p className="text-xs text-[var(--neo-ink-muted)] truncate mt-0.5">
                      {sc.subtitle}
                    </p>
                  </div>
                  {hasSavedChat ? (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] shrink-0">
                      Continuar ({saved.messages.length})
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[var(--neo-accent)] shrink-0">
                      Iniciar →
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SCENARIOS.map((sc) => {
              const Icon = sc.icon;
              const saved = savedSessions[sc.id];
              const hasSavedChat = !!saved && saved.messages.length > 1;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    if (hasSavedChat) {
                      resumeSavedScenario(sc, saved);
                    } else {
                      setCustomContext("");
                      setConfiguringScenario(sc);
                    }
                  }}
                  className={`neo-raised rounded-2xl p-5 text-left hover:-translate-y-0.5 transition-transform space-y-3 border ${
                    hasSavedChat ? "border-[var(--neo-accent)]/35" : "border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-11 w-11 rounded-2xl bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    {hasSavedChat && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--neo-accent)]/12 text-[var(--neo-accent)]">
                        Continuar ({saved.messages.length} msgs)
                      </span>
                    )}
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-[var(--neo-ink)]">{sc.title}</h2>
                    <p className="text-xs text-[var(--neo-ink-muted)] mt-1">{sc.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- ACTIVE CHAT (FIXED VIEWPORT LAYOUT — COMPOSER ALWAYS PINNED AT BOTTOM) ---
  return (
    <div className="max-w-3xl mx-auto h-[calc(100dvh-10.5rem)] md:h-[calc(100dvh-6.25rem)] flex flex-col gap-3">
      {/* Pinned Top Header */}
      <div className="shrink-0 space-y-2">
        <div className="neo-raised rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                recognitionRef.current?.abort();
                stopAllAudio();
                setSelectedScenario(null);
              }}
              aria-label="Cambiar escenario"
              className="neo-icon-btn h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h2 className="font-bold text-sm sm:text-base text-[var(--neo-ink)] truncate">
                {selectedScenario.title}
              </h2>
              <p className="text-[11px] text-[var(--neo-ink-muted)] truncate">
                Nivel {level} · Inglés → Español
                {customContext.trim() ? ` · ${customContext.trim()}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {playingKey && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={stopAllAudio}
                className="rounded-xl h-8 px-3 text-xs gap-1.5"
              >
                <Square className="h-3 w-3 fill-current" />
                <span className="hidden sm:inline">Pausar audio</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleResetScenario}
              title="Reiniciar conversación"
              className="rounded-xl h-8 px-2.5 text-xs gap-1 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reiniciar</span>
            </Button>
          </div>
        </div>

        {/* Vault target expressions strip */}
        {useVaultPhrases && vaultExpressions.length > 0 && (
          <div className="neo-raised rounded-2xl px-3.5 py-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--neo-ink-muted)] shrink-0">
              Bóveda:
            </span>
            {vaultExpressions.map((expr) => {
              const used = usedSoFar.has(expr.toLowerCase());
              return (
                <span
                  key={expr}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    used
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-black/5 dark:bg-white/10 text-[var(--neo-ink-muted)]"
                  }`}
                >
                  {used && <CheckCircle2 className="h-3 w-3" />}
                  {expr}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Scrollable Messages Container */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide space-y-3 py-1 px-0.5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const key1x = `${msg.id}-1x`;
          const keySlow = `${msg.id}-slow`;
          const isPlaying1x = playingKey === key1x;
          const isPlayingSlow = playingKey === keySlow;

          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 space-y-2 ${
                  isUser ? "bg-[var(--neo-accent)] text-white" : "neo-raised text-[var(--neo-ink)]"
                }`}
              >
                <p className="text-sm sm:text-[15px] leading-relaxed">{msg.content}</p>

                {!isUser && (
                  <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => toggleSpeak(key1x, msg.content, 1)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors ${
                        isPlaying1x
                          ? "bg-[var(--neo-accent)] text-white"
                          : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] bg-black/5 dark:bg-white/5"
                      }`}
                    >
                      {isPlaying1x ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      {isPlaying1x ? "Pausar" : "1x"}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSpeak(keySlow, msg.content, 0.72)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors ${
                        isPlayingSlow
                          ? "bg-[var(--neo-accent)] text-white"
                          : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] bg-black/5 dark:bg-white/5"
                      }`}
                    >
                      {isPlayingSlow ? <Square className="h-3 w-3 fill-current" /> : "0.75x"}
                    </button>

                    {msg.translation && (
                      <button
                        type="button"
                        onClick={() => toggleTranslation(msg.id)}
                        className="text-[11px] font-medium text-[var(--neo-ink-muted)] hover:text-[var(--neo-accent)] flex items-center gap-1 ml-1"
                      >
                        {msg.showTranslation ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        {msg.showTranslation ? "Ocultar" : "Traducir"}
                      </button>
                    )}
                  </div>
                )}

                {!isUser && msg.showTranslation && msg.translation && (
                  <p className="text-xs italic text-[var(--neo-ink-muted)] border-t border-border/40 pt-1.5">
                    {msg.translation}
                  </p>
                )}
              </div>

              {!isUser && msg.feedback && (
                <div className="mt-1.5 max-w-[90%] sm:max-w-[82%] px-3 py-2 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{msg.feedback}</span>
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="neo-raised rounded-2xl px-4 py-3 max-w-[200px] text-xs text-[var(--neo-ink-muted)] animate-pulse">
            Escribiendo respuesta...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Pinned Bottom Area: Suggested Replies + Mic Banner + Composer */}
      <div className="shrink-0 space-y-2 pt-1">
        {!sending && suggestedReplies.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-0.5">
            {suggestedReplies.map((sug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(sug)}
                className="shrink-0 max-w-[280px] sm:max-w-none truncate sm:whitespace-normal text-left text-xs px-3 py-1.5 rounded-xl border border-[var(--neo-accent)]/30 bg-[var(--neo-accent)]/5 text-[var(--neo-ink)] hover:bg-[var(--neo-accent)]/12 transition-colors"
              >
                “{sug}”
              </button>
            ))}
          </div>
        )}

        {listening && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
              Micrófono encendido — habla en inglés...
            </span>
            <button
              type="button"
              onClick={handleVoiceInput}
              className="underline font-bold shrink-0"
            >
              Detener
            </button>
          </div>
        )}

        {sendError && (
          <div className="px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-center justify-between gap-2">
            <span>{sendError}</span>
            <button
              type="button"
              onClick={() => setSendError(null)}
              className="underline font-bold shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="neo-raised rounded-2xl p-2 flex items-end gap-2"
        >
          {micSupported && (
            <Button
              type="button"
              variant={listening ? "destructive" : "ghost"}
              onClick={handleVoiceInput}
              aria-label={listening ? "Detener micrófono" : "Activar micrófono"}
              className={`h-11 px-3 rounded-xl shrink-0 gap-1.5 text-xs font-bold ${
                listening ? "ring-2 ring-rose-500/50 animate-pulse" : ""
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span className="hidden sm:inline">{listening ? "ON" : "Hablar"}</span>
            </Button>
          )}
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (sendError) setSendError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={listening ? "Escuchando tu voz..." : "Escribe tu respuesta en inglés..."}
            disabled={sending}
            className="flex-1 min-h-[44px] max-h-32 py-2.5 px-2 text-base leading-snug bg-transparent text-[var(--neo-ink)] placeholder:text-[var(--neo-ink-muted)]/70 focus:outline-none resize-none overflow-y-auto"
          />
          <Button
            type="submit"
            disabled={sending || !draft.trim()}
            className="h-11 px-4 rounded-xl shrink-0 gap-1.5"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Enviar</span>
          </Button>
        </form>
      </div>
    </div>
  );
};

export default RoleplayPage;
