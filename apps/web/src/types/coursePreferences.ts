export interface CoursePreferences {
  targetGrade: number;
  /** User-chosen "#RRGGBB" hex; absent = derive the default from the course
      name (constants/courseColors.ts). */
  color?: string;
}

export const DEFAULT_COURSE_PREFERENCES: CoursePreferences = {
  targetGrade: 85,
};
