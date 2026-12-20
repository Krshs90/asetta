import {
  ChevronDown,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { AssessmentStatus } from "@/types/assessment";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";

interface StatusSelectProps {
  value: AssessmentStatus | null;
  onChange: (value: AssessmentStatus) => void;
  disabled?: boolean;
  /** `sm` = compact chip for desktop rows; `md` = full-width 44px control for mobile cards. */
  size?: "sm" | "md";
  className?: string;
  placeholder?: string;
}

export const statusIcons: Record<AssessmentStatus, LucideIcon> = {
  "Not started": CircleDashed,
  "In progress": Clock,
  Submitted: CircleCheck,
  Missed: CircleX,
};

const statusOptions = Object.keys(statusIcons) as AssessmentStatus[];

/* Tinted chip per status. The colors are fixed, whatever color the student gave the app;
   the neutral tint uses foreground/5 so it reads on any surface in both themes.
   The static map is shared with read-only status chips (the calendar). */
export const statusTintClasses: Record<AssessmentStatus, string> = {
  "Not started": "bg-foreground/5 text-muted-foreground",
  "In progress": "bg-warning/10 text-warning",
  Submitted: "bg-success/10 text-success",
  Missed: "bg-destructive/10 text-destructive",
};

// An open menu keeps its chip on the hover tint, which says whose menu it is
const chipHoverClasses: Record<AssessmentStatus, string> = {
  "Not started": "hover:bg-foreground/10 data-[state=open]:bg-foreground/10",
  "In progress": "hover:bg-warning/15 data-[state=open]:bg-warning/15",
  Submitted: "hover:bg-success/15 data-[state=open]:bg-success/15",
  Missed: "hover:bg-destructive/15 data-[state=open]:bg-destructive/15",
};

const sizeClasses = {
  sm: "h-9 px-2.5",
  md: "min-h-11 px-3",
};

/** Assessment status control: a tinted chip that opens a menu of the statuses. */
const StatusSelect = ({
  value,
  onChange,
  disabled = false,
  size = "md",
  className,
  placeholder = "Set status",
}: StatusSelectProps) => {
  const SelectedIcon = value && statusIcons[value];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={value ? `Status: ${value}. Change status` : placeholder}
        className={cn(
          "inline-flex items-center justify-between gap-1.5 rounded-control text-body font-medium transition-colors outline-hidden",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-50",
          sizeClasses[size],
          value ? statusTintClasses[value] : statusTintClasses["Not started"],
          value ? chipHoverClasses[value] : chipHoverClasses["Not started"],
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {SelectedIcon && <SelectedIcon className="size-4 shrink-0" aria-hidden />}
          <span className="truncate">{value ?? placeholder}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {statusOptions.map((option) => {
          const OptionIcon = statusIcons[option];
          return (
            <DropdownMenuItem
              key={option}
              data-selected={value === option}
              onSelect={() => onChange(option)}
            >
              <OptionIcon aria-hidden />
              {option}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default StatusSelect;
