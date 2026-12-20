import {
  ChartColumn,
  CircleAlert,
  CircleDashed,
  CircleQuestionMark,
  type LucideIcon,
} from "lucide-react";
import { Assessment } from "../../../types/assessment";
import { cn } from "@/lib/utils";
import { useNow } from "../../../hooks/useNow";
import { formatDue } from "../../../utils/dateUtils";
import {
  breakdownStatus,
  computeTotalWeight,
  earnedPoints,
  formatPercent,
  type BreakdownStatus,
} from "../../../utils/gradeCalculations";
import EmptyState from "../../ui/EmptyState";
import { statusIcons, statusTintClasses } from "../../tables/assessments/StatusSelect";
import NumberField from "../../ui/NumberField";
import StatusChip from "../StatusChip";

interface AssessmentBreakdownProps {
  assessments: Assessment[];
  onWeightChange: (assessmentId: string, value: string) => void;
  onMarkChange: (assessmentId: string, value: string) => void;
}

/* One grid template for the header, the rows and the total (the tableGrid.ts rule). Columns:
   assessment · status · weight · mark · points, left-aligned with one gap, as the assessments
   list has them. */
const gradeGridClass =
  "hidden list-md:grid list-md:grid-cols-[minmax(0,1fr)_9.25rem_6.5rem_6.5rem_3.5rem] list-md:items-center list-md:gap-x-4 list-xl:grid-cols-[minmax(0,2fr)_minmax(9.25rem,1fr)_minmax(6.5rem,1fr)_minmax(6.5rem,1fr)_minmax(3.5rem,0.6fr)]";

/** Icon, tint and label of each row's status; `breakdownStatus` picks it. */
const statusMarkers: Record<
  BreakdownStatus,
  { icon: LucideIcon; tintClass: string; label: string }
> = {
  submitted: {
    icon: statusIcons.Submitted,
    tintClass: statusTintClasses.Submitted,
    label: "Submitted",
  },
  missed: { icon: statusIcons.Missed, tintClass: statusTintClasses.Missed, label: "Missed" },
  review: {
    icon: CircleQuestionMark,
    tintClass: statusTintClasses["In progress"],
    label: "Check date",
  },
  overdue: { icon: CircleAlert, tintClass: statusTintClasses.Missed, label: "Overdue" },
  pending: { icon: CircleDashed, tintClass: statusTintClasses["Not started"], label: "Pending" },
};

const pointsText = (points: number | null) => (points === null ? "-" : points.toFixed(1));

/** Editable weight/mark list for all assessments in the selected course, with what they add to. */
const AssessmentBreakdown = ({
  assessments,
  onWeightChange,
  onMarkChange,
}: AssessmentBreakdownProps) => {
  const now = useNow();

  if (assessments.length === 0) {
    return (
      <EmptyState
        icon={ChartColumn}
        title="No assessments yet"
        description="This course doesn't have any assessments yet."
      />
    );
  }

  const totalWeight = computeTotalWeight(assessments);
  const totalPoints = assessments.reduce((sum, a) => sum + (earnedPoints(a) ?? 0), 0);
  const isOver = totalWeight > 100;

  return (
    <div className="@container/list space-y-2">
      <div className={cn(gradeGridClass, "px-4 text-meta text-muted-foreground")}>
        <span>Assessment</span>
        {/* Over the chip's own text, which its padding sets in from the column's edge */}
        <span className="pl-2.5">Status</span>
        <span>Weight</span>
        <span>Mark</span>
        <span>Points</span>
      </div>

      {assessments.map((assessment) => {
        const status = statusMarkers[breakdownStatus(assessment, now)];
        const points = earnedPoints(assessment);
        const name = (
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-item text-foreground">{assessment.assignmentName}</h3>
            <p className="text-meta text-muted-foreground">
              Due {formatDue(assessment.dueDate, null, now)}
            </p>
          </div>
        );

        return (
          <div
            key={assessment.id}
            className="rounded-card card-p-4 bg-secondary/50 transition-colors hover:bg-accent/50 list-md:py-3"
          >
            <div className="space-y-4 list-md:hidden">
              <div className="flex items-start justify-between gap-3">
                {name}
                <StatusChip {...status} className="shrink-0" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor={`weight-${assessment.id}`}
                    className="text-body font-semibold text-foreground"
                  >
                    Weight
                  </label>
                  <div className="flex items-center gap-2">
                    <NumberField
                      id={`weight-${assessment.id}`}
                      value={assessment.weight}
                      onRawChange={(raw) => assessment.id && onWeightChange(assessment.id, raw)}
                      className="tabular-nums"
                    />
                    <span className="shrink-0 text-muted-foreground">%</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor={`mark-${assessment.id}`}
                    className="text-body font-semibold text-foreground"
                  >
                    Mark
                  </label>
                  <div className="flex items-center gap-2">
                    <NumberField
                      id={`mark-${assessment.id}`}
                      value={assessment.mark ?? null}
                      onRawChange={(raw) => assessment.id && onMarkChange(assessment.id, raw)}
                      placeholder="--"
                      className="tabular-nums"
                    />
                    <span className="shrink-0 text-muted-foreground">%</span>
                  </div>
                </div>
              </div>
              <p className="flex items-center justify-between text-muted-foreground">
                Points toward the grade
                <span className="font-semibold tabular-nums text-foreground">
                  {pointsText(points)}
                </span>
              </p>
            </div>

            {/* Desktop layout: same grid template as the header, one cell per column */}
            <div className={gradeGridClass}>
              {name}
              <StatusChip {...status} className="w-full max-w-37" />
              <div className="flex items-center gap-2">
                <NumberField
                  value={assessment.weight}
                  onRawChange={(raw) => assessment.id && onWeightChange(assessment.id, raw)}
                  aria-label={`Weight of ${assessment.assignmentName}`}
                  className="h-9 w-18 px-2.5 tabular-nums"
                />
                <span className="text-muted-foreground">%</span>
              </div>
              <div className="flex items-center gap-2">
                <NumberField
                  value={assessment.mark ?? null}
                  onRawChange={(raw) => assessment.id && onMarkChange(assessment.id, raw)}
                  placeholder="--"
                  aria-label={`Mark for ${assessment.assignmentName}`}
                  className="h-9 w-18 px-2.5 tabular-nums"
                />
                <span className="text-muted-foreground">%</span>
              </div>
              <p className="font-semibold tabular-nums text-foreground">{pointsText(points)}</p>
            </div>
          </div>
        );
      })}

      <div className="px-4 pt-2 font-semibold tabular-nums text-foreground">
        <div className={gradeGridClass}>
          <span className="col-span-2">Total</span>
          <span className={cn(isOver && "text-destructive")}>{formatPercent(totalWeight)}</span>
          <span />
          <span>{pointsText(totalPoints)}</span>
        </div>
        <div className="flex justify-between gap-4 list-md:hidden">
          <span className={cn(isOver && "text-destructive")}>
            Total weight {formatPercent(totalWeight)}
          </span>
          <span>{pointsText(totalPoints)} points</span>
        </div>
        {totalWeight !== 100 && (
          <p
            className={cn(
              "mt-1 text-meta font-normal",
              isOver ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {isOver
              ? "The weights add up to more than 100%"
              : `${formatPercent(100 - totalWeight)} of the course isn't here yet`}
          </p>
        )}
      </div>
    </div>
  );
};

export default AssessmentBreakdown;
