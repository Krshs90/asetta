import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  currentGradeView,
  formatPercent,
  parsePercentInput,
  requiredGradeView,
} from "../../../utils/gradeCalculations";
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
  /** Null when nothing weighted is left to grade. */
  requiredGrade: number | null;
  /** What the course's weights add up to. */
  totalWeight: number;
  /** The points the marks so far put toward the final grade. */
  totalPoints: number;
}

/** One figure of the summary: the number, what it is, and a word on it when it needs one. */
const Stat = ({
  value,
  label,
  note,
  tone,
}: {
  value: ReactNode;
  label: string;
  note?: string;
  tone?: "muted" | "success" | "destructive";
}) => (
  <div className="min-w-0">
    <p
      className={cn(
        "text-figure tabular-nums",
        tone === "muted" && "text-muted-foreground",
        tone === "success" && "text-success",
        tone === "destructive" && "text-destructive",
        !tone && "text-foreground",
      )}
    >
      {value}
    </p>
    <p className="text-meta text-muted-foreground">{label}</p>
    {note && (
      <p
        className={cn(
          "text-meta",
          tone === "destructive" ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {note}
      </p>
    )}
  </div>
);

/** What the target still takes, as a figure. */
const neededStat = (requiredGrade: number | null, hasGrade: boolean) => {
  const label = "Needed on what's left";
  if (requiredGrade === null) {
    return hasGrade
      ? { value: "-", label: "Everything is marked", tone: "muted" as const }
      : { value: "-", label, tone: "muted" as const };
  }
  const required = requiredGradeView(requiredGrade);
  if (required.kind === "secured") {
    return { value: "Nothing", label, note: "Your target is secured", tone: "success" as const };
  }
  return required.reachable
    ? { value: `${required.text}%`, label }
    : {
        value: `${required.text}%`,
        label,
        note: "More than full marks",
        tone: "destructive" as const,
      };
};

/** The weights' total, and how far it is from 100%. */
const weightStat = (totalWeight: number) => {
  const label = "Total weight";
  const value = `${formatPercent(totalWeight)}`;
  if (totalWeight > 100) {
    return {
      value,
      label,
      note: `${formatPercent(totalWeight - 100)} over 100%`,
      tone: "destructive" as const,
    };
  }
  if (totalWeight < 100) {
    return { value, label, note: `${formatPercent(100 - totalWeight)} not listed yet` };
  }
  return { value, label };
};

/**
 * Where the course stands, above its assessments: the grade so far, what the target still takes,
 * the points earned and what the weights add up to, side by side; under them a meter of the grade
 * with the target marked on it, and the target to change at its end.
 */
const GradeSummary = ({
  currentGrade,
  targetGrade,
  onTargetInput,
  onTargetCommit,
  requiredGrade,
  totalWeight,
  totalPoints,
}: GradeSummaryProps) => {
  const targetId = useId();
  const current = currentGrade !== null ? currentGradeView(currentGrade) : null;

  return (
    <div className="rounded-card card-p-5 bg-secondary/50">
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 list-md:grid-cols-4">
        <Stat
          value={current ? `${current.text}%` : "-"}
          label={current ? "Current grade" : "No grade yet"}
          tone={current ? undefined : "muted"}
        />
        <Stat {...neededStat(requiredGrade, current !== null)} />
        <Stat
          value={
            <>
              {totalPoints.toFixed(1)}
              <span className="text-body text-muted-foreground"> / 100</span>
            </>
          }
          label="Points earned"
        />
        <Stat {...weightStat(totalWeight)} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div
          className="relative h-1.5 min-w-0 flex-1 basis-full rounded-full bg-foreground/10 sm:basis-0"
          aria-hidden
        >
          {current && (
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(current.value, 100)}%` }}
            />
          )}
          <span
            className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
            style={{ left: `${Math.min(targetGrade, 100)}%` }}
          />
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
            className="h-10 w-18 px-3 tabular-nums"
          />
          <span className="text-muted-foreground">%</span>
        </div>
      </div>
    </div>
  );
};

export default GradeSummary;
