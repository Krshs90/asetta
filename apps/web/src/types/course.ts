import { Dispatch, SetStateAction } from "react";
import { Assessment } from "./assessment";
import type { TabType } from "../contexts/TabContext";
import { Semester } from "./semester";

export interface CourseFilteredAssessmentsProps {
  /** The semester's assessments, live from the dashboard's listener. */
  assessments: Assessment[];
  error: string | null;
  semesterId: string;
  /** The semester's course names, offered when an assessment is edited. */
  courses: string[];
  selectedCourse: string;
  onBack: () => void;
  courseColors: Record<string, string>;
}

export interface SemesterTabsProps {
  semesters: Semester[];
  setSemesters: Dispatch<SetStateAction<Semester[]>>;
  activeSemester: Semester | null;
  isLoading: boolean;
  /** The tab another semester opens on. */
  tab: TabType;
  /** Hugging its name in the phone's bar, filling the sidebar, or an icon in its rail. */
  placement?: "bar" | "sidebar" | "rail";
}

export interface CourseStats {
  courseName: string;
  totalAssessments: number;
  pendingAssessments: number;
  completedAssessments: number;
  nextDueDate: string | null;
  nextAssignment: string | null;
  progress: number;
  overdueAssessments: number;
  /** Null until marked work carries some weight. */
  currentGrade: number | null;
}

export interface CoursesOverviewTableProps {
  courses: CourseStats[];
  onSelectCourse: (courseName: string) => void;
  onViewGrades: (courseName: string) => void;
  semesterId: string;
  courseColors: Record<string, string>;
  setCourseColor: (courseName: string, color: string) => Promise<void>;
}
