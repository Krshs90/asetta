import { memo } from "react";
import { DashboardData } from "../../../types/dashboard";
import CalendarView from "../../calendar/CalendarView";
import TabError from "./TabError";

const CalendarTab = memo(function CalendarTab({ data }: { data: DashboardData }) {
  const { selectedSemester, selectedSemesterId, assessments, availableCourses, courseColors } =
    data;

  return data.error ? (
    <TabError message={data.error} />
  ) : (
    <CalendarView
      selectedSemester={selectedSemester}
      semesterId={selectedSemesterId}
      assessments={assessments}
      courses={availableCourses}
      courseColors={courseColors}
    />
  );
});

export default CalendarTab;
