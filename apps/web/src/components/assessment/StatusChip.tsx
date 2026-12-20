import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusChipProps {
  icon: LucideIcon;
  label: string;
  /** Tint classes: `statusTintClasses` in StatusSelect. */
  tintClass: string;
  className?: string;
}

/** A status that is only read. It looks like the list's status menu without its chevron. */
const StatusChip = ({ icon: Icon, label, tintClass, className }: StatusChipProps) => (
  <span
    className={cn(
      "inline-flex h-9 max-w-full items-center gap-1.5 rounded-control px-2.5 text-body font-medium",
      tintClass,
      className,
    )}
  >
    <Icon className="size-4 shrink-0" aria-hidden />
    <span className="truncate">{label}</span>
  </span>
);

export default StatusChip;
