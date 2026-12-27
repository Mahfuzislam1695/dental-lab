"use client";

import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

interface SearchInputProps {
  /** Placeholder and accessible name. */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

/** The search box above a list: a magnifier, the text, and a button that clears it. */
export function SearchInput({ label, value, onValueChange, className }: SearchInputProps) {
  return (
    <div className={cn("relative w-72 max-w-full", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-hint"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="h-9.5 w-full rounded-lg border border-input bg-surface pr-9 pl-9 text-sm text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground hover:border-strong/45 focus:border-primary focus:ring-3 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
      />
      {value !== "" && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onValueChange("")}
          className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-label transition-colors hover:bg-tile hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}
