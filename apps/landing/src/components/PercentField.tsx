import { cn } from "@/lib/utils";

interface PercentFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  /** The field's name for a screen reader, when no visible label points at it. */
  label?: string;
  placeholder?: string;
  className?: string;
}

/**
 * A percentage field in the platform's filled style, with "%" after it. It keeps exactly what was
 * typed, so "72." stays put while the caret is after the dot; whoever reads it parses it.
 */
export default function PercentField({
  value,
  onChange,
  id,
  label,
  placeholder,
  className,
}: PercentFieldProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-10 w-18 rounded-control bg-fill px-3 text-ink tabular-nums transition-colors duration-150 placeholder:text-muted focus:bg-page focus:outline-1 focus:outline-ring"
      />
      <span className="text-muted" aria-hidden>
        %
      </span>
    </span>
  );
}
