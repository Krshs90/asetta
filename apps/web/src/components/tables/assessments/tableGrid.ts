import { cn } from "@/lib/utils";

/**
 * Single source of truth for the desktop table tracks, so the group headers, read rows
 * and edit rows stay aligned: checkbox · task · due · (weight) · status · actions.
 * The fixed tracks are sized to their controls (20px checkbox, date and time edit
 * inputs in the due track, the status chip, "Add note" and the 32px row menu in the
 * actions track). RowNote indents the note to the task, so its padding is the first
 * track and its gap.
 */
export const assessmentGridClass = (showWeight: boolean) =>
  cn(
    "hidden lg:grid lg:items-center lg:gap-x-4",
    showWeight
      ? "lg:grid-cols-[1.25rem_minmax(0,1fr)_16rem_4rem_9rem_7.5rem]"
      : "lg:grid-cols-[1.25rem_minmax(0,1fr)_16rem_9rem_7.5rem]",
  );
