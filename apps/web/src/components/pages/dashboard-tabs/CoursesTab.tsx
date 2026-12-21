import { memo } from "react";
import { useTab } from "../../../contexts/TabContext";
import { DashboardData } from "../../../types/dashboard";
import CoursesOverviewTable from "../../tables/CoursesOverviewTable";
import CoursePage from "./CoursePage";
import TabError from "./TabError";

/** Every course as a card, or one course's page when the URL names it. */
const CoursesTab = memo(function CoursesTab({ data }: { data: DashboardData }) {
  const { activeCourse, openCourse } = useTab();
  const { error, courses, availableCourses, selectedSemesterId, courseColors, setCourseColor } =
    data;

  // A course renamed or emptied elsewhere has no page: the list shows instead
  if (activeCourse !== null && availableCourses.includes(activeCourse)) {
    return <CoursePage data={data} courseName={activeCourse} />;
  }

  return error ? (
    <TabError message={error} />
  ) : (
    <CoursesOverviewTable
      courses={courses}
      onSelectCourse={openCourse}
      semesterId={selectedSemesterId}
      courseColors={courseColors}
      setCourseColor={setCourseColor}
    />
  );
});

export default CoursesTab;
