import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { useTab } from "../../../contexts/TabContext";
import type { AutoSaveStatus } from "../../../hooks/useAssessmentAutoSave";
import { useNow } from "../../../hooks/useNow";
import { resolveCourseColor } from "../../../constants/courseColors";
import type { DashboardData } from "../../../types/dashboard";
import { getDaysUntil } from "../../../utils/dateUtils";
import { resolveTargetGrade } from "../../../utils/gradeCalculations";
import { countOf } from "../../../utils/text";
import { daysUntilLabel } from "../../../utils/urgency";
import GradeCalculator from "../../assessment/GradeCalculator";
import { Alert, AlertDescription } from "../../ui/alert";
import CourseColorDot from "../../ui/CourseColorDot";
import PanelHeader from "../../ui/PanelHeader";
import SaveStatus from "../../ui/SaveStatus";

interface CoursePageProps {
  data: DashboardData;
  courseName: string;
}

/**
 * One course: where it stands (its grade, against the target) and each assessment with its weight
 * and mark. The sidebar lists it under Courses, and its card opens it.
 */
const CoursePage = ({ data, courseName }: CoursePageProps) => {
  const { setActiveTab } = useTab();
  const now = useNow();
  const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>("idle");
  const {
    selectedSemesterId,
    assessments,
    courses,
    courseColors,
    courseTargets,
    setCourseTarget,
    error,
  } = data;
  const course = courses.find((stats) => stats.courseName === courseName);

  const next =
    course?.nextAssignment && course.nextDueDate
      ? `, next: ${course.nextAssignment} (${daysUntilLabel(getDaysUntil(course.nextDueDate, undefined, now)).toLowerCase()})`
      : "";

  // The course's name stays on screen: a collapsed sidebar names only Courses
  const breadcrumb = (
    <span className="flex min-w-0 items-center gap-2">
      <button
        type="button"
        onClick={() => setActiveTab("courses")}
        aria-label="Back to all courses"
        className="shrink-0 rounded-mark text-muted-foreground outline-hidden transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        Courses
      </button>
      <span aria-hidden className="shrink-0 font-normal text-muted-foreground/60">
        /
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <CourseColorDot color={resolveCourseColor(courseColors[courseName], courseName)} />
        <span className="truncate">{courseName}</span>
      </span>
    </span>
  );

  return (
    <div className="panel-body">
      <PanelHeader
        title={breadcrumb}
        titleVisible
        summary={
          course && (
            // The save status sits on this line, so showing it never moves the page
            <div className="flex flex-wrap items-center gap-x-3">
              <span>
                {course.completedAssessments} of {countOf(course.totalAssessments, "assessment")}{" "}
                done{next}
              </span>
              <SaveStatus status={autoSaveStatus} />
            </div>
          )
        }
      />

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : (
        <GradeCalculator
          // A new semester starts without the last one's unsaved edits
          key={selectedSemesterId}
          semesterId={selectedSemesterId}
          courseName={courseName}
          assessments={assessments}
          savedTarget={resolveTargetGrade(courseTargets[courseName])}
          saveTarget={setCourseTarget}
          onAutoSaveStatusChange={setAutoSaveStatus}
        />
      )}
    </div>
  );
};

export default CoursePage;
