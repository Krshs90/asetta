import { memo } from "react";
import { DashboardData } from "../../../types/dashboard";
import type { DashboardStats } from "../../../utils/semesterAssessments";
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
  const { selectedSemesterId, assessments, availableCourses, error, courseColors, stats } = data;

  return error ? (
    <TabError message={error} />
  ) : (
    <AssessmentsTable
      assessments={assessments}
      semesterId={selectedSemesterId}
      courses={availableCourses}
      courseColors={courseColors}
      summary={assessments.length > 0 && <DueSummary stats={stats} />}
    />
  );
});

export default AssessmentsTab;
