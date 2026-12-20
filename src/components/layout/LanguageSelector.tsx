import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronsUpDown, Check } from "lucide-react";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { useLanguages } from "@/lib/hooks/Languages/useLanguages";
import { toast } from "react-hot-toast";

interface Props {
  onLanguageChange: (codes: string[]) => void;
  className?: string;
}

export const LanguageSelector: React.FC<Props> = ({
  onLanguageChange,
  className = "",
}) => {
  const [open, setOpen] = useState(false);
  const { languages } = useLanguages();

  const [selectedCodes, setSelectedCodes] = useState<string[]>(() => {
    const saved = localStorage.getItem("selectedLanguageCodes");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("selectedLanguageCodes", JSON.stringify(selectedCodes));
    onLanguageChange(selectedCodes);
  }, [selectedCodes]);

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code);
      } else {
        if (prev.length >= 4) {
          toast.error("Only 4 languages max");
          return prev;
        }
        return [...prev, code];
      }
    });
  };

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full h-11 rounded-2xl px-4 justify-between text-sm font-medium text-[var(--neo-ink)]"
          >
            <span>
              {selectedCodes.length > 0
                ? `${selectedCodes.length} language${selectedCodes.length > 1 ? "s" : ""} selected`
                : "Select languages"}
            </span>
            <ChevronsUpDown className="h-4 w-4 text-[var(--neo-ink-muted)] shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[260px] p-0 max-h-60 overflow-y-auto scrollbar-hide rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl"
          align="end"
        >
          <Command className="bg-transparent">
            <CommandInput placeholder="Search languages..." className="h-9" />
            <CommandEmpty>No language found.</CommandEmpty>
            <CommandGroup>
              {languages.map((lang) => (
                <CommandItem
                  key={lang.code}
                  value={lang.code}
                  onSelect={() => toggleCode(lang.code)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: lang.color }}
                  />
                  <span>{lang.label}</span>
                  <Check
                    className={`ml-auto h-4 w-4 text-[var(--neo-accent)] ${
                      selectedCodes.includes(lang.code)
                        ? "opacity-100"
                        : "opacity-0"
                    }`}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedCodes.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2.5">
          {selectedCodes.map((code) => {
            const lang = languages.find((l) => l.code === code);
            if (!lang) return null;
            return (
              <span
                key={code}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white shadow-sm"
                style={{ backgroundColor: lang.color }}
              >
                {lang.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};
