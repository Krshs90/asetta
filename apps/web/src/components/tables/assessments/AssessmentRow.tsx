import { Assessment, AssessmentStatus } from "@/types/assessment";
import { cn } from "@/lib/utils";
import { isCompletedStatus } from "../../../constants/assessment";
import { formatDue } from "../../../utils/dateUtils";
import { formatPercent } from "../../../utils/gradeCalculations";
import { notesText } from "../../../utils/notes";
import { NEEDS_REVIEW_LABEL, daysUntilLabel, urgencyTextClass } from "../../../utils/urgency";
import { Checkbox } from "../../ui/checkbox";
import CourseColorDot from "../../ui/CourseColorDot";
import RowMenu from "./RowMenu";
import RowNote, { AddNoteButton } from "./RowNote";
import StatusSelect from "./StatusSelect";
import { assessmentGridClass, taskCellClass, type TableColumns } from "./tableGrid";

interface AssessmentRowProps {
  assessment: Assessment;
  semesterId: string;
  /** Resolved "#RRGGBB" for the row's course, or null where every row is in one course. */
  courseColor: string | null;
  now: Date;
  daysTillDue: number | null;
  isSelected: boolean;
  onToggleSelect: () => void;
  /** Phones: the card's checkbox, shown once the student asks to select. */
  showPhoneCheckbox: boolean;
  columns: TableColumns;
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

/**
 * Read-only assessment row (mobile card + desktop grid variants). It reads in the order a student
 * asks: what it is and for which course, when it is due, then its weight and status.
 */
const AssessmentRow = ({
  assessment,
  semesterId,
  courseColor,
  now,
  daysTillDue,
  isSelected,
  onToggleSelect,
  showPhoneCheckbox,
  columns,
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
  const isDone = isCompletedStatus(assessment.status);
  const weight =
    columns.showWeight && assessment.weight > 0 ? formatPercent(assessment.weight) : null;
  const date = formatDue(assessment.dueDate, assessment.dueTime, now);

  // What the date means comes first; the date itself supports it
  const urgency = assessment.needsReview
    ? { label: NEEDS_REVIEW_LABEL, className: "text-warning" }
    : showDaysTillDue && daysTillDue !== null
      ? { label: daysUntilLabel(daysTillDue), className: urgencyTextClass(daysTillDue) }
      : null;

  const name = (
    <h4 className={cn("text-item", isDone ? "text-muted-foreground" : "text-foreground")}>
      {assessment.assignmentName}
    </h4>
  );
  const due = urgency ? (
    <div>
      <p className={cn("font-medium", urgency.className)}>{urgency.label}</p>
      <p className="text-meta text-muted-foreground">{date}</p>
    </div>
  ) : (
    <p className={isDone ? "text-muted-foreground" : "text-foreground"}>{date}</p>
  );

  return (
    <div className="rounded-card card-p-4 bg-secondary/50 transition-colors hover:bg-accent/50 list-md:py-3">
      <div className="list-md:hidden">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {name}
            {(courseColor || weight) && (
              <p className="mt-0.5 flex items-center gap-1.5 text-meta text-muted-foreground">
                {courseColor && (
                  <>
                    <CourseColorDot color={courseColor} />
                    <span className="truncate">{assessment.courseName}</span>
                  </>
                )}
                {weight && (
                  <span className="shrink-0">
                    {courseColor && "· "}
                    {weight}
                  </span>
                )}
              </p>
            )}
          </div>
          {/* Beside the menu, so the name and everything under it share the card's left edge */}
          {showPhoneCheckbox && (
            <Checkbox
              checked={isSelected}
              onCheckedChange={onToggleSelect}
              aria-label={`Select ${assessment.assignmentName}`}
              className="mt-0.5"
            />
          )}
          <div className="-my-2.5 -mr-3 -ml-2 shrink-0">
            <RowMenu
              assessment={assessment}
              size="icon-lg"
              onEdit={onEditClick}
              onDelete={onDeleteClick}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {due}
          <StatusSelect value={assessment.status} onChange={onStatusChange} size="md" />
        </div>
      </div>

      {/* Desktop table layout: same grid template as the header, one cell per column */}
      <div className={assessmentGridClass(columns)}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Select ${assessment.assignmentName}`}
        />
        <div className={cn(taskCellClass(columns), "gap-0.5 [&>h4]:line-clamp-2")}>
          {name}
          {courseColor && (
            <p className="flex min-w-0 items-center gap-2 text-meta text-muted-foreground list-lg:text-body">
              <CourseColorDot color={courseColor} />
              <span className="truncate">{assessment.courseName}</span>
            </p>
          )}
        </div>
        {due}
        {columns.showWeight && (
          <p className="tabular-nums text-muted-foreground">{weight ?? "-"}</p>
        )}
        <StatusSelect
          value={assessment.status}
          onChange={onStatusChange}
          size="sm"
          className="w-full max-w-37 min-w-0"
        />
        <div className="flex items-center justify-end gap-0.5">
          {showNotes && !noteText && !isNoteOpen && (
            <AddNoteButton
              assessment={assessment}
              onClick={onNoteOpen}
              className="px-2 text-muted-foreground"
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
