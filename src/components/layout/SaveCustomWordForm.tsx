import React, { useState } from "react";
import { Globe, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import SingleSelector from "@/components/layout/SingleSelector";
import { useLanguages } from "@/lib/hooks/Languages/useLanguages";
import { toast } from "react-hot-toast";
import { SaveSingleWordDTO, Visibility } from "@/types";
import CategorySelectorWithCreate from "./CategorySelectorWithCreate";

interface Props {
  onSearch: (data: SaveSingleWordDTO) => void;
}

const SaveCustomWordForm: React.FC<Props> = ({ onSearch }) => {
  const [word, setWord] = useState("");
  const [language, setLanguage] = useState(
    () => localStorage.getItem("custom_selectedLanguage") ?? ""
  );
  const [category, setCategory] = useState<number>(() => {
    const stored = localStorage.getItem("custom_selectedCategory");
    return stored ? parseInt(stored, 10) : 0;
  });
  const [description, setDescription] = useState("");
  const [example, setExample] = useState("");
  const [visibility, setVisibility] = useState<Visibility>(Visibility.PRIVATE);

  const { languages } = useLanguages();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return toast.error("Word is required");
    if (!language) return toast.error("Language is required");
    if (!category) return toast.error("Category is required");
    if (!description.trim()) return toast.error("Description is required");
    if (!example.trim()) return toast.error("Example is required");

    const user = Number(localStorage.getItem("userId"));
    if (!user) return toast.error("User not found");

    onSearch({
      user,
      word: word.trim(),
      languageCode: language,
      categoryId: category,
      description: description.trim(),
      example: example.trim(),
      visibility,
    });

    setWord("");
    setLanguage("");
    setCategory(0);
    setDescription("");
    setExample("");
    setVisibility(Visibility.PRIVATE);
    localStorage.removeItem("custom_selectedLanguage");
    localStorage.removeItem("custom_selectedCategory");
  };

  return (
    <form onSubmit={handleSubmit} className="w-full flex-1 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Row 1: Word + Compact Visibility segmented control */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-7 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Word *
            </label>
            <Input
              maxLength={20}
              placeholder="e.g. resilient"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              className="h-10"
            />
          </div>

          <div className="sm:col-span-5 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Visibility
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 h-10 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-border/50">
              {[
                { label: "Private", value: Visibility.PRIVATE, icon: Lock },
                { label: "Public", value: Visibility.PUBLIC, icon: Globe },
              ].map(({ label, value, icon: Icon }) => {
                const active = visibility === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setVisibility(value)}
                    className={`rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-all ${
                      active
                        ? "bg-white dark:bg-zinc-800 text-[var(--neo-accent)] shadow-sm"
                        : "text-[var(--neo-ink-muted)] hover:text-[var(--neo-ink)]"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Row 2: Language + Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Language *
            </label>
            <SingleSelector
              title="Select language"
              options={languages.map((lang) => ({
                label: lang.label,
                value: lang.code,
                color: lang.color,
              }))}
              selected={language}
              onSelect={(val) => {
                setLanguage(val);
                localStorage.setItem("custom_selectedLanguage", val);
              }}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
              Category *
            </label>
            <CategorySelectorWithCreate
              selected={category.toString()}
              onSelect={(val) => {
                const numericVal = parseInt(val, 10);
                setCategory(numericVal);
                localStorage.setItem("custom_selectedCategory", numericVal.toString());
              }}
            />
          </div>
        </div>

        {/* Row 3: Description + Example side-by-side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Description *
              </label>
              <span className="text-[10px] text-[var(--neo-ink-muted)]/70 tabular-nums">
                {description.length}/100
              </span>
            </div>
            <Textarea
              rows={3}
              maxLength={100}
              placeholder="Short meaning or explanation"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none text-sm min-h-[96px]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)]">
                Example *
              </label>
              <span className="text-[10px] text-[var(--neo-ink-muted)]/70 tabular-nums">
                {example.length}/100
              </span>
            </div>
            <Textarea
              rows={3}
              maxLength={100}
              placeholder="Example sentence in context"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              className="resize-none text-sm min-h-[96px]"
            />
          </div>
        </div>
      </div>

      <Button type="submit" className="w-full h-10 rounded-xl font-semibold">
        Save card
      </Button>
    </form>
  );
};

export default SaveCustomWordForm;
