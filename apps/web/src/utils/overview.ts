import { MAX_YEAR, MIN_YEAR } from "../lib/upload/normalize";
import type { Assessment } from "../types/assessment";
import { dateString, parseLocalDateTime } from "./dateUtils";

/** What the Overview shows: the days ahead, and how the term's weight falls week by week. */

export interface AheadDay {
  date: Date;
  /** YYYY-MM-DD, as assessments store their dates. */
  key: string;
  /** Earliest first, finished work included, so a day shows what was due on it. */
  due: Assessment[];
}

export interface WorkloadWeek {
  /** The week's Sunday, as the calendar starts its weeks. */
  start: Date;
  key: string;
  /** The weights due that week, added up. */
  weight: number;
  count: number;
}

const dueAt = (assessment: Assessment) =>
  parseLocalDateTime(assessment.dueDate, assessment.dueTime).getTime();

// A flagged assessment's date is a placeholder, so it isn't on any day
const dated = (assessments: Assessment[]) => assessments.filter((a) => !a.needsReview);

/** Today and the six days after it. */
export function weekAhead(assessments: Assessment[], now: Date): AheadDay[] {
  const byDay = new Map<string, Assessment[]>();
  for (const assessment of dated(assessments)) {
    byDay.set(assessment.dueDate, [...(byDay.get(assessment.dueDate) ?? []), assessment]);
  }
  return Array.from({ length: 7 }, (_, offset) => {
    // The Date constructor rolls a day past the month's end into the next month
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const key = dateString(date);
    const due = [...(byDay.get(key) ?? [])].sort((a, b) => dueAt(a) - dueAt(b));
    return { date, key, due };
  });
}

/** The Sunday that starts the week `date` is in, at midnight. */
const sundayOf = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());

/** The key of the week `date` is in, as `workloadByWeek` keys its weeks. */
export const weekKeyOf = (date: Date): string => dateString(sundayOf(date));

/**
 * Every week from the first assessment's to the last one's, empty weeks included so the gaps in
 * the term show. Weeks step by calendar days, so each starts on a Sunday at midnight.
 */
export function workloadByWeek(assessments: Assessment[]): WorkloadWeek[] {
  const list = dated(assessments).filter((a) => {
    const year = Number(a.dueDate.split("-")[0]);
    return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
  });
  if (list.length === 0) return [];

  const starts = list.map((a) => sundayOf(parseLocalDateTime(a.dueDate, a.dueTime)));
  const times = starts.map((start) => start.getTime());
  const first = new Date(Math.min(...times));
  // Rounding absorbs the hour a change to or from daylight time adds or takes
  const count = Math.round((Math.max(...times) - first.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;
  const weeks: WorkloadWeek[] = Array.from({ length: count }, (_, index) => {
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() + index * 7);
    return { start, key: dateString(start), weight: 0, count: 0 };
  });
  const byKey = new Map(weeks.map((week) => [week.key, week]));
  list.forEach((assessment, index) => {
    const week = byKey.get(dateString(starts[index]));
    if (!week) return;
    week.count += 1;
    if (Number.isFinite(assessment.weight) && assessment.weight > 0) {
      week.weight += assessment.weight;
    }
  });
  return weeks;
}

/** The week carrying the most weight (the earlier one on a tie), or null when none carries any. */
export function heaviestWeek(weeks: WorkloadWeek[]): WorkloadWeek | null {
  return weeks.reduce<WorkloadWeek | null>(
    (heaviest, week) => (week.weight > (heaviest?.weight ?? 0) ? week : heaviest),
    null,
  );
}
