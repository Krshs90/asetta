import { Assessment, AssessmentStatus } from "../types/assessment";
import { CoursePreferences, DEFAULT_COURSE_PREFERENCES } from "../types/coursePreferences";
import { isCompletedStatus } from "../constants/assessment";
import { parseLocalDateTime } from "./dateUtils";

export interface GradeInfo {
  letter: string;
  gpa: number;
  /** Tint chip classes (bg + text) for the letter badge, e.g. `bg-success/10 text-success`. */
  tintClass: string;
}

/**
 * The mark an assessment counts toward the grade with, or null while it is still to be
 * graded. A completed assessment counts with its mark; a Missed one without a mark counts
 * as 0.
 */
const countedMark = (a: Assessment): number | null => {
  if (!isCompletedStatus(a.status)) return null;
  if (a.mark !== null && a.mark !== undefined) return a.mark;
  return a.status === "Missed" ? 0 : null;
};

/**
 * Weighted average over the graded assessments, as a percentage.
 * Returns null ("no grade yet") until graded assessments carry some weight.
 */
export function computeCurrentGrade(assessments: Assessment[]): number | null {
  let weightedSum = 0;
  let gradedWeight = 0;
  for (const assessment of assessments) {
    const mark = countedMark(assessment);
    if (mark === null) continue;
    weightedSum += (mark * assessment.weight) / 100;
    gradedWeight += assessment.weight;
  }
  return gradedWeight > 0 ? (weightedSum / gradedWeight) * 100 : null;
}

export function computeTotalWeight(assessments: Assessment[]): number {
  return assessments.reduce((sum, assessment) => sum + assessment.weight, 0);
}

/**
 * The points an assessment puts toward the final grade, or null while it has no mark. A Missed
 * one without a mark earns 0.
 */
export function earnedPoints(assessment: Assessment): number | null {
  const mark = assessment.mark ?? (assessment.status === "Missed" ? 0 : null);
  return mark === null ? null : (mark * assessment.weight) / 100;
}

/**
 * Average mark needed on the remaining assessments to reach `targetGrade`.
 * Returns null when nothing weighted is left to grade.
 */
export function calculateRequiredGrade(
  assessments: Assessment[],
  targetGrade: number,
  totalWeight: number,
): number | null {
  let earnedWeightedSum = 0;
  let remainingWeight = 0;
  for (const assessment of assessments) {
    const mark = countedMark(assessment);
    if (mark === null) remainingWeight += assessment.weight;
    else earnedWeightedSum += (mark * assessment.weight) / 100;
  }

  if (remainingWeight <= 0) return null;

  const targetWeightedSum = (targetGrade * totalWeight) / 100;
  return ((targetWeightedSum - earnedWeightedSum) / remainingWeight) * 100;
}

/**
 * The grades tab's mark edit: an empty field clears the mark, and a number is floored at 0 with
 * no cap (bonus marks). Other text with no number ("-", the "." of ".5") changes nothing and
 * returns `assessments` itself, so it saves no 0. Entering a mark makes a Not started or
 * In progress assessment Submitted; Submitted and Missed keep their status, and clearing a mark
 * never changes it, so a stray keystroke can't turn a Missed assessment into a Submitted one.
 */
export function applyMarkInput(
  assessments: Assessment[],
  assessmentId: string,
  raw: string,
): Assessment[] {
  const typed = parseFloat(raw);
  if (raw !== "" && Number.isNaN(typed)) return assessments;
  const mark = raw === "" ? null : Math.max(0, typed);
  return assessments.map((assessment) => {
    if (assessment.id !== assessmentId) return assessment;
    const status =
      mark !== null && !isCompletedStatus(assessment.status)
        ? ("Submitted" as const)
        : assessment.status;
    return { ...assessment, mark, status };
  });
}

/** A grade calculator edit: the fields its auto-save writes. */
export interface GradeEdit {
  mark: number | null;
  weight: number;
  status: AssessmentStatus;
}

/**
 * The live assessments with the grade calculator's unsaved edits over them. Its saves are
 * debounced, so for a moment an edit exists only here; the live data catches up once it saves.
 */
export function withEdits(
  assessments: Assessment[],
  edits: Record<string, GradeEdit>,
): Assessment[] {
  return assessments.map((assessment) => {
    const edit = assessment.id ? edits[assessment.id] : undefined;
    return edit ? { ...assessment, ...edit } : assessment;
  });
}

/**
 * The edits the live data doesn't show yet. One it shows has been saved and drops out, so a
 * later change from elsewhere isn't hidden behind it; so does one whose assessment is gone.
 * Returns `edits` itself when nothing drops.
 */
export function pendingEdits(
  edits: Record<string, GradeEdit>,
  assessments: Assessment[],
): Record<string, GradeEdit> {
  const live = new Map(assessments.map((assessment) => [assessment.id, assessment]));
  const pending = Object.entries(edits).filter(([id, edit]) => {
    const assessment = live.get(id);
    return (
      assessment !== undefined &&
      ((assessment.mark ?? null) !== edit.mark ||
        assessment.weight !== edit.weight ||
        assessment.status !== edit.status)
    );
  });
  return pending.length === Object.keys(edits).length ? edits : Object.fromEntries(pending);
}

/** The target grade the tile shows and the projection uses; a saved 0 stays 0. */
export const resolveTargetGrade = (preferences: CoursePreferences | null): number =>
  preferences?.targetGrade ?? DEFAULT_COURSE_PREFERENCES.targetGrade;

