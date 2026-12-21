import type { DashboardStats } from "../utils/semesterAssessments";
import { Assessment } from "./assessment";
import { CourseStats } from "./course";

export interface DashboardData {
  selectedSemester: string;
  selectedSemesterId: string;
  assessments: Assessment[];
  courses: CourseStats[];
  availableCourses: string[];
  error: string | null;
  stats: DashboardStats;
  /** Explicitly stored "#RRGGBB" colors only; resolve with resolveCourseColor(map[name], name). */
  courseColors: Record<string, string>;
  setCourseColor: (courseName: string, color: string) => Promise<void>;
  /** Each course's target grade, as stored; resolve with resolveTargetGrade(map[name]). */
  courseTargets: Record<string, number>;
  setCourseTarget: (courseName: string, targetGrade: number) => Promise<void>;
}

export interface TabComponentProps {
  data: DashboardData;
  urlSemesterId?: string;
}
