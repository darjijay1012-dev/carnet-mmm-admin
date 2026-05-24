"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface SearchInputProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  width?: string;
}

export function SearchInput({ placeholder = "Search...", value, onChange, className, width }: SearchInputProps) {
  return (
    <div className={cn("relative", width, className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary w-4 h-4 pointer-events-none" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="bg-surface-variant border border-divider rounded-input h-10 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
      />
    </div>
  );
}
