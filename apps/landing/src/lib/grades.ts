// The arithmetic behind the grade demo and the final grade calculator. It matches the platform's
// own (apps/web/src/utils/gradeCalculations.ts): a weighted average of what is marked, and the
// average still needed on what is not.

export interface DemoAssessment {
  name: string;
  due: string;
  weight: number;
  /** Null until it is marked. */
  mark: number | null;
}

/** The grade so far: marked work only, weighted. Null when nothing weighted is marked. */
export function currentGrade(assessments: DemoAssessment[]): number | null {
  let earned = 0;
  let weight = 0;
  for (const assessment of assessments) {
    if (assessment.mark === null) continue;
    earned += (assessment.mark * assessment.weight) / 100;
    weight += assessment.weight;
  }
  return weight > 0 ? (earned / weight) * 100 : null;
}

/**
 * The average the unmarked work needs for the course to end at `target`, on a course whose
 * weights add up to 100. Null when nothing is left to mark.
 */
export function neededOnRest(assessments: DemoAssessment[], target: number): number | null {
  let earned = 0;
  let remaining = 0;
  for (const assessment of assessments) {
    if (assessment.mark === null) remaining += assessment.weight;
    else earned += (assessment.mark * assessment.weight) / 100;
  }
  return remaining > 0 ? ((target - earned) / remaining) * 100 : null;
}

/**
 * What the final exam needs for the course to end at `target`, given the grade so far on
 * everything else and the final's weight (both percentages). Null when the weight is not
 * between 0 and 100.
 */
export function neededOnFinal(current: number, finalWeight: number, target: number) {
  if (!(finalWeight > 0 && finalWeight <= 100)) return null;
  const share = finalWeight / 100;
  return (target - current * (1 - share)) / share;
}

/** A percentage to one decimal, with no trailing ".0" lost: 72.5, 80.0. */
export const percent = (value: number) => (Math.round(value * 10) / 10).toFixed(1);

/** A field's text as a number from 0 to 100, or null when it holds none. */
export function parsePercent(raw: string): number | null {
  const value = parseFloat(raw);
  if (Number.isNaN(value)) return null;
  return Math.min(100, Math.max(0, value));
}
