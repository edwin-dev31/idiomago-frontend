import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ChevronRight,
  Dumbbell,
  FolderPlus,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CollectionDTO, LearningItem, LearningItemType, MasteryStatus } from "@/types";
import {
  createCollection,
  deleteCollection,
  deleteVaultItem,
  fetchCollections,
  fetchVaultItems,
  toggleVaultItemStudy,
} from "@/lib/api/learningApi";
import { speakText } from "@/lib/audio/speech";
import { SaveToVaultModal } from "@/components/vault/SaveToVaultModal";
import { ImportVaultModal } from "@/components/vault/ImportVaultModal";
import { VaultItemDetailModal } from "@/components/vault/VaultItemDetailModal";
import { ViewModeToggle, useViewMode } from "@/components/ui/ViewModeToggle";
import { GROUP_COLORS, MASTERY_BADGES, STORAGE_KEYS } from "@/lib/constants/vault";

const VALID_STATUSES: MasteryStatus[] = ["NEW", "LEARNING", "REVIEWING", "MASTERED"];

const VaultPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialStatusParam = searchParams.get("status") as MasteryStatus | null;
  const initialStatus =
    initialStatusParam && VALID_STATUSES.includes(initialStatusParam)
      ? initialStatusParam
      : undefined;

  const [items, setItems] = useState<LearningItem[]>([]);
  const [collections, setCollections] = useState<CollectionDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<MasteryStatus | undefined>(initialStatus);
  const [selectedType, setSelectedType] = useState<LearningItemType | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LearningItem | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [detailItemId, setDetailItemId] = useState<number | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<"details" | "exercise">("details");
  const [viewMode, setViewMode] = useViewMode(STORAGE_KEYS.VAULT_VIEW_MODE, "list");

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [newGroupColor, setNewGroupColor] = useState(GROUP_COLORS[0]);

  const loadCollections = useCallback(async () => {
    try {
      const data = await fetchCollections();
      setCollections(data);
    } catch {
      // handled silently
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchVaultItems({
        q: query.trim() || undefined,
        collectionId: selectedCollectionId,
        masteryStatus: selectedStatus,
        itemType: selectedType,
        page,
        size: viewMode === "list" ? 20 : 12,
      });
      setItems(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch {
      toast.error("Failed to load your vault");
    } finally {
      setLoading(false);
    }
  }, [query, selectedCollectionId, selectedStatus, selectedType, page, viewMode]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadItems]);

  const handleToggleStudy = async (item: LearningItem) => {
    try {
      const updated = await toggleVaultItemStudy(item.id, !item.studyEnabled);
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
      toast.success(
        updated.studyEnabled ? "Added back to daily practice" : "Paused from daily practice"
      );
      loadCollections();
    } catch {
      toast.error("Could not update study status");
    }
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await deleteVaultItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotalElements((n) => Math.max(0, n - 1));
      toast.success("Item deleted");
      loadCollections();
    } catch {
      toast.error("Failed to delete item");
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    try {
      await createCollection({
        name: newGroupName.trim(),
        description: newGroupDescription.trim() || undefined,
        color: newGroupColor,
      });
      toast.success("Group created");
      setNewGroupName("");
      setNewGroupDescription("");
      setGroupModalOpen(false);
      loadCollections();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not create group";
      toast.error(msg);
    }
  };

  const handleDeleteGroup = async (col: CollectionDTO) => {
    try {
      await deleteCollection(col.id);
      if (selectedCollectionId === col.id) {
        setSelectedCollectionId(undefined);
      }
      toast.success(`Group "${col.name}" removed (items kept)`);
      loadCollections();
      loadItems();
    } catch {
      toast.error("Could not delete group");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-8">
      {/* Clear section identity */}
      <div className="space-y-0.5">
        <h2 className="text-xl font-extrabold text-[var(--neo-ink)] tracking-tight">My Vault</h2>
        <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)]">
          Your personal vocabulary for daily spaced repetition (SRS), organized by groups.
        </p>
      </div>

      {/* Search + Primary actions */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[var(--neo-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (next.trim() && selectedType !== undefined) {
                setSelectedType(undefined);
              }
              setPage(0);
            }}
            placeholder="Search across all words, expressions, and phrases..."
            className="pl-10 pr-9 h-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(0);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => setImportModalOpen(true)}
            className="rounded-xl h-10 gap-1.5"
          >
            <Upload className="h-4 w-4" />
            Import
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setGroupModalOpen(true)}
            className="rounded-xl h-10 gap-1.5"
          >
            <FolderPlus className="h-4 w-4" />
            New Group
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
            className="rounded-xl h-10 gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </div>
      </div>

      {/* Personal Groups / Collections strip */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCollectionId(undefined);
            setPage(0);
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
            selectedCollectionId === undefined
              ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
              : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
        >
          All ({totalElements})
        </button>

        {collections.map((col) => {
          const active = selectedCollectionId === col.id;
          return (
            <div
              key={col.id}
              className={`group inline-flex items-center rounded-xl transition-all ${
                active
                  ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                  : "border border-border/60 text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCollectionId(col.id);
                  setPage(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: col.color || "#0ea5e9" }}
                />
                <span>{col.name}</span>
                <span className="opacity-65">({col.itemCount})</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteGroup(col)}
                title={`Delete group "${col.name}"`}
                className="pr-2 pl-0.5 text-[var(--neo-ink-muted)] hover:text-rose-500 opacity-60 group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Status & Type filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["NEW", "LEARNING", "REVIEWING", "MASTERED"] as MasteryStatus[]).map((st) => {
            const active = selectedStatus === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setSelectedStatus(active ? undefined : st);
                  setPage(0);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--neo-accent)] text-white"
                    : "text-[var(--neo-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                {MASTERY_BADGES[st].label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setSelectedType(undefined);
                setPage(0);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                selectedType === undefined
                  ? "bg-[var(--neo-accent)]/15 text-[var(--neo-accent)]"
                  : "text-[var(--neo-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              All
            </button>
            {(["WORD", "EXPRESSION", "PHRASE"] as LearningItemType[]).map((tp) => {
              const active = selectedType === tp;
              return (
                <button
                  key={tp}
                  type="button"
                  onClick={() => {
                    setSelectedType(active ? undefined : tp);
                    setPage(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                    active
                      ? "bg-[var(--neo-accent)]/15 text-[var(--neo-accent)]"
                      : "text-[var(--neo-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5"
                  }`}
                >
                  {tp}
                </button>
              );
            })}
          </div>
          <ViewModeToggle
            value={viewMode}
            onChange={(mode) => {
              setViewMode(mode);
              setPage(0);
            }}
          />
        </div>
      </div>

      {/* Items grid (clean, image-free, single-level neo-raised) */}
      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--neo-ink-muted)] animate-pulse">
          Loading your vault...
        </div>
      ) : items.length === 0 ? (
        (() => {
          const hasActiveFilters =
            Boolean(query.trim()) ||
            selectedCollectionId !== undefined ||
            selectedStatus !== undefined ||
            selectedType !== undefined;
          return (
            <div className="neo-raised rounded-3xl p-10 text-center space-y-3 max-w-md mx-auto my-8">
              <p className="text-base font-semibold text-[var(--neo-ink)]">
                {hasActiveFilters ? "No matching items" : "Your Vault is empty"}
              </p>
              <p className="text-sm text-[var(--neo-ink-muted)]">
                {hasActiveFilters
                  ? "Try clearing your filters or searching with another term."
                  : "Save words or phrases from the Translator, import from Excel, or add one manually."}
              </p>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setSelectedCollectionId(undefined);
                    setSelectedStatus(undefined);
                    setSelectedType(undefined);
                    setPage(0);
                  }}
                  className="rounded-xl mt-2"
                >
                  Clear filters
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setItemModalOpen(true);
                  }}
                  className="rounded-xl mt-2"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add first item
                </Button>
              )}
            </div>
          );
        })()
      ) : viewMode === "list" ? (
        <div className="neo-raised rounded-2xl divide-y divide-border/50 overflow-hidden">
          {items.map((item) => {
            const badge = MASTERY_BADGES[item.masteryStatus];
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setDetailInitialTab("details");
                  setDetailItemId(item.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setDetailInitialTab("details");
                    setDetailItemId(item.id);
                  }
                }}
                className="group px-4 py-3 flex items-center gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                {/* Audio */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakText(item.sourceText, item.sourceLanguageCode);
                  }}
                  title="Escuchar"
                  className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 hover:bg-[var(--neo-accent)]/20 shrink-0"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>

                {/* Main text + translation */}
                <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-center">
                  <div className="sm:col-span-5 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-sm text-[var(--neo-ink)] truncate">
                        {item.sourceText}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {!item.studyEnabled && (
                        <span className="text-[10px] text-[var(--neo-ink-muted)] shrink-0">
                          · Pausada
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-4 min-w-0">
                    <p className="text-xs sm:text-sm text-[var(--neo-ink-muted)] truncate">
                      {item.translatedText}
                    </p>
                  </div>

                  <div className="hidden sm:flex sm:col-span-3 items-center gap-1.5 min-w-0 overflow-hidden">
                    {item.collections.slice(0, 2).map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-black/5 dark:bg-white/5 text-[var(--neo-ink-muted)] truncate max-w-[110px]"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.color || "#0ea5e9" }}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                    ))}
                    {item.collections.length > 2 && (
                      <span className="text-[10px] text-[var(--neo-ink-muted)]">
                        +{item.collections.length - 2}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick actions */}
                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDetailInitialTab("exercise");
                      setDetailItemId(item.id);
                    }}
                    title="Ejercicio rápido"
                    className="h-7 px-2 rounded-lg inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--neo-accent)] bg-[var(--neo-accent)]/10 hover:bg-[var(--neo-accent)]/20 transition-colors"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Practice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStudy(item)}
                    title={item.studyEnabled ? "Pausar SRS" : "Reanudar SRS"}
                    className="hidden sm:flex h-7 w-7 rounded-lg items-center justify-center text-[var(--neo-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    {item.studyEnabled ? (
                      <PauseCircle className="h-3.5 w-3.5" />
                    ) : (
                      <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(item);
                      setItemModalOpen(true);
                    }}
                    title="Editar"
                    className="hidden sm:flex h-7 w-7 rounded-lg items-center justify-center text-[var(--neo-ink-muted)] hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    title="Eliminar"
                    className="hidden sm:flex h-7 w-7 rounded-lg items-center justify-center text-[var(--neo-ink-muted)] hover:text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <ChevronRight className="h-4 w-4 text-[var(--neo-ink-muted)]/60 group-hover:text-[var(--neo-accent)] group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const badge = MASTERY_BADGES[item.masteryStatus];
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setDetailInitialTab("details");
                  setDetailItemId(item.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setDetailInitialTab("details");
                    setDetailItemId(item.id);
                  }
                }}
                className="neo-raised rounded-2xl p-5 flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform cursor-pointer border border-transparent hover:border-[var(--neo-accent)]/25"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--neo-ink-muted)]">
                          {item.sourceLanguageCode} → {item.targetLanguageCode}
                        </span>
                        {!item.studyEnabled && (
                          <span className="text-[10px] font-medium text-[var(--neo-ink-muted)]">
                            · Paused
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-bold text-[var(--neo-ink)] leading-snug break-words">
                        {item.sourceText}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.sourceText, item.sourceLanguageCode);
                      }}
                      title="Listen"
                      className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--neo-accent)] hover:bg-[var(--neo-accent)]/10 shrink-0"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-sm font-medium text-[var(--neo-ink)]/90">
                    {item.translatedText}
                  </p>

                  {item.contextSentence && (
                    <p className="text-xs italic text-[var(--neo-ink-muted)] border-l-2 border-[var(--neo-accent)]/40 pl-2.5 leading-relaxed line-clamp-2">
                      &ldquo;{item.contextSentence}&rdquo;
                    </p>
                  )}

                  {item.personalNote && (
                    <p className="text-xs text-[var(--neo-ink-muted)] line-clamp-1">
                      Note: {item.personalNote}
                    </p>
                  )}

                  {item.collections.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.collections.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-black/5 dark:bg-white/5 text-[var(--neo-ink-muted)]"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: c.color || "#0ea5e9" }}
                          />
                          {c.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className="flex items-center justify-between pt-2 border-t border-border/40 text-xs text-[var(--neo-ink-muted)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDetailInitialTab("exercise");
                      setDetailItemId(item.id);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--neo-accent)] hover:underline"
                  >
                    <Dumbbell className="h-3.5 w-3.5" />
                    Practice
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleStudy(item)}
                      title={item.studyEnabled ? "Pause SRS" : "Resume SRS"}
                      className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      {item.studyEnabled ? (
                        <PauseCircle className="h-4 w-4" />
                      ) : (
                        <PlayCircle className="h-4 w-4 text-emerald-500" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(item);
                        setItemModalOpen(true);
                      }}
                      title="Edit"
                      className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      title="Delete"
                      className="h-7 w-7 rounded-lg flex items-center justify-center hover:text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs text-[var(--neo-ink-muted)] px-2">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* Save/Edit Item Modal */}
      <SaveToVaultModal
        open={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        editingItem={editingItem}
        onSaved={() => {
          loadItems();
          loadCollections();
        }}
      />

      {/* Item Detail & Quick Exercise Modal */}
      {(() => {
        const currentIndex = items.findIndex((i) => i.id === detailItemId);
        const activeItem = currentIndex >= 0 ? items[currentIndex] : null;
        return (
          <VaultItemDetailModal
            item={activeItem}
            open={activeItem !== null}
            onClose={() => setDetailItemId(null)}
            initialTab={detailInitialTab}
            hasPrev={currentIndex > 0}
            hasNext={currentIndex >= 0 && currentIndex < items.length - 1}
            onPrev={() => {
              if (currentIndex > 0) setDetailItemId(items[currentIndex - 1].id);
            }}
            onNext={() => {
              if (currentIndex >= 0 && currentIndex < items.length - 1) {
                setDetailItemId(items[currentIndex + 1].id);
              }
            }}
            onEdit={(it) => {
              setEditingItem(it);
              setItemModalOpen(true);
            }}
            onDelete={handleDeleteItem}
            onToggleStudy={handleToggleStudy}
            onReviewed={(updated) => {
              setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
              loadCollections();
            }}
          />
        );
      })()}

      {/* Batch Import Modal */}
      <ImportVaultModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        collections={collections}
        onImported={() => {
          setPage(0);
          loadItems();
          loadCollections();
        }}
      />

      {/* New Group Modal */}
      <Dialog open={groupModalOpen} onOpenChange={setGroupModalOpen}>
        <DialogContent className="neo-raised border border-border rounded-3xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[var(--neo-ink)]">
              Create group
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateGroup} className="space-y-4 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Name *
              </label>
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Travel, Work, Series..."
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Description (optional)
              </label>
              <Input
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="Short description"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Color
              </label>
              <div className="flex items-center gap-2.5">
                {GROUP_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewGroupColor(c)}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      newGroupColor === c
                        ? "scale-110 ring-2 ring-offset-2 ring-[var(--neo-accent)]"
                        : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setGroupModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-xl">
                Create
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VaultPage;
