import { memo, useId, useState } from "react";
import { CircleAlert, CloudUpload, LayoutList } from "lucide-react";
import { useTab } from "../../../contexts/TabContext";
import { useAssessmentWrites } from "../../../hooks/useAssessmentWrites";
import { useNow } from "../../../hooks/useNow";
import type { Assessment, AssessmentStatus } from "../../../types/assessment";
import type { DashboardData } from "../../../types/dashboard";
import { parseLocalDateTime } from "../../../utils/dateUtils";
import { weekAhead, workloadByWeek } from "../../../utils/overview";
import { matchesAssessmentFilter } from "../../../utils/semesterAssessments";
import { countOf } from "../../../utils/text";
import DueItem from "../../calendar/DueItem";
import CourseStandings from "../../overview/CourseStandings";
import WeekAhead from "../../overview/WeekAhead";
import WorkloadChart from "../../overview/WorkloadChart";
import StatusSelect from "../../tables/assessments/StatusSelect";
import { Alert, AlertDescription } from "../../ui/alert";
import { Button } from "../../ui/button";
import EmptyState from "../../ui/EmptyState";
import PanelHeader from "../../ui/PanelHeader";
import TabError from "./TabError";

const dueAt = (assessment: Assessment) =>
  parseLocalDateTime(assessment.dueDate, assessment.dueTime).getTime();

/**
 * The dashboard's first page: what is overdue, the week ahead, where each course stands, and how
 * the term's weight falls by week. Statuses change here, in place; a course opens its page.
 */
const OverviewTab = memo(function OverviewTab({ data }: { data: DashboardData }) {
  const { setActiveTab, openCourse } = useTab();
  const now = useNow();
  const overdueId = useId();
  const { selectedSemesterId, assessments, courses, courseColors, courseTargets, error, stats } =
    data;
  const { saveStatus } = useAssessmentWrites(selectedSemesterId);
  const [statusFailed, setStatusFailed] = useState(false);

  if (error) return <TabError message={error} />;

  if (assessments.length === 0) {
    return (
      <div className="panel-body">
        <PanelHeader title="Overview" />
        <EmptyState
          icon={LayoutList}
          title="No assessments yet"
          description="Upload a course outline and this page shows what's next, week by week."
          action={
            <Button type="button" onClick={() => setActiveTab("add")}>
              <CloudUpload aria-hidden />
              Upload an outline
            </Button>
          }
        />
      </div>
    );
  }

  const handleStatusChange = async (assessmentId: string, status: AssessmentStatus) => {
    setStatusFailed(false);
    try {
      await saveStatus(assessmentId, status);
    } catch (statusError) {
      console.error("Error updating assessment status:", statusError);
      setStatusFailed(true);
    }
  };
  const status = (assessment: Assessment) => (
    <StatusSelect
      value={assessment.status}
      onChange={(next) => assessment.id && handleStatusChange(assessment.id, next)}
      size="sm"
    />
  );

  const overdue = assessments
    .filter((assessment) => matchesAssessmentFilter(assessment, "overdue", now))
    .sort((a, b) => dueAt(a) - dueAt(b));
  const done = assessments.length - stats.notStarted - stats.inProgress;

  return (
    <div className="@container/list panel-body">
      <PanelHeader
        title="Overview"
        summary={`${done} of ${countOf(assessments.length, "assessment")} done`}
      />

      {statusFailed && (
        <Alert variant="destructive" className="mb-6">
          <CircleAlert aria-hidden />
          <AlertDescription>The status wasn&apos;t saved. Try again.</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-x-10 gap-y-10 list-lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-10">
          {overdue.length > 0 && (
            <section aria-labelledby={overdueId}>
              <h3
                id={overdueId}
                className="mb-3 flex items-center gap-2 text-heading text-foreground"
              >
                Overdue
                <span className="font-normal tabular-nums text-destructive">{overdue.length}</span>
              </h3>
              <div className="space-y-1.5">
                {overdue.map((assessment) => (
                  <div key={assessment.id} className="rounded-card card-p-4 bg-secondary/50">
                    <DueItem
                      assessment={assessment}
                      courseColors={courseColors}
                      status={status(assessment)}
                      showDate
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
          <WeekAhead
            days={weekAhead(assessments, now)}
            courseColors={courseColors}
            status={status}
          />
        </div>

        <div className="min-w-0 space-y-10">
          <CourseStandings
            courses={courses}
            courseColors={courseColors}
            courseTargets={courseTargets}
            onOpen={openCourse}
          />
          <WorkloadChart weeks={workloadByWeek(assessments)} now={now} />
        </div>
      </div>
    </div>
  );
});

export default OverviewTab;
