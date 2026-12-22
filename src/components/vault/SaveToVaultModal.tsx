import React, { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus, Check } from "lucide-react";
import toast from "react-hot-toast";
import { CollectionDTO, LearningItem, LearningItemType } from "@/types";
import {
  createCollection,
  createVaultItem,
  fetchCollections,
  updateVaultItem,
} from "@/lib/learningApi";
import { TRANSLATOR_LANGUAGES } from "@/lib/nativeTranslator";

export interface SaveToVaultInitialValues {
  itemType?: LearningItemType;
  sourceLanguageCode?: string;
  targetLanguageCode?: string;
  sourceText?: string;
  translatedText?: string;
  contextSentence?: string;
  personalNote?: string;
  studyEnabled?: boolean;
  collectionIds?: number[];
}

interface SaveToVaultModalProps {
  open: boolean;
  onClose: () => void;
  initialValues?: SaveToVaultInitialValues;
  editingItem?: LearningItem | null;
  onSaved?: (item: LearningItem) => void;
}

const ITEM_TYPES: { value: LearningItemType; label: string }[] = [
  { value: "WORD", label: "Word" },
  { value: "EXPRESSION", label: "Expression" },
  { value: "PHRASE", label: "Phrase" },
];

const GROUP_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#ef4444"];

const FIELD_CLASS =
  "w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--neo-ink)] bg-black/[0.03] dark:bg-white/[0.04] border border-border/70 placeholder:text-[var(--neo-ink-muted)]/60 focus:outline-none focus:border-[var(--neo-accent)] focus:ring-2 focus:ring-[var(--neo-accent)]/15 transition-colors";

