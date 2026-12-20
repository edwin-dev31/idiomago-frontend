import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import SingleSelector from "@/components/layout/SingleSelector";
import { useLanguages } from "@/lib/hooks/Languages/useLanguages";
import { toast } from "react-hot-toast";
import { SaveSingleWordDTO, Visibility } from "@/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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

  const handleSubmit = () => {
    if (!word.trim()) return toast.error("Word is required");
    if (!language) return toast.error("Language is required");
    if (!category) return toast.error("Category is required");
    if (!description) return toast.error("Description is required");
    if (!example) return toast.error("Example is required");

    const user = Number(localStorage.getItem("userId"));
    if (!user) return toast.error("User not found");

    onSearch({
      user,
      word,
      languageCode: language,
      categoryId: category,
      description,
      example,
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
    <div className="w-full space-y-4">
      <h2 className="text-xl font-bold text-center text-[var(--neo-ink)] tracking-tight mb-2">
        Save personal word
      </h2>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
          Word *
        </label>
        <Input
          maxLength={21}
          placeholder="Enter word"
          value={word}
          onChange={(e) => {
            const val = e.target.value;
            if (val.length > 20) {
              toast.error("Word must be 20 characters or less");
              return;
            }
            setWord(val);
          }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
            Language *
          </label>
          <SingleSelector
            title="Select Language"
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

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
            Category *
          </label>
          <CategorySelectorWithCreate
            selected={category.toString()}
            onSelect={(val) => {
              const numericVal = parseInt(val, 10);
              setCategory(numericVal);
              localStorage.setItem(
                "custom_selectedCategory",
                numericVal.toString()
              );
            }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
          Visibility *
        </label>
        <RadioGroup
          value={visibility}
          onValueChange={(val) => setVisibility(val as Visibility)}
          className="grid grid-cols-2 gap-3"
        >
          {[
            { label: "Private", value: Visibility.PRIVATE },
            { label: "Public", value: Visibility.PUBLIC },
          ].map((option) => {
            const active = visibility === option.value;
            return (
              <label
                key={option.value}
                htmlFor={option.value}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium cursor-pointer transition-all ${
                  active
                    ? "neo-inset-sm text-[var(--neo-accent)] font-semibold"
                    : "neo-btn text-[var(--neo-ink-muted)]"
                }`}
              >
                <RadioGroupItem
                  value={option.value}
                  id={option.value}
                  className="peer hidden"
                />
                <span
                  className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                    active
                      ? "border-[var(--neo-accent)]"
                      : "border-[var(--neo-ink-muted)]"
                  }`}
                >
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--neo-accent)]" />
                  )}
                </span>
                {option.label}
              </label>
            );
          })}
        </RadioGroup>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
          Description *
        </label>
        <Textarea
          rows={2}
          maxLength={101}
          placeholder="Short meaning or explanation"
          value={description}
          onChange={(e) => {
            const val = e.target.value;
            if (val.length > 100) {
              toast.error("Description must be 100 characters or less");
              return;
            }
            setDescription(val);
          }}
          className="resize-none"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider text-[var(--neo-ink-muted)] block">
          Example *
        </label>
        <Textarea
          rows={2}
          maxLength={101}
          placeholder="Example sentence using the word"
          value={example}
          onChange={(e) => {
            const val = e.target.value;
            if (val.length > 100) {
              toast.error("Example must be 100 characters or less");
              return;
            }
            setExample(val);
          }}
          className="resize-none"
        />
      </div>

      <Button onClick={handleSubmit} size="lg" className="w-full rounded-2xl mt-2">
        Save word
      </Button>
    </div>
  );
};

export default SaveCustomWordForm;
