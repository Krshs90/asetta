import { memo, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { BookOpen, ChevronsUpDown, CircleAlert, GraduationCap } from "lucide-react";
import { TabComponentProps } from "../../../types/dashboard";
import { resolveCourseColor } from "../../../constants/courseColors";
import type { AutoSaveStatus } from "../../../hooks/useAssessmentAutoSave";
import GradeCalculator from "../../assessment/GradeCalculator";
import { Alert, AlertDescription } from "../../ui/alert";
import { Button } from "../../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";
import CourseColorDot from "../../ui/CourseColorDot";
import EmptyState from "../../ui/EmptyState";
import PanelHeader from "../../ui/PanelHeader";
import SaveStatus from "../../ui/SaveStatus";

const GradesTab = memo(function GradesTab({ data, urlSemesterId }: TabComponentProps) {
  const router = useRouter();
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>("idle");
  const { selectedSemesterId, assessments, availableCourses, error, courseColors } = data;

  useEffect(() => {
    if (router.query.course && typeof router.query.course === "string") {
      const courseFromUrl = decodeURIComponent(router.query.course);
      setSelectedCourse(courseFromUrl);
    }
  }, [router.query.course]);

  // Select the first course when none is selected, or when the selected one is gone (renamed
  // in another tab, or left over from another semester).
  // Deliberate "adjust state during render" (see react.dev: You Might Not Need an Effect):
  // the guard prevents loops, and unlike a useEffect this re-renders before paint,
  // so the tab never flashes an unselected state once courses load.
  if (
    availableCourses.length > 0 &&
    (!selectedCourse || !availableCourses.includes(selectedCourse))
  ) {
    setSelectedCourse(availableCourses[0]);
  }

  const handleAddAssessment = () => {
    const basePath = urlSemesterId ? `/dashboard/${urlSemesterId}` : "/dashboard";
    router.push(`${basePath}?tab=add`);
  };

  if (!selectedSemesterId) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="No semester selected"
        description="Select a semester above to view grade calculations for your courses."
      />
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <PanelHeader
        title="Grade calculator"
        actions={
          <>
            {/* After the menu on phones, where an empty status would push the menu in */}
            <div className="order-last sm:order-none">
              <SaveStatus status={autoSaveStatus} />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  className="min-w-48 justify-between"
                  disabled={availableCourses.length === 0}
                  aria-label="Switch course"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {selectedCourse && (
                      <CourseColorDot
                        color={resolveCourseColor(courseColors[selectedCourse], selectedCourse)}
                      />
                    )}
                    <span className="min-w-0 truncate">{selectedCourse || "Select a course"}</span>
                  </span>
                  <ChevronsUpDown className="text-muted-foreground" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                {availableCourses.map((course: string) => (
                  <DropdownMenuItem
                    key={course}
                    data-selected={selectedCourse === course}
                    onSelect={() => setSelectedCourse(course)}
                  >
                    <CourseColorDot color={resolveCourseColor(courseColors[course], course)} />
                    <span className="truncate">{course}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : availableCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          description="This semester doesn't have any assessments yet."
          action={
            <Button type="button" onClick={handleAddAssessment}>
              Add assessment
            </Button>
          }
        />
      ) : (
        <GradeCalculator
          // A new semester starts without the last one's unsaved edits
          key={selectedSemesterId}
          semesterId={selectedSemesterId}
          selectedCourse={selectedCourse}
          assessments={assessments}
          onAutoSaveStatusChange={setAutoSaveStatus}
        />
      )}
    </div>
  );
});

export default GradesTab;
