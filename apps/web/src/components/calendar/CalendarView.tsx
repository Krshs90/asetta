import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { isCompletedStatus } from "../../constants/assessment";
import { useNow } from "../../hooks/useNow";
import type { Assessment } from "../../types/assessment";
import { addMonths, monthSummary } from "../../utils/calendar";
import { dateString } from "../../utils/dateUtils";
import { generateICSFile } from "../../utils/icsGenerator";
import { arrangeAssessments, matchesAssessmentFilter } from "../../utils/semesterAssessments";
import ViewMenu from "../tables/assessments/ViewMenu";
import { Button } from "../ui/button";
import PanelHeader from "../ui/PanelHeader";
import CalendarGrid from "./CalendarGrid";
import DayDialog from "./DayDialog";
import MonthAgenda from "./MonthAgenda";
import MonthStepper from "./MonthStepper";

interface CalendarViewProps {
  selectedSemester: string;
  semesterId: string;
  /** The semester's assessments, live from the dashboard's listener. */
  assessments: Assessment[];
  courses: string[];
  courseColors: Record<string, string>;
}

/** The assessments by due day (YYYY-MM-DD), each day's earliest first. */
const byDay = (assessments: Assessment[]): Map<string, Assessment[]> => {
  const days = new Map<string, Assessment[]>();
  for (const assessment of arrangeAssessments(assessments, "due")[0]?.assessments ?? []) {
    days.set(assessment.dueDate, [...(days.get(assessment.dueDate) ?? []), assessment]);
  }
  return days;
};

const CalendarView = ({
  selectedSemester,
  semesterId,
  assessments,
  courses,
  courseColors,
}: CalendarViewProps) => {
  const now = useNow();
  // The day the keyboard is on, whose month is the one on screen
  const [cursor, setCursor] = useState(() => new Date());
  const [openDay, setOpenDay] = useState<Date | null>(null);
  const [filter, setFilter] = useState("all");

  const allByDay = useMemo(() => byDay(assessments), [assessments]);
  const shownByDay = useMemo(
    () => byDay(assessments.filter((a) => matchesAssessmentFilter(a, filter, now))),
    [assessments, filter, now],
  );

  const monthName = cursor.toLocaleDateString(undefined, { month: "long" });
  const monthKey = dateString(cursor).slice(0, 7);
  const dueThisMonth = assessments.filter((a) => a.dueDate.startsWith(monthKey));
  const toDo = dueThisMonth.filter((a) => !isCompletedStatus(a.status));

  const unconfirmedCount = useMemo(
    () => assessments.filter((a) => a.needsReview).length,
    [assessments],
  );
  const [exportedSkipped, setExportedSkipped] = useState(0);

  const handleExport = () => {
    setExportedSkipped(unconfirmedCount);
    const blob = new Blob([generateICSFile(assessments, selectedSemester)], {
      type: "text/calendar",
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedSemester}_assessments.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="panel-body">
      <PanelHeader
        title="Calendar"
        summary={monthSummary(monthName, dueThisMonth.length, toDo.length)}
        actions={
          <>
            <MonthStepper
              label={`${monthName} ${cursor.getFullYear()}`}
              onPrevious={() => setCursor(addMonths(cursor, -1))}
              onNext={() => setCursor(addMonths(cursor, 1))}
            />
            <Button type="button" variant="secondary" onClick={() => setCursor(new Date())}>
              Today
            </Button>
            {/* A semester with nothing in it has nothing to filter or export */}
            {assessments.length > 0 && (
              <>
                <ViewMenu filter={filter} onFilterChange={setFilter} className="max-sm:flex-1" />
                <Button type="button" variant="secondary" onClick={handleExport}>
                  <Download aria-hidden />
                  <span className="sr-only sm:not-sr-only">Export</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {exportedSkipped > 0 && unconfirmedCount > 0 && (
        <p role="status" className="text-body text-muted-foreground">
          Left out {exportedSkipped} {exportedSkipped === 1 ? "assessment" : "assessments"} because{" "}
          {exportedSkipped === 1
            ? "its due date still needs confirmation"
            : "their due dates still need confirmation"}
          .
        </p>
      )}

      <CalendarGrid
        cursor={cursor}
        onCursorChange={setCursor}
        todayKey={dateString(now)}
        dueByDay={shownByDay}
        onOpenDay={setOpenDay}
      />
      <MonthAgenda
        days={Array.from(shownByDay).filter(([day]) => day.startsWith(monthKey))}
        courseColors={courseColors}
        onOpenDay={setOpenDay}
      />

      {openDay && (
        <DayDialog
          date={openDay}
          due={allByDay.get(dateString(openDay)) ?? []}
          semesterId={semesterId}
          courses={courses}
          courseColors={courseColors}
          onClose={() => setOpenDay(null)}
        />
      )}
    </div>
  );
};

export default CalendarView;
