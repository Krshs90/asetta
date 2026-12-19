import type { Assessment } from "../types/assessment";

/**
 * How two spellings of one course compare: "cis3760", "CIS 3760" and "CIS*3760" are the same.
 * Only separators are dropped, so "C", "C#" and "C++" stay three courses.
 */
const courseKey = (name: string): string => name.toLowerCase().replace(/[\s*\-_./:,]/g, "");

/** The existing course a typed name means, or null when it names a new one (or nothing). */
export function matchingCourse(courses: string[], typed: string): string | null {
  const name = typed.trim();
  if (courses.includes(name)) return name;
  const key = courseKey(name);
  if (!key) return null;
  return courses.find((course) => courseKey(course) === key) ?? null;
}

export interface CourseSuggestions {
  courses: string[];
  /** The typed name, when no course has it yet. */
  newCourse: string | null;
}

/** What the course field offers for the text typed so far. */
export function courseSuggestions(courses: string[], typed: string): CourseSuggestions {
  const name = typed.trim();
  if (!name) return { courses, newCourse: null };
  const key = courseKey(name);
  return {
    courses: key ? courses.filter((course) => courseKey(course).includes(key)) : [],
    newCourse: matchingCourse(courses, name) === null ? name : null,
  };
}

/**
 * The courses to offer while one assessment is edited: without its own course when nothing else
 * is in it, so correcting that name's case or spacing isn't turned back into the old spelling.
 */
export function coursesForEdit(
  courses: string[],
  assessments: Assessment[],
  editing: Pick<Assessment, "id" | "courseName">,
): string[] {
  const isShared = assessments.some(
    (a) => a.id !== editing.id && a.courseName === editing.courseName,
  );
  return isShared ? courses : courses.filter((course) => course !== editing.courseName);
}
