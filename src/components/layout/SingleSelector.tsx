import React, { useState } from "react";
import { ChevronsUpDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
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

interface Option {
  label: string;
  value: string;
  color?: string;
}

interface Props {
  title: string;
  options: Option[];
  selected: string;
  onSelect: (value: string) => void;
  className?: string;
}

const SingleSelector: React.FC<Props> = ({
  title,
  options,
  selected,
  onSelect,
  className = "",
}) => {
  const [open, setOpen] = useState(false);

  const handleSelect = (value: string) => {
    onSelect(value);
    setOpen(false);
  };

  const selectedOption = options.find((opt) => opt.value === selected);

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full h-11 rounded-2xl px-4 justify-between text-sm font-medium text-[var(--neo-ink)]"
          >
            <span className="truncate">
              {selectedOption ? selectedOption.label : title}
            </span>
            <ChevronsUpDown className="h-4 w-4 text-[var(--neo-ink-muted)] shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[300px] p-0 max-h-60 overflow-y-auto scrollbar-hide rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl"
          align="end"
        >
          <Command className="bg-transparent">
            <CommandInput placeholder={`Search ${title.toLowerCase()}...`} />
            <CommandEmpty>No option found.</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.label}
                  value={opt.label}
                  onSelect={() => handleSelect(opt.value)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  {opt.color && (
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                  )}
                  <span>{opt.label}</span>
                  <Check
                    className={`ml-auto h-4 w-4 text-[var(--neo-accent)] ${
                      selected === opt.value ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default SingleSelector;
