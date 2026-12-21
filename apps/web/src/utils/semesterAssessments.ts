import type { DocumentData } from "firebase/firestore";
import { Assessment } from "../types/assessment";
import { CourseStats } from "../types/course";
import { isCompletedStatus } from "../constants/assessment";
import { getTodayDateString, parseLocalDateTime } from "./dateUtils";
import { computeCurrentGrade } from "./gradeCalculations";

export interface DashboardStats {
  total: number;
  notStarted: number;
  inProgress: number;
  submitted: number;
  upcomingDeadlines: number;
  overdue: number;
  completionRate: number;
}

const dueAt = (assessment: Assessment): number =>
  parseLocalDateTime(assessment.dueDate, assessment.dueTime).getTime();

const isOpen = (assessment: Assessment): boolean => !isCompletedStatus(assessment.status);

/** Open work past its due date and time. A flagged assessment's date is a placeholder. */
const isOverdue = (assessment: Assessment, now: Date): boolean =>
  isOpen(assessment) && !assessment.needsReview && dueAt(assessment) <= now.getTime();

/** Open work due in the next seven days, for the stats and the filter of the same name. */
const isDueThisWeek = (assessment: Assessment, now: Date): boolean => {
  const inAWeek = new Date(now);
  inAWeek.setDate(now.getDate() + 7);
  return (
    isOpen(assessment) &&
    !assessment.needsReview &&
    !isOverdue(assessment, now) &&
    dueAt(assessment) <= inAWeek.getTime()
  );
};

/**
 * One doc from the semester's live assessments listener, with defaults for missing fields. Every
 * dashboard view reads this, so it keeps the mark and the timestamps as stored.
 */
export function assessmentFromDoc(id: string, data: DocumentData): Assessment {
  return {
    id,
    dueDate: data.dueDate || getTodayDateString(),
    status: data.status || "Not started",
    notes: data.notes || "",
    courseName: data.courseName || "Unknown Course",
    assignmentName: data.assignmentName || "Unknown Assessment",
    dueTime: data.dueTime || "23:59",
    weight: data.weight || 0,
    needsReview: data.needsReview === true,
    ...(typeof data.mark === "number" || data.mark === null ? { mark: data.mark } : {}),
    ...(data.createdAt ? { createdAt: data.createdAt } : {}),
    ...(data.updatedAt ? { updatedAt: data.updatedAt } : {}),
  };
}

/** The semester's course names, each once, sorted. */
export function courseNames(assessments: Assessment[]): string[] {
  return Array.from(new Set(assessments.map((a) => a.courseName))).sort();
}

export interface AssessmentGroup {
  /** null for one list with no groups in it. */
  title: string | null;
  assessments: Assessment[];
}

/**
 * The assessments table's rows in the order the student picked (`useTableSettings`, stored in
 * localStorage), always chronological inside it: "course" groups them, "weight" puts the heaviest
 * first, and anything else is one list by due date.
 */
export function arrangeAssessments(assessments: Assessment[], sort: string): AssessmentGroup[] {
  const byDue = [...assessments].sort((a, b) => dueAt(a) - dueAt(b));
  if (sort === "course") {
    return courseNames(assessments).map((name) => ({
      title: name,
      assessments: byDue.filter((a) => a.courseName === name),
    }));
  }
  if (byDue.length === 0) return [];
  if (sort === "weight") byDue.sort((a, b) => b.weight - a.weight);
  return [{ title: null, assessments: byDue }];
}

/** Per-course progress and next deadline, sorted by course name. */
export function processCourseStats(assessmentsList: Assessment[], now: Date): CourseStats[] {
  const courseMap = new Map<string, Assessment[]>();
  assessmentsList.forEach((assessment) => {
    if (!courseMap.has(assessment.courseName)) {
      courseMap.set(assessment.courseName, []);
    }
    courseMap.get(assessment.courseName)?.push(assessment);
  });

  const courseStatsList: CourseStats[] = [];
  courseMap.forEach((assessments, courseName) => {
    const completed = assessments.filter((a) => isCompletedStatus(a.status));
    const upcomingAssessments = assessments
      // A flagged assessment's date is a placeholder, so it can't be the next deadline.
      .filter((a) => !isCompletedStatus(a.status) && !a.needsReview && dueAt(a) >= now.getTime())
      .sort((a, b) => dueAt(a) - dueAt(b));

    const nextUpcoming = upcomingAssessments[0];
    const progress =
      assessments.length > 0 ? Math.round((completed.length / assessments.length) * 100) : 0;

    courseStatsList.push({
      courseName,
      totalAssessments: assessments.length,
      pendingAssessments: assessments.length - completed.length,
      completedAssessments: completed.length,
      nextDueDate: nextUpcoming ? nextUpcoming.dueDate : null,
      nextAssignment: nextUpcoming ? nextUpcoming.assignmentName : null,
      progress,
      overdueAssessments: assessments.filter((a) => isOverdue(a, now)).length,
      currentGrade: computeCurrentGrade(assessments),
    });
  });

  return courseStatsList.sort((a, b) => a.courseName.localeCompare(b.courseName));
}

/** The dashboard's stats bar. */
export function computeStats(assessmentsList: Assessment[], now: Date): DashboardStats {
  const totalCount = assessmentsList.length;
  const notStartedCount = assessmentsList.filter((a) => a.status === "Not started").length;
  const inProgressCount = assessmentsList.filter((a) => a.status === "In progress").length;
  // Missed counts as done for the completion rate, but it isn't Submitted
  const completedCount = assessmentsList.filter((a) => isCompletedStatus(a.status)).length;
  const submittedCount = assessmentsList.filter((a) => a.status === "Submitted").length;
  const upcomingCount = assessmentsList.filter((a) => isDueThisWeek(a, now)).length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    total: totalCount,
    notStarted: notStartedCount,
    inProgress: inProgressCount,
    submitted: submittedCount,
    upcomingDeadlines: upcomingCount,
    overdue: assessmentsList.filter((a) => isOverdue(a, now)).length,
    completionRate: completionRate,
  };
}

/**
 * Whether the assessments table's filter (`useTableSettings`, stored in localStorage) shows an
 * assessment. "not_submitted" is To do (Not started, In progress) and "submitted" is Done
 * (Submitted, Missed): a Missed assessment needs no more work, so it stays off the to-do list. An
 * unknown stored filter shows every one, like "all".
 */
export function matchesAssessmentFilter(
  assessment: Assessment,
  filter: string,
  now: Date,
): boolean {
  switch (filter) {
    case "not_submitted":
      return isOpen(assessment);
    case "overdue":
      return isOverdue(assessment, now);
    case "due_week":
      return isDueThisWeek(assessment, now);
    case "submitted":
      return !isOpen(assessment);
    default:
      return true;
  }
}

/** Whether every word of a search is in the assessment's name or its course's. */
export function matchesSearch(assessment: Assessment, search: string): boolean {
  const text = `${assessment.assignmentName} ${assessment.courseName}`.toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** Work finished and due before today, which the list can fold away once the term is under way. */
export function isFinishedEarlier(assessment: Assessment, now: Date): boolean {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return !isOpen(assessment) && dueAt(assessment) < today.getTime();
}