/**
 * A target or weight field's text as a percentage from 0 to 100, or null when there is no
 * number in it. Deleting a value to retype it leaves no number for a moment, and that must not
 * save 0; the field snaps back to the saved value on blur.
 */
export const parsePercentInput = (raw: string): number | null => {
  const value = parseFloat(raw);
  return Number.isNaN(value) ? null : Math.min(100, Math.max(0, value));
};

/**
 * What leaving the target-grade field saves: the typed target, or null when the field was
 * left without a number (the saved target stays) or with the saved target itself. The field
 * saves only when left, never per keystroke.
 */
export const targetToSave = (typed: number | null, saved: number): number | null =>
  typed === null || typed === saved ? null : typed;

/**
 * The grades tab's weight edit for `assessment` as shown (unsaved edits included). A field with
 * no number goes back to `savedWeight`, or saves nothing when it is already there: deleting
 * "10" digit by digit queues 1 on the way, and the empty field must not leave that to save.
 * The mark and status go along unchanged.
 */
export function weightEdit(
  assessment: Assessment,
  raw: string,
  savedWeight: number,
): GradeEdit | null {
  const typed = parsePercentInput(raw);
  if (typed === null && assessment.weight === savedWeight) return null;
  return { mark: assessment.mark ?? null, weight: typed ?? savedWeight, status: assessment.status };
}

/** The grade breakdown's status marker for a row. */
export type BreakdownStatus = "submitted" | "missed" | "review" | "overdue" | "pending";

/**
 * Which marker a breakdown row shows; overdue is derived from the due date, not stored. A
 * Missed assessment says so whatever its date, since the grade counts it (as 0 without a mark).
 * An open flagged assessment's date is a placeholder, so it is never overdue.
 */
export function breakdownStatus(assessment: Assessment, now: Date): BreakdownStatus {
  if (assessment.status === "Submitted") return "submitted";
  if (assessment.status === "Missed") return "missed";
  if (assessment.needsReview) return "review";
  return parseLocalDateTime(assessment.dueDate, assessment.dueTime) < now ? "overdue" : "pending";
}

/** A weight or a share of one: two decimals at most, and none it doesn't have. */
export const formatPercent = (value: number): string => `${Number(value.toFixed(2))}%`;

/** A percentage rounded the way the tiles print it, so labels and colors match the number. */
const shown = (percentage: number): number => Number(percentage.toFixed(1));

export interface CurrentGradeView {
  /** The grade the meter is drawn at. */
  value: number;
  /** The number as shown, one decimal, without the % sign. */
  text: string;
  info: GradeInfo;
  barColor: string;
}

/**
 * How the current-grade tile shows a grade. The letter, GPA and meter color come from the
 * shown one-decimal value, so 89.96 reads "90.0%" with an A+.
 */
export function currentGradeView(grade: number): CurrentGradeView {
  const value = shown(grade);
  return {
    value,
    text: value.toFixed(1),
    info: getGradeInfo(value),
    barColor: getProgressBarColor(value),
  };
}

export type RequiredGradeView =
  { kind: "secured" } | { kind: "needed"; text: string; reachable: boolean };

/**
 * How the target tile states the average needed on the remaining assessments. At 0 or
 * below (shown value) the target holds even with no more marks, so it is "secured".
 */
export function requiredGradeView(required: number): RequiredGradeView {
  const value = shown(required);
  if (value <= 0) return { kind: "secured" };
  return { kind: "needed", text: value.toFixed(1), reachable: value <= 100 };
}

// Three semantic tints instead of five raw-palette bands: A reads as success,
// B/C as amber, D/F as trouble. Never the student's own color, which could be the green of an A.
const successTint = "bg-success/10 text-success";
const warningTint = "bg-warning/10 text-warning";
const destructiveTint = "bg-destructive/10 text-destructive";

/** Letter grade / GPA scale, including the tint chip classes each band renders with. */
export function getGradeInfo(percentage: number): GradeInfo {
  if (percentage >= 90) return { letter: "A+", gpa: 4.0, tintClass: successTint };
  if (percentage >= 85) return { letter: "A", gpa: 4.0, tintClass: successTint };
  if (percentage >= 80) return { letter: "A-", gpa: 3.7, tintClass: successTint };
  if (percentage >= 77) return { letter: "B+", gpa: 3.3, tintClass: warningTint };
  if (percentage >= 73) return { letter: "B", gpa: 3.0, tintClass: warningTint };
  if (percentage >= 70) return { letter: "B-", gpa: 2.7, tintClass: warningTint };
  if (percentage >= 67) return { letter: "C+", gpa: 2.3, tintClass: warningTint };
  if (percentage >= 63) return { letter: "C", gpa: 2.0, tintClass: warningTint };
  if (percentage >= 60) return { letter: "C-", gpa: 1.7, tintClass: warningTint };
  if (percentage >= 57) return { letter: "D+", gpa: 1.3, tintClass: destructiveTint };
  if (percentage >= 53) return { letter: "D", gpa: 1.0, tintClass: destructiveTint };
  if (percentage >= 50) return { letter: "D-", gpa: 0.7, tintClass: destructiveTint };
  return { letter: "F", gpa: 0.0, tintClass: destructiveTint };
}

/** The meter's fill, in the same three bands as the letter's tint. */
export function getProgressBarColor(percentage: number): string {
  if (percentage >= 80) return "bg-success";
  if (percentage >= 60) return "bg-warning";
  return "bg-destructive";
}
