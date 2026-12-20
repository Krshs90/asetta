import type { ReactNode } from "react";
import type { Timestamp } from "firebase/firestore";

export type AssessmentStatus = "Not started" | "In progress" | "Submitted" | "Missed";

export interface Assessment {
  id?: string; // Made optional since it may not exist during creation
  courseName: string;
  assignmentName: string;
  dueDate: string;
  dueTime: string;
  weight: number;
  status: AssessmentStatus;
  notes?: string;
  mark?: number | null;
  /** Set by the upload when no usable due date was found; the date is a placeholder. */
  needsReview?: boolean;
  createdAt?: Date | Timestamp;
  updatedAt?: Date | Timestamp;
}

export interface AddAssessmentFormProps {
  semesterId: string;
  /** The semester's course names, offered in the course field. */
  courses: string[];
  courseColors: Record<string, string>;
}

export interface AssessmentsTableProps {
  assessments: Assessment[];
  semesterId: string;
  /** The semester's course names (every course, in the course-filtered view too). */
  courses: string[];
  /** Every row is in one course, which the title names, so the rows don't repeat it. */
  /** One line under the title. */
  summary?: React.ReactNode;
  isOneCourse?: boolean;
  /** Panel title; the course-filtered view passes its breadcrumb here. */
  title?: ReactNode;
  courseColors: Record<string, string>;
}
