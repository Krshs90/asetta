import { useId } from "react";
import { resolveCourseColor } from "../../constants/courseColors";
import type { CourseStats } from "../../types/course";
import { DEFAULT_COURSE_PREFERENCES } from "../../types/coursePreferences";
import { currentGradeView, formatPercent } from "../../utils/gradeCalculations";
import CourseColorDot from "../ui/CourseColorDot";

interface CourseStandingsProps {
  courses: CourseStats[];
  courseColors: Record<string, string>;
  courseTargets: Record<string, number>;
  onOpen: (courseName: string) => void;
}

/** Where each course stands: its grade on a meter with its target marked, and a way to its page. */
const CourseStandings = ({
  courses,
  courseColors,
  courseTargets,
  onOpen,
}: CourseStandingsProps) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mb-3 text-heading text-foreground">
        Courses
      </h3>
      <ul className="space-y-1.5">
        {courses.map((course) => {
          const grade = course.currentGrade !== null ? currentGradeView(course.currentGrade) : null;
          const target = courseTargets[course.courseName] ?? DEFAULT_COURSE_PREFERENCES.targetGrade;
          return (
            <li key={course.courseName}>
              <button
                type="button"
                onClick={() => onOpen(course.courseName)}
                className="w-full rounded-card card-p-4 bg-secondary/50 text-left outline-hidden transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-2">
                  <CourseColorDot
                    color={resolveCourseColor(courseColors[course.courseName], course.courseName)}
                  />
                  <span className="min-w-0 flex-1 truncate text-item text-foreground">
                    {course.courseName}
                  </span>
                  {grade ? (
                    <span className="text-item tabular-nums text-foreground">{grade.text}%</span>
                  ) : (
                    <span className="text-meta text-muted-foreground">No grade yet</span>
                  )}
                </span>
                {/* The numbers are in the text, so the meter is drawn for the eye only */}
                <span
                  aria-hidden
                  className="relative mt-3 block h-1.5 rounded-full bg-foreground/10"
                >
                  {grade && (
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(grade.value, 100)}%` }}
                    />
                  )}
                  <span
                    className="absolute -top-1 h-3.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                    style={{ left: `${Math.min(target, 100)}%` }}
                  />
                </span>
                <span className="mt-2 block text-meta text-muted-foreground">
                  Target {formatPercent(target)}, {course.completedAssessments} of{" "}
                  {course.totalAssessments} done
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default CourseStandings;
