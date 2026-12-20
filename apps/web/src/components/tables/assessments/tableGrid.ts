import { cn } from "@/lib/utils";

/** What the student shows, and whether the rows span courses: together they set the columns. */
export interface TableColumns {
  showCourse: boolean;
  showWeight: boolean;
}

/**
 * Single source of truth for the desktop table tracks, so the group headers and rows
 * stay aligned: checkbox · task · (course) · due · (weight) · status · actions.
 * The fixed tracks are sized to their controls (20px checkbox, the date field, the status chip,
 * "Add note" and the 32px row menu in the actions track) and every gap is the same, so no column
 * floats away from the next. RowNote indents the note to the task, so its padding is the first
 * track and its gap.
 *
 * In a narrow list the course has no track of its own: it sits under the task (`taskCellClass`).
 */
export const assessmentGridClass = ({ showCourse, showWeight }: TableColumns) =>
  cn(
    "hidden list-md:grid list-md:items-center list-md:gap-x-4",
    showWeight
      ? "list-md:grid-cols-[1.25rem_minmax(0,1fr)_9rem_3.5rem_9.25rem_7.25rem] list-xl:grid-cols-[1.25rem_minmax(0,2fr)_minmax(9rem,1fr)_minmax(3.5rem,0.6fr)_minmax(9.25rem,1fr)_7.25rem]"
      : "list-md:grid-cols-[1.25rem_minmax(0,1fr)_9rem_9.25rem_7.25rem] list-xl:grid-cols-[1.25rem_minmax(0,2fr)_minmax(9rem,1fr)_minmax(9.25rem,1fr)_7.25rem]",
    showCourse &&
      (showWeight
        ? "list-lg:grid-cols-[1.25rem_minmax(0,1.3fr)_minmax(0,1fr)_9rem_3.5rem_9.25rem_7.25rem] list-xl:grid-cols-[1.25rem_minmax(0,2fr)_minmax(0,1.2fr)_minmax(9rem,1fr)_minmax(3.5rem,0.6fr)_minmax(9.25rem,1fr)_7.25rem]"
        : "list-lg:grid-cols-[1.25rem_minmax(0,1.3fr)_minmax(0,1fr)_9rem_9.25rem_7.25rem] list-xl:grid-cols-[1.25rem_minmax(0,2fr)_minmax(0,1.2fr)_minmax(9rem,1fr)_minmax(9.25rem,1fr)_7.25rem]"),
  );

/** The task with its course under it; in a wide list the two become cells of the row's own grid. */
export const taskCellClass = ({ showCourse }: Pick<TableColumns, "showCourse">) =>
  cn("grid min-w-0 grid-cols-1", showCourse && "list-lg:contents");
