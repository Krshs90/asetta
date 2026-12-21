import type { ReactNode } from "react";
import { resolveCourseColor } from "../../constants/courseColors";
import type { Assessment } from "../../types/assessment";
import { END_OF_DAY, parseLocalDateTime } from "../../utils/dateUtils";
import { formatPercent } from "../../utils/gradeCalculations";
import { NEEDS_REVIEW_LABEL } from "../../utils/urgency";
import CourseColorDot from "../ui/CourseColorDot";

interface DueItemProps {
  assessment: Assessment;
  courseColors: Record<string, string>;
  /** Its status, to read or to change. */
  status: ReactNode;
  /** Name the day too, for a list that isn't one day's (the Overview's overdue work). */
  showDate?: boolean;
}

/**
 * One assessment where its day is already known (or named with `showDate`): its name, then its
 * course, time and weight, as a row of the assessments list reads.
 */
const DueItem = ({ assessment, courseColors, status, showDate = false }: DueItemProps) => {
  const { assignmentName, courseName, dueDate, dueTime, weight, needsReview } = assessment;
  // Nearly every assessment is due at the end of its day, so only another time is news
  const details = [
    showDate &&
      parseLocalDateTime(dueDate, dueTime).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
    dueTime !== END_OF_DAY &&
      parseLocalDateTime(dueDate, dueTime).toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
      }),
    weight > 0 && formatPercent(weight),
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-item break-words text-foreground">{assignmentName}</p>
        <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
          <CourseColorDot color={resolveCourseColor(courseColors[courseName], courseName)} />
          <span className="truncate">{courseName}</span>
          {details.length > 0 && <span className="shrink-0">· {details.join(" · ")}</span>}
        </p>
        {needsReview && <p className="text-meta font-medium text-warning">{NEEDS_REVIEW_LABEL}</p>}
      </div>
      {status}
    </div>
  );
};

export default DueItem;
