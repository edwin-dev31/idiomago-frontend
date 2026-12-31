import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BatchImportResult, CollectionDTO } from "@/types";
import { downloadVaultImportTemplate, importVaultItems } from "@/lib/api/learningApi";
import { TRANSLATOR_LANGUAGES } from "@/lib/nativeTranslator";

interface ImportVaultModalProps {
  open: boolean;
  onClose: () => void;
  collections: CollectionDTO[];
  onImported?: (result: BatchImportResult) => void;
}

const FIELD_CLASS =
  "w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--neo-ink)] bg-black/[0.03] dark:bg-white/[0.04] border border-border/70 placeholder:text-[var(--neo-ink-muted)]/60 focus:outline-none focus:border-[var(--neo-accent)] focus:ring-2 focus:ring-[var(--neo-accent)]/15 transition-colors";

const ACCEPTED_EXTENSIONS = [".xlsx", ".xls"];

const REQUIRED_COLUMNS = ["Palabra", "Traducción"];
const OPTIONAL_COLUMNS = [
  "Idioma origen",
  "Idioma destino",
  "Tipo",
  "Ejemplo",
  "Nota personal",
  "Grupos",
  "Estudiar",
];

export const ImportVaultModal: React.FC<ImportVaultModalProps> = ({
  open,
  onClose,
  collections,
  onImported,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [studyEnabled, setStudyEnabled] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<number[]>([]);
  const [importing, setImporting] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [result, setResult] = useState<BatchImportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setResult(null);
    setImporting(false);
    setSelectedCollectionIds([]);
  }, [open]);

  const toggleCollection = (id: number) => {
    setSelectedCollectionIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSelectFile = (selected: File | null) => {
    if (!selected) return;
    const lower = selected.name.toLowerCase();
    const isValid = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isValid) {
      toast.error("Formato no soportado. Sube un archivo Excel (.xlsx o .xls)");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      toast.error("El archivo supera el límite de 5 MB");
      return;
    }
    setFile(selected);
    setResult(null);
  };

  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true);
    try {
      const blob = await downloadVaultImportTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "idiomago-vault-template.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("No se pudo descargar la plantilla");
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || importing) return;

    setImporting(true);
    try {
      const res = await importVaultItems({
        file,
        defaultSourceLanguageCode: sourceLang,
        defaultTargetLanguageCode: targetLang,
        studyEnabled,
        skipDuplicates,
        collectionIds: selectedCollectionIds,
      });
      setResult(res);
      if (res.importedCount > 0) {
        toast.success(
          `Se importaron ${res.importedCount} ${res.importedCount === 1 ? "palabra" : "palabras"} al baúl`
        );
        onImported?.(res);
      } else if (res.skippedDuplicatesCount > 0 && res.errorCount === 0) {
        toast("Todas las filas ya existían en tu baúl");
      } else {
        toast.error("No se pudo importar ninguna fila. Revisa los errores.");
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Error al importar el archivo Excel";
      toast.error(message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="bg-[var(--neo-surface-alt)] dark:bg-[#141416] border border-border/80 shadow-2xl rounded-2xl p-5 sm:p-6 max-w-lg max-h-[90vh] overflow-y-auto scrollbar-hide">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-[var(--neo-ink)] tracking-tight flex items-center gap-2">
            {result ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            ) : (
              <FileSpreadsheet className="h-5 w-5 text-[var(--neo-accent)]" />
            )}
            {result ? "Resumen de importación" : "Importar palabras desde Excel"}
          </DialogTitle>
          <DialogDescription className="text-xs text-[var(--neo-ink-muted)]">
            {result
              ? file
                ? `Archivo procesado: ${file.name}`
                : "Resultado del lote procesado en tu Bóveda."
              : "Sube un archivo Excel (.xlsx o .xls) para guardar múltiples palabras en tu Bóveda con su flujo completo de estudio (SRS)."}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 py-3.5 px-2">
                <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {result.importedCount}
                </p>
                <p className="text-xs font-medium text-[var(--neo-ink-muted)] mt-0.5">Importadas</p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 py-3.5 px-2">
                <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                  {result.skippedDuplicatesCount}
                </p>
                <p className="text-xs font-medium text-[var(--neo-ink-muted)] mt-0.5">Duplicadas</p>
              </div>
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/20 py-3.5 px-2">
                <p className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                  {result.errorCount}
                </p>
                <p className="text-xs font-medium text-[var(--neo-ink-muted)] mt-0.5">Errores</p>
              </div>
            </div>

            {result.createdCollections.length > 0 && (
              <div className="rounded-xl p-3.5 bg-black/[0.025] dark:bg-white/[0.035] border border-border/60 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                  Grupos nuevos creados
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.createdCollections.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--neo-accent)]/10 text-[var(--neo-accent)] border border-[var(--neo-accent)]/25"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {result.errors.length > 0 && (
              <div className="rounded-xl p-3.5 bg-rose-500/5 border border-rose-500/20 space-y-2">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Filas con errores ({result.errors.length})
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {result.errors.map((err, idx) => (
                    <div
                      key={`${err.row}-${idx}`}
                      className="flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>
                        Fila {err.row}
                        {err.sourceText ? ` ("${err.sourceText}")` : ""}: {err.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResult(null);
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="rounded-xl"
              >
                Importar otro archivo
              </Button>
              <Button type="button" onClick={onClose} className="rounded-xl px-5">
                Listo
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleImport} className="space-y-4 pt-1">
            {/* Template & column structure guide */}
            <div className="rounded-2xl p-4 bg-black/[0.025] dark:bg-white/[0.035] border border-border/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                  Columnas del archivo
                </span>
                <button
                  type="button"
                  disabled={downloadingTemplate}
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 hover:bg-[var(--neo-accent)]/15 transition-colors disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloadingTemplate ? "Descargando..." : "Descargar plantilla (.xlsx)"}
                </button>
              </div>

              {/* Required columns */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--neo-accent)]" />
                  <span className="text-[11px] font-semibold text-[var(--neo-ink)]">
                    Obligatorias
                  </span>
                  <span className="text-[11px] text-[var(--neo-ink-muted)]">
                    (mínimo requerido por fila)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {REQUIRED_COLUMNS.map((col) => (
                    <span
                      key={col}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--neo-accent)]/12 text-[var(--neo-accent)] border border-[var(--neo-accent)]/30"
                    >
                      {col}
                      <span className="text-[10px] opacity-80">*</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Optional columns */}
              <div className="space-y-1.5 pt-2.5 border-t border-border/50">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--neo-ink-muted)]/50" />
                  <span className="text-[11px] font-semibold text-[var(--neo-ink-muted)]">
                    Opcionales
                  </span>
                  <span className="text-[11px] text-[var(--neo-ink-muted)]/80">
                    (si faltan, usan los valores de abajo)
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {OPTIONAL_COLUMNS.map((col) => (
                    <span
                      key={col}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/70 dark:bg-white/[0.05] text-[var(--neo-ink-muted)] border border-border/60"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* File dropzone */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleSelectFile(e.dataTransfer.files?.[0] || null);
                }}
                className="cursor-pointer rounded-2xl border-2 border-dashed border-border/80 hover:border-[var(--neo-accent)]/60 bg-black/[0.02] dark:bg-white/[0.02] p-5 text-center transition-colors"
              >
                {file ? (
                  <div className="flex items-center justify-between gap-3 text-left">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="h-5 w-5 text-[var(--neo-accent)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--neo-ink)] truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-[var(--neo-ink-muted)]">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        setResult(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="p-1.5 rounded-lg text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5"
                      aria-label="Quitar archivo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Upload className="h-6 w-6 mx-auto text-[var(--neo-ink-muted)]" />
                    <p className="text-sm font-medium text-[var(--neo-ink)]">
                      Haz clic o arrastra tu archivo Excel aquí
                    </p>
                    <p className="text-xs text-[var(--neo-ink-muted)]">
                      .xlsx o .xls · Máx. 500 filas (5 MB)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Default languages */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Idioma origen (defecto)
                </label>
                <select
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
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
                  Idioma destino (defecto)
                </label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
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

            {/* Optional collections */}
            {collections.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
                  Asignar a grupos (opcional)
                </label>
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
              </div>
            )}

            {/* Toggles */}
            <div className="space-y-2.5 pt-2 border-t border-border/50">
              <label className="flex items-center justify-between cursor-pointer select-none">
                <div>
                  <p className="text-sm font-medium text-[var(--neo-ink)]">
                    Incluir en práctica diaria (SRS)
                  </p>
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Se aplica a las filas que no definan la columna &ldquo;Estudiar&rdquo;
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={studyEnabled}
                  onChange={(e) => setStudyEnabled(e.target.checked)}
                  className="h-4 w-4 accent-sky-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer select-none">
                <div>
                  <p className="text-sm font-medium text-[var(--neo-ink)]">Omitir duplicados</p>
                  <p className="text-xs text-[var(--neo-ink-muted)]">
                    Evita repetir palabras que ya tengas en tu Bóveda
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="h-4 w-4 accent-sky-500 rounded"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl">
                Cancelar
              </Button>
              <Button type="submit" disabled={!file || importing} className="rounded-xl px-5">
                {importing ? "Importando..." : "Importar al Baúl"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
