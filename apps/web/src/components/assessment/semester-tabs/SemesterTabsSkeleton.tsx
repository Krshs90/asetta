import type { SemesterTabsProps } from "@/types/course";
import { cn } from "@/lib/utils";

/** Holds the semester switcher's place while the semesters load. */
const SemesterTabsSkeleton = ({ placement }: Required<Pick<SemesterTabsProps, "placement">>) => (
  <div
    className={cn(
      "h-10 animate-pulse rounded-control bg-secondary",
      { bar: "w-32", sidebar: "w-full", rail: "w-10" }[placement],
    )}
    aria-hidden
  />
);

export default SemesterTabsSkeleton;
