import { Dispatch, SetStateAction } from "react";
import type { TabType } from "../contexts/TabContext";
import { Semester } from "./semester";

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
  semesterId: string;
  courseColors: Record<string, string>;
  setCourseColor: (courseName: string, color: string) => Promise<void>;
}
