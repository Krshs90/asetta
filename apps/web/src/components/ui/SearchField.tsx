import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "./input";

interface SearchFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  /** What it searches, as the placeholder and the accessible name: "Search assessments". */
  label: string;
  className?: string;
}

/** A toolbar's search: filters as the student types, and Escape or the X clears it. */
const SearchField = ({ value, onValueChange, label, className }: SearchFieldProps) => (
  <div className={cn("relative", className)}>
    <Search
      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden
    />
    <Input
      type="text"
      role="searchbox"
      enterKeyHint="search"
      autoComplete="off"
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") onValueChange("");
      }}
      placeholder={label}
      aria-label={label}
      className="h-10 px-9"
    />
    {value && (
      <button
        type="button"
        onClick={() => onValueChange("")}
        aria-label="Clear search"
        className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-mark text-muted-foreground outline-hidden transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-4" aria-hidden />
      </button>
    )}
  </div>
);

export default SearchField;
