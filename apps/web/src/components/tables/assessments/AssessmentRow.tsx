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
import { assessmentGridClass } from "./tableGrid";

interface AssessmentRowProps {
  assessment: Assessment;
  semesterId: string;
  /** Resolved "#RRGGBB" for the row's course, or null where every row is in one course. */
  courseColor: string | null;
  now: Date;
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

/**
 * Read-only assessment row (mobile card + desktop grid variants). It reads in the order a student
 * asks: what it is, when it is due, then its weight and status.
 */
const AssessmentRow = ({
  assessment,
  semesterId,
  courseColor,
  now,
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
  const isDone = isCompletedStatus(assessment.status);
  const weight = showWeight && assessment.weight > 0 ? formatPercent(assessment.weight) : null;
  const date = formatDue(assessment.dueDate, assessment.dueTime, now);

  // What the date means comes first; the date itself supports it
  const urgency = assessment.needsReview
    ? { label: NEEDS_REVIEW_LABEL, className: "text-primary" }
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
    <div className="rounded-xl bg-secondary/50 p-4 transition-colors hover:bg-accent/50 lg:py-3">
      <div className="lg:hidden">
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
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggleSelect}
            aria-label={`Select ${assessment.assignmentName}`}
            className="mt-0.5"
          />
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
      <div className={assessmentGridClass(showWeight)}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Select ${assessment.assignmentName}`}
        />
        <div className="min-w-0 [&>h4]:truncate">
          {name}
          {courseColor && (
            <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
              <CourseColorDot color={courseColor} />
              <span className="truncate">{assessment.courseName}</span>
            </p>
          )}
        </div>
        {due}
        {showWeight && <p className="text-right tabular-nums text-muted-foreground">{weight}</p>}
        <StatusSelect
          value={assessment.status}
          onChange={onStatusChange}
          size="sm"
          className="w-full min-w-0"
        />
        <div className="flex items-center justify-end gap-0.5">
          {showNotes && !noteText && !isNoteOpen && (
            <AddNoteButton
              assessment={assessment}
              onClick={onNoteOpen}
              className="h-8 px-2 text-meta text-muted-foreground"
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
