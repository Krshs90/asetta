import { Assessment, AssessmentStatus } from "@/types/assessment";
import { cn } from "@/lib/utils";
import { formatLocalDateTime } from "../../../utils/dateUtils";
import { notesText } from "../../../utils/notes";
import {
  NEEDS_REVIEW_LABEL,
  daysUntilLabel,
  urgencyChipClass,
  urgencyTextClass,
} from "../../../utils/urgency";
import { Checkbox } from "../../ui/checkbox";
import CourseColorDot from "../../ui/CourseColorDot";
import RowMenu from "./RowMenu";
import RowNote, { AddNoteButton } from "./RowNote";
import StatusSelect from "./StatusSelect";
import { assessmentGridClass } from "./tableGrid";

interface AssessmentRowProps {
  assessment: Assessment;
  semesterId: string;
  /** Resolved "#RRGGBB" for the row's course. */
  courseColor: string;
  daysTillDue: number | null;
  isSelected: boolean;
  onToggleSelect: () => void;
  showWeight: boolean;
  showDaysTillDue: boolean;
  showNotes: boolean;
  onStatusChange: (value: AssessmentStatus) => void;
  isNoteOpen: boolean;
  onNoteOpen: () => void;
  /** Called with the note as it was last typed, "" when it was emptied. */
  onNoteClose: (notes: string) => void;
  onEditClick: () => void;
  onDeleteClick: () => void;
}

/** Read-only assessment row (mobile card + desktop grid variants). */
const AssessmentRow = ({
  assessment,
  semesterId,
  courseColor,
  daysTillDue,
  isSelected,
  onToggleSelect,
  showWeight,
  showDaysTillDue,
  showNotes,
  onStatusChange,
  isNoteOpen,
  onNoteOpen,
  onNoteClose,
  onEditClick,
  onDeleteClick,
}: AssessmentRowProps) => {
  const noteText = showNotes ? notesText(assessment.notes ?? "") : "";

  return (
    <div className="rounded-xl bg-secondary/50 p-4 transition-colors hover:bg-accent/50 lg:py-3">
      <div className="lg:hidden space-y-4">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggleSelect}
            aria-label={`Select ${assessment.assignmentName}`}
          />
          <div className="flex-1">
            <StatusSelect value={assessment.status} onChange={onStatusChange} size="md" />
          </div>
          <RowMenu
            assessment={assessment}
            size="icon-lg"
            onEdit={onEditClick}
            onDelete={onDeleteClick}
          />
        </div>

        {/* Course and assignment info: the assignment is the card title, the course its label */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5">
              <CourseColorDot color={courseColor} />
              <p className="truncate text-sm font-medium text-muted-foreground">
                {assessment.courseName}
              </p>
            </div>
            {showWeight && assessment.weight > 0 && (
              <span className="text-sm font-medium text-muted-foreground">
                {assessment.weight}%
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold text-foreground">{assessment.assignmentName}</h3>
        </div>

        <div className="space-y-1.5">
          <p className="text-sm text-muted-foreground">
            Due {formatLocalDateTime(assessment.dueDate, assessment.dueTime)}
          </p>
          {assessment.needsReview ? (
            <span className="inline-block rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
              {NEEDS_REVIEW_LABEL}
            </span>
          ) : (
            showDaysTillDue &&
            daysTillDue !== null && (
              <span
                className={cn(
                  "inline-block rounded-full px-2 py-1 text-xs font-medium",
                  urgencyChipClass(daysTillDue),
                )}
              >
                {daysUntilLabel(daysTillDue)}
              </span>
            )
          )}
        </div>
      </div>

      {/* Desktop table layout: same grid template as the header, one cell per column */}
      <div className={assessmentGridClass(showWeight)}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Select ${assessment.assignmentName}`}
        />
        <StatusSelect
          value={assessment.status}
          onChange={onStatusChange}
          size="sm"
          className="w-full min-w-0"
        />
        <div className="flex min-w-0 items-center gap-1.5">
          <CourseColorDot color={courseColor} />
          <p className="truncate text-sm text-muted-foreground">{assessment.courseName}</p>
        </div>
        <p className="truncate text-sm font-medium text-foreground">{assessment.assignmentName}</p>
        <div className="flex flex-col gap-0.5">
          <span className="whitespace-nowrap text-sm text-foreground">
            {formatLocalDateTime(assessment.dueDate, assessment.dueTime)}
          </span>
          {assessment.needsReview ? (
            <span className="text-xs font-medium text-primary">{NEEDS_REVIEW_LABEL}</span>
          ) : (
            showDaysTillDue &&
            daysTillDue !== null && (
              <span className={cn("text-xs font-medium", urgencyTextClass(daysTillDue))}>
                {daysUntilLabel(daysTillDue)}
              </span>
            )
          )}
        </div>
        {showWeight && (
          <p className="text-right text-sm tabular-nums text-muted-foreground">
            {assessment.weight > 0 && `${assessment.weight}%`}
          </p>
        )}
        <div className="flex items-center justify-end gap-0.5">
          {showNotes && !noteText && !isNoteOpen && (
            <AddNoteButton
              assessment={assessment}
              onClick={onNoteOpen}
              className="h-8 px-2 text-muted-foreground"
            />
          )}
          <RowMenu
            assessment={assessment}
            size="icon-sm"
            onEdit={onEditClick}
            onDelete={onDeleteClick}
          />
        </div>
      </div>

      {showNotes && (
        <RowNote
          assessment={assessment}
          semesterId={semesterId}
          text={noteText}
          isOpen={isNoteOpen}
          onOpen={onNoteOpen}
          onClose={onNoteClose}
        />
      )}
    </div>
  );
};

export default AssessmentRow;
