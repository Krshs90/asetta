import { useId } from "react";
import {
  currentGradeView,
  parsePercentInput,
  requiredGradeView,
} from "../../../utils/gradeCalculations";
import { cn } from "@/lib/utils";
import { Label } from "../../ui/label";
import NumberField from "../../ui/NumberField";

interface GradeSummaryProps {
  /** Null until graded assessments carry some weight. */
  currentGrade: number | null;
  /** The target as typed while the field is being edited, else the saved one. */
  targetGrade: number;
  /** Each keystroke's target, or null when the field holds no number. */
  onTargetInput: (target: number | null) => void;
  /** The field was left: save what was typed. */
  onTargetCommit: () => void;
  preferencesLoading: boolean;
  /** Null when nothing weighted is left to grade. */
  requiredGrade: number | null;
}

/** What the target still takes, in words. */
const TargetLine = ({
  hasGrade,
  requiredGrade,
}: {
  hasGrade: boolean;
  requiredGrade: number | null;
}) => {
  if (requiredGrade === null) {
    return <>{hasGrade ? "Everything is marked" : "Add weights and marks to see your grade"}</>;
  }
  const required = requiredGradeView(requiredGrade);
  if (required.kind === "secured") {
    return <span className="font-medium text-success">Target already secured</span>;
  }
  return required.reachable ? (
    <>
      You need an average of{" "}
      <span className="font-medium tabular-nums text-foreground">{required.text}%</span> on
      what&apos;s left
    </>
  ) : (
    <span className="text-destructive">
      Your target would take {required.text}% on what&apos;s left
    </span>
  );
};

/**
 * Where the course stands, in one line above its assessments: the grade so far, a meter with the
 * target marked on it, and the target itself. The weights add up in the list's last row.
 */
const GradeSummary = ({
  currentGrade,
  targetGrade,
  onTargetInput,
  onTargetCommit,
  preferencesLoading,
  requiredGrade,
}: GradeSummaryProps) => {
  const targetId = useId();
  const current = currentGrade !== null ? currentGradeView(currentGrade) : null;

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-card card-p-4 bg-secondary/50">
      <div>
        <p className="flex items-center gap-2">
          <span className="text-figure tabular-nums text-foreground">
            {current ? `${current.text}%` : "No grade yet"}
          </span>
          {current && (
            <span
              className={cn(
                "rounded-part px-2 py-0.5 text-meta font-medium",
                current.info.tintClass,
              )}
            >
              {current.info.letter}
            </span>
          )}
        </p>
        <p className="text-meta text-muted-foreground">
          {current ? `Current grade, ${current.info.gpa} GPA` : "Current grade"}
        </p>
      </div>

      <div className="min-w-0 basis-full sm:flex-1 sm:basis-48">
        <div className="relative h-1.5 rounded-full bg-foreground/10">
          {current && (
            <div
              className={cn("h-full rounded-full", current.barColor)}
              style={{ width: `${Math.min(current.value, 100)}%` }}
            />
          )}
          <span
            aria-hidden
            className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
            style={{ left: `${Math.min(targetGrade, 100)}%` }}
          />
        </div>
        <p className="mt-2.5 text-meta text-muted-foreground">
          <TargetLine hasGrade={current !== null} requiredGrade={requiredGrade} />
        </p>
      </div>

      <div className="flex items-center gap-2 max-sm:w-full">
        <Label htmlFor={targetId} className="max-sm:mr-auto">
          Target
        </Label>
        <NumberField
          id={targetId}
          value={targetGrade}
          onRawChange={(raw) => onTargetInput(parsePercentInput(raw))}
          onCommit={onTargetCommit}
          disabled={preferencesLoading}
          className="h-10 w-18 px-3 tabular-nums"
        />
        <span className="text-muted-foreground">%</span>
      </div>
    </div>
  );
};

export default GradeSummary;
