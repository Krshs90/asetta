import { memo, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useTab } from "../../../contexts/TabContext";
import { DashboardData } from "../../../types/dashboard";
import type { DashboardStats } from "../../../utils/semesterAssessments";
import CourseFilteredAssessments from "../../assessment/CourseFilteredAssessments";
import AssessmentsTable from "../../tables/AssessmentsTable";
import TabError from "./TabError";

/** What needs the student now, before any row is read. */
const DueSummary = ({ stats }: { stats: DashboardStats }) => (
  <>
    {stats.overdue > 0 && (
      <>
        <span className="font-medium text-destructive">{stats.overdue} overdue</span>
        {", "}
      </>
    )}
    {stats.upcomingDeadlines > 0
      ? `${stats.upcomingDeadlines} due this week`
      : `${stats.overdue > 0 ? "nothing" : "Nothing"} due this week`}
  </>
);

const AssessmentsTab = memo(function AssessmentsTab({ data }: { data: DashboardData }) {
  const router = useRouter();
  const { setActiveTab } = useTab();
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const { selectedSemesterId, assessments, availableCourses, error, courseColors, stats } = data;

  useEffect(() => {
    if (router.query.course && typeof router.query.course === "string") {
      setSelectedCourse(decodeURIComponent(router.query.course));
    } else {
      setSelectedCourse(null);
    }
  }, [router.query.course]);

  const handleClearCourseSelection = () => {
    setSelectedCourse(null);
    const newQuery = { ...router.query };
    delete newQuery.course;
    newQuery.tab = "courses";
    router.replace({ pathname: router.pathname, query: newQuery }, undefined, {
      shallow: true,
    });
    setActiveTab("courses");
  };

  return (
    <div>
      {selectedCourse ? (
        <CourseFilteredAssessments
          assessments={assessments}
          error={error}
          semesterId={selectedSemesterId}
          courses={availableCourses}
          selectedCourse={selectedCourse}
          onBack={handleClearCourseSelection}
          courseColors={courseColors}
        />
      ) : (
        <>
          {error ? (
            <TabError message={error} />
          ) : (
            <AssessmentsTable
              assessments={assessments}
              semesterId={selectedSemesterId}
              courses={availableCourses}
              courseColors={courseColors}
              summary={assessments.length > 0 && <DueSummary stats={stats} />}
            />
          )}
        </>
      )}
    </div>
  );
});

export default AssessmentsTab;
