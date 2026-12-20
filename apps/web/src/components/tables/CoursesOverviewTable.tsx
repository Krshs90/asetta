import { useState } from "react";
import { useRouter } from "next/router";
import { BookOpen, CircleAlert } from "lucide-react";
import { formatDue, getDaysUntil } from "../../utils/dateUtils";
import { currentGradeView } from "../../utils/gradeCalculations";
import { countOf } from "../../utils/text";
import { daysUntilLabel, urgencyTextClass } from "../../utils/urgency";
import { CoursesOverviewTableProps } from "../../types/course";
import { resolveCourseColor } from "../../constants/courseColors";
import { useTab } from "../../contexts/TabContext";
import { useCourseRename } from "../../hooks/useCourseRename";
import { useNow } from "../../hooks/useNow";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import CourseColorDot from "../ui/CourseColorDot";
import CourseColorPicker from "../ui/CourseColorPicker";
import EmptyState from "../ui/EmptyState";
import PanelHeader from "../ui/PanelHeader";
import CourseMenu from "./CourseMenu";

const CoursesOverviewTable = ({
  courses,
  onSelectCourse,
  onViewGrades,
  semesterId,
  courseColors,
  setCourseColor,
}: CoursesOverviewTableProps) => {
  const router = useRouter();
  const { setActiveTab } = useTab();
  const now = useNow();
  const [editingCourse, setEditingCourse] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [colorError, setColorError] = useState<string | null>(null);

  const { renameCourse, isRenaming } = useCourseRename(semesterId, {
    onSuccess: (oldName, newName) => {
      setEditingCourse(null);

      if (router.query.course === oldName) {
        const newQuery = { ...router.query };
        newQuery.course = newName;
        router.replace({ pathname: router.pathname, query: newQuery }, undefined, {
          shallow: true,
        });
      }
    },
    onError: (error) => {
      console.error("Course rename failed:", error);
      setEditingCourse(null);
    },
  });

  const handleEditStart = (courseName: string) => {
    setEditingCourse(courseName);
    setEditValue(courseName);
  };

  const handleEditSubmit = async (oldName: string) => {
    const newName = editValue.trim();
    if (newName === oldName.trim() || !newName) {
      setEditingCourse(null);
      return;
    }

    await renameCourse(oldName, newName);
  };

  const handleKeyDown = (e: React.KeyboardEvent, courseName: string) => {
    if (e.key === "Enter") {
      handleEditSubmit(courseName);
    } else if (e.key === "Escape") {
      setEditingCourse(null);
    }
  };

  /* The live listener repaints from the local cache instantly, so no
     optimistic state is needed; a server rejection reverts the snapshot and
     we surface the alert. */
  const handleColorSelect = async (courseName: string, color: string) => {
    setColorError(null);
    try {
      await setCourseColor(courseName, color);
    } catch (error) {
      console.error("Error saving course color:", error);
      setColorError("Failed to save course color. Please try again.");
    }
  };

  const sumOf = (count: "completedAssessments" | "totalAssessments") =>
    courses.reduce((sum, course) => sum + course[count], 0);

  if (courses.length === 0) {
    return (
      <div className="panel-body">
        <PanelHeader title="Courses" />
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          description="Add an assessment and its course will appear here."
          action={
            <Button type="button" onClick={() => setActiveTab("add")}>
              Add assessment
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="panel-body">
      <PanelHeader
        title="Courses"
        summary={`${countOf(courses.length, "course")}, ${sumOf("completedAssessments")} of ${countOf(sumOf("totalAssessments"), "assessment")} done`}
      />

      {colorError && (
        <Alert variant="destructive" className="mb-4">
          <CircleAlert aria-hidden />
          <AlertDescription>{colorError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-4">
        {courses.map((course) => {
          const daysUntilDue = course.nextDueDate
            ? getDaysUntil(course.nextDueDate, undefined, now)
            : null;
          const color = resolveCourseColor(courseColors[course.courseName], course.courseName);

          return (
            <div
              key={course.courseName}
              role="button"
              tabIndex={0}
              onClick={() => {
                /* A card with its editor open is not a navigation surface.
                   Also swallows the click the browser synthesizes ON the card
                   (nearest common ancestor) when a color-canvas drag starts in
                   the non-portaled popover and is released over the card. */
                if (editingCourse === course.courseName) return;
                onSelectCourse(course.courseName);
              }}
              onKeyDown={(e) => {
                // Only when the card itself is focused; ignore keys from the rename controls
                if (editingCourse === course.courseName) return;
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelectCourse(course.courseName);
                }
              }}
              aria-label={`View ${course.courseName} assessments`}
              className="flex max-w-2xl flex-col rounded-card card-p-5 bg-secondary/50 outline-hidden transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              {/* Course name is the card's single emphasized element */}
              {editingCourse === course.courseName ? (
                /* tabIndex -1: Safari and Firefox on macOS never focus a clicked
                   button; they focus its nearest focusable ancestor instead. Without
                   this that ancestor is the card, so clicking the color trigger read
                   as focus leaving the editor and closed it. */
                <div
                  tabIndex={-1}
                  className="outline-hidden"
                  onBlur={(e) => {
                    /* Submit only when focus leaves the whole editor (input +
                       swatches): a swatch click must never close it mid-pick */
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      handleEditSubmit(course.courseName);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingCourse(null);
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      handleKeyDown(e, course.courseName);
                    }}
                    className="h-9"
                    aria-label="Course name"
                    autoFocus
                    disabled={isRenaming}
                  />
                  <div className="mt-3">
                    <CourseColorPicker
                      value={color}
                      onSelect={(newColor) => handleColorSelect(course.courseName, newColor)}
                      ariaLabel={`Change color for ${course.courseName}`}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex min-h-9 items-center gap-2">
                  <h3 className="line-clamp-2 min-w-0 flex-1 text-heading text-foreground">
                    <CourseColorDot
                      color={color}
                      className="mb-0.5 mr-2 inline-block align-middle"
                    />
                    {course.courseName}
                  </h3>
                  {/* A click in the menu is not a click on the card, though React sends it there */}
                  <div
                    className="-mr-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <CourseMenu
                      courseName={course.courseName}
                      disabled={isRenaming}
                      onEdit={() => handleEditStart(course.courseName)}
                      onViewGrades={() => onViewGrades(course.courseName)}
                    />
                  </div>
                </div>
              )}

              <div className="mt-2">
                {course.nextDueDate && course.nextAssignment ? (
                  <>
                    <p className="truncate font-medium text-foreground">{course.nextAssignment}</p>
                    <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
                      {daysUntilDue !== null && (
                        <span className={cn("font-medium", urgencyTextClass(daysUntilDue))}>
                          {daysUntilLabel(daysUntilDue)}
                        </span>
                      )}
                      <span aria-hidden>·</span>
                      {formatDue(course.nextDueDate, null, now)}
                    </p>
                  </>
                ) : course.pendingAssessments === 0 ? (
                  <p className="font-medium text-success">All done</p>
                ) : (
                  <p className="text-muted-foreground">Nothing due next</p>
                )}
                {course.overdueAssessments > 0 && (
                  <p className="text-meta font-medium text-destructive">
                    {course.overdueAssessments} overdue
                  </p>
                )}
              </div>

              <div className="mt-auto pt-4">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      course.progress === 100 ? "bg-success" : "bg-primary",
                    )}
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-meta text-muted-foreground">
                    {course.completedAssessments} of {course.totalAssessments} done
                  </span>
                  {course.currentGrade !== null && (
                    <span className="text-meta text-muted-foreground">
                      Grade{" "}
                      <span className="font-medium tabular-nums text-foreground">
                        {currentGradeView(course.currentGrade).text}%
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CoursesOverviewTable;
