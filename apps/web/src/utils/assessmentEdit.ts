import { MAX_YEAR, MIN_YEAR } from "../lib/upload/normalize";
import type { Assessment, AssessmentStatus } from "../types/assessment";
import { validateCourseName } from "./courseName";
import { matchingCourse } from "./courseSuggestions";

/** The add or edit form as typed. The weight stays text, so "12." doesn't turn into "12" mid-word. */
export interface EditValues {
  assignmentName: string;
  courseName: string;
  dueDate: string;
  dueTime: string;
  weight: string;
  status: AssessmentStatus;
}

/** What the form writes: never the rest of the row's data (its `id`), which the rules refuse. */
export type EditFields = Omit<EditValues, "weight"> & { weight: number };

export type EditErrors = Partial<Record<keyof EditValues, string>>;

export const editValues = (assessment: Assessment): EditValues => ({
  assignmentName: assessment.assignmentName,
  courseName: assessment.courseName,
  dueDate: assessment.dueDate,
  dueTime: assessment.dueTime,
  weight: String(assessment.weight),
  status: assessment.status,
});

/** A new assessment's form. The weight is empty, so nobody saves a 0 they never saw. */
export const emptyValues = (dueDate: string): EditValues => ({
  assignmentName: "",
  courseName: "",
  dueDate,
  dueTime: "23:59",
  weight: "",
  status: "Not started",
});

/** The errors left once the fields in `edit` are being fixed. */
export const withoutErrors = (errors: EditErrors, edit: Partial<EditValues>): EditErrors =>
  Object.fromEntries(Object.entries(errors).filter(([name]) => !(name in edit)));

/**
 * The fields to save, or why each wrong one can't be. `original` is null for a new assessment;
 * for an edit, `courses` come from `coursesForEdit`.
 */
export function checkEdit(
  values: EditValues,
  original: Assessment | null,
  courses: string[],
): { fields: EditFields } | { errors: EditErrors } {
  const errors: EditErrors = {};
  const assignmentName = values.assignmentName.trim();
  if (!assignmentName) errors.assignmentName = "Enter a name";

  const courseError = validateCourseName(values.courseName);
  if (courseError) errors.courseName = courseError;

  if (!values.dueDate) {
    errors.dueDate = "Pick a date";
  } else {
    const year = Number(values.dueDate.split("-")[0]);
    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
      errors.dueDate = `Enter a year from ${MIN_YEAR} to ${MAX_YEAR}`;
    }
  }
  if (!values.dueTime) errors.dueTime = "Pick a time";

  const weight = Number(values.weight);
  const isUntouched = original !== null && values.weight === String(original.weight);
  if (!isUntouched && !(weight >= 0 && weight <= 100)) {
    errors.weight = "Enter a weight from 0 to 100";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return {
    fields: {
      ...values,
      assignmentName,
      // An untouched name is saved as it is, even when another course is spelled almost the same
      courseName:
        values.courseName === original?.courseName
          ? values.courseName
          : (matchingCourse(courses, values.courseName) ?? values.courseName.trim()),
      weight,
    },
  };
}