export const SaveToVaultModal: React.FC<SaveToVaultModalProps> = ({
  open,
  onClose,
  initialValues,
  editingItem,
  onSaved,
}) => {
  const [itemType, setItemType] = useState<LearningItemType>("WORD");
  const [sourceLanguageCode, setSourceLanguageCode] = useState("en");
  const [targetLanguageCode, setTargetLanguageCode] = useState("es");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [contextSentence, setContextSentence] = useState("");
  const [personalNote, setPersonalNote] = useState("");
  const [studyEnabled, setStudyEnabled] = useState(true);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<number[]>([]);

  const [collections, setCollections] = useState<CollectionDTO[]>([]);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingLockRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    savingLockRef.current = false;
    setSaving(false);

    fetchCollections()
      .then(setCollections)
      .catch(() => {
        // ignore quietly
      });

    if (editingItem) {
      setItemType(editingItem.itemType);
      setSourceLanguageCode(editingItem.sourceLanguageCode);
      setTargetLanguageCode(editingItem.targetLanguageCode);
      setSourceText(editingItem.sourceText);
      setTranslatedText(editingItem.translatedText);
      setContextSentence(editingItem.contextSentence || "");
      setPersonalNote(editingItem.personalNote || "");
      setStudyEnabled(editingItem.studyEnabled);
      setSelectedCollectionIds(editingItem.collections.map((c) => c.id));
      setShowDetails(true);
    } else {
      const initialSource = initialValues?.sourceText || "";
      const initialTranslated = initialValues?.translatedText || "";
      const wordCount = initialSource.trim().split(/\s+/).filter(Boolean).length || 0;
      const inferredType =
        initialValues?.itemType ||
        (wordCount >= 4 ? "PHRASE" : wordCount >= 2 ? "EXPRESSION" : "WORD");

      setItemType(inferredType);
      setSourceLanguageCode(initialValues?.sourceLanguageCode || "en");
      setTargetLanguageCode(initialValues?.targetLanguageCode || "es");
      setSourceText(initialSource);
      setTranslatedText(initialTranslated);
      setContextSentence(initialValues?.contextSentence || "");
      setPersonalNote(initialValues?.personalNote || "");
      setStudyEnabled(initialValues?.studyEnabled ?? true);
      setSelectedCollectionIds(initialValues?.collectionIds || []);
      setShowDetails(!initialSource.trim() || !initialTranslated.trim());
    }
    setShowNewGroup(false);
    setNewGroupName("");
  }, [open, editingItem, initialValues]);

  const toggleCollection = (id: number) => {
    setSelectedCollectionIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleCreateGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) return;
    try {
      const color = GROUP_COLORS[collections.length % GROUP_COLORS.length];
      const created = await createCollection({ name: trimmed, color });
      setCollections((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedCollectionIds((prev) => [...prev, created.id]);
      setNewGroupName("");
      setShowNewGroup(false);
      toast.success(`Group "${created.name}" created`);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not create group";
      toast.error(message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingLockRef.current || saving) return;

    if (!sourceText.trim() || !translatedText.trim()) {
      setShowDetails(true);
      toast.error("Both original text and translation are required");
      return;
    }

    savingLockRef.current = true;
    setSaving(true);
    try {
      const saved = editingItem
        ? await updateVaultItem(editingItem.id, {
            itemType,
            sourceLanguageCode,
            targetLanguageCode,
            sourceText: sourceText.trim(),
            translatedText: translatedText.trim(),
            contextSentence: contextSentence.trim() || undefined,
            personalNote: personalNote.trim() || undefined,
            studyEnabled,
            collectionIds: selectedCollectionIds,
          })
        : await createVaultItem({
            itemType,
            sourceLanguageCode,
            targetLanguageCode,
            sourceText: sourceText.trim(),
            translatedText: translatedText.trim(),
            contextSentence: contextSentence.trim() || undefined,
            personalNote: personalNote.trim() || undefined,
            studyEnabled,
            collectionIds: selectedCollectionIds,
          });

      toast.success(editingItem ? "Item updated" : "Saved to your Vault!");
      onSaved?.(saved);
      onClose();
    } catch (err: unknown) {
      savingLockRef.current = false;
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save item";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="bg-[var(--neo-surface-alt)] dark:bg-[#141416] border border-border/80 shadow-2xl rounded-2xl p-5 sm:p-6 max-w-md max-h-[90vh] overflow-y-auto scrollbar-hide">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-[var(--neo-ink)] tracking-tight">
            {editingItem ? "Editar elemento" : "Guardar en mi Bóveda"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Guarda o edita una expresión en tu Bóveda personal
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Compact Preview Card (when adding pre-filled item) */}
          {!editingItem && !showDetails && (
            <div className="rounded-2xl p-4 bg-black/[0.03] dark:bg-white/[0.04] border border-border/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--neo-accent)]">
                  {ITEM_TYPES.find((t) => t.value === itemType)?.label || itemType} ·{" "}
                  {sourceLanguageCode.toUpperCase()} → {targetLanguageCode.toUpperCase()}
                </span>
                <a
                  href="#edit-details"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowDetails(true);
                  }}
                  className="text-xs font-medium text-[var(--neo-accent)] underline underline-offset-2 hover:opacity-80"
                >
                  Editar detalles
                </a>
              </div>
              <p className="text-base font-extrabold text-[var(--neo-ink)] leading-snug">
                {sourceText}
              </p>
              <p className="text-sm font-medium text-[var(--neo-ink-muted)]">{translatedText}</p>
              {contextSentence && (
                <p className="text-xs italic text-[var(--neo-ink-muted)]/90 pt-1 border-t border-border/40">
                  &ldquo;{contextSentence}&rdquo;
                </p>
              )}
            </div>
          )}

          {/* Expandable Full Editor */}
          {showDetails && (
            <div className="space-y-3.5">
              {!editingItem && sourceText.trim() && translatedText.trim() && (
                <div className="flex justify-end">
                  <a
                    href="#hide-details"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowDetails(false);
                    }}
                    className="text-xs font-medium text-[var(--neo-accent)] underline underline-offset-2 hover:opacity-80"
                  >
                    Ocultar detalles
                  </a>
                </div>
              )}

              {/* Segmented Control for Type */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Tipo
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-border/50">
                  {ITEM_TYPES.map((t) => {
                    const active = itemType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setItemType(t.value)}
                        className={`py-1.5 rounded-lg text-xs font-medium transition-all ${
                          active
                            ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] font-semibold shadow-sm"
                            : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Language pair */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                    Idioma origen
                  </label>
                  <select
                    value={sourceLanguageCode}
                    onChange={(e) => setSourceLanguageCode(e.target.value)}
                    className={`${FIELD_CLASS} h-10 py-0 cursor-pointer`}
                  >
                    {TRANSLATOR_LANGUAGES.map((l) => (
                      <option
                        key={l.code}
                        value={l.code}
                        className="bg-popover text-popover-foreground"
                      >
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                    Idioma destino
                  </label>
                  <select
                    value={targetLanguageCode}
                    onChange={(e) => setTargetLanguageCode(e.target.value)}
                    className={`${FIELD_CLASS} h-10 py-0 cursor-pointer`}
                  >
                    {TRANSLATOR_LANGUAGES.map((l) => (
                      <option
                        key={l.code}
                        value={l.code}
                        className="bg-popover text-popover-foreground"
                      >
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Source & Translation */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Original *
                </label>
                <input
                  type="text"
                  value={sourceText}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder="Palabra, expresión o frase"
                  className={FIELD_CLASS}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Traducción *
                </label>
                <input
                  type="text"
                  value={translatedText}
                  onChange={(e) => setTranslatedText(e.target.value)}
                  placeholder="Significado en tu idioma"
                  className={FIELD_CLASS}
                  required
                />
              </div>

              {/* Context sentence */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Frase de contexto (opcional)
                </label>
                <textarea
                  rows={2}
                  value={contextSentence}
                  onChange={(e) => setContextSentence(e.target.value)}
                  placeholder="Oración donde la viste o escuchaste"
                  className={`${FIELD_CLASS} resize-none`}
                />
              </div>

              {/* Personal note */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Nota personal (opcional)
                </label>
                <input
                  type="text"
                  value={personalNote}
                  onChange={(e) => setPersonalNote(e.target.value)}
                  placeholder="Matiz, truco de memoria..."
                  className={FIELD_CLASS}
                />
              </div>

              {/* Study toggle */}
              <label className="flex items-center justify-between pt-2 border-t border-border/50 cursor-pointer select-none">
                <div>
                  <p className="text-sm font-medium text-[var(--neo-ink)]">
                    Incluir en práctica diaria (SRS)
                  </p>
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Desactívalo para guardarla solo como referencia
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={studyEnabled}
                  onChange={(e) => setStudyEnabled(e.target.checked)}
                  className="h-4 w-4 accent-sky-500 rounded"
                />
              </label>
            </div>
          )}

          {/* Groups / Collections (compact, always accessible) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Grupos (opcional)
              </label>
              <button
                type="button"
                onClick={() => setShowNewGroup((v) => !v)}
                className="text-xs font-medium text-[var(--neo-accent)] hover:underline inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Nuevo grupo
              </button>
            </div>

            {showNewGroup && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Ej: Entrevistas, Viajes..."
                  className={`${FIELD_CLASS} h-9 py-0`}
                />
                <Button type="button" size="sm" onClick={handleCreateGroup} className="rounded-xl">
                  Crear
                </Button>
              </div>
            )}

            {collections.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {collections.map((col) => {
                  const active = selectedCollectionIds.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => toggleCollection(col.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                        active
                          ? "bg-[var(--neo-accent)]/12 border-[var(--neo-accent)]/40 text-[var(--neo-accent)] font-semibold"
                          : "border-border/60 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:border-border"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: col.color || "#0ea5e9" }}
                      />
                      <span>{col.name}</span>
                      {active && <Check className="h-3 w-3" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="rounded-xl px-5">
              {saving ? "Guardando..." : editingItem ? "Actualizar" : "Guardar en Bóveda"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
