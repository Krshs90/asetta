import React, { useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/router";
import { CalendarDays, CircleAlert, Info, ListChecks, Plus, X } from "lucide-react";
import { ExtractionResult } from "../../types/upload";
import { resolveCourseColor } from "../../constants/courseColors";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Button } from "../ui/button";
import CourseColorDot from "../ui/CourseColorDot";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { useScrollLock } from "../../hooks/useScrollLock";

interface ExtractionSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: ExtractionResult;
  semesterId: string;
}

const COURSE_DISPLAY_LIMIT = 3;

const ExtractionSuccessModal: React.FC<ExtractionSuccessModalProps> = ({
  isOpen,
  onClose,
  result,
  semesterId,
}) => {
  const router = useRouter();

  useScrollLock(isOpen);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose, isOpen);

  if (!isOpen) return null;

  const handleViewAssessments = () => {
    onClose();
    router.push(`/dashboard/${semesterId}/assessments`);
  };

  const handleGoToCalendar = () => {
    onClose();
    router.push(`/dashboard/${semesterId}/calendar`);
  };

  const hiddenCourseCount = (result.courseBreakdown?.length ?? 0) - COURSE_DISPLAY_LIMIT;

  const modalContent = (
    <div
      className="fixed inset-0 z-150 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-sm overflow-y-auto surface-30 surface-inset-5 bg-card shadow-lg outline-hidden"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Extraction complete"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-1">
          <h3 className="text-heading text-foreground">Extraction complete</h3>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            onClick={onClose}
            aria-label="Close"
          >
            <X aria-hidden />
          </Button>
        </div>
        <div className="px-5 pb-5">
          <p className="text-body text-muted-foreground">Your course outline has been processed.</p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-card card-p-3 bg-secondary/50 text-center">
              <div className="text-figure tabular-nums text-foreground">
                {result.processedFiles}
              </div>
              <div className="text-meta text-muted-foreground">
                File{result.processedFiles !== 1 ? "s" : ""} processed
              </div>
            </div>
            <div className="rounded-card card-p-3 bg-secondary/50 text-center">
              <div className="text-figure tabular-nums text-foreground">
                {result.totalAssessments}
              </div>
              <div className="text-meta text-muted-foreground">
                Assessment{result.totalAssessments !== 1 ? "s" : ""} found
              </div>
            </div>
          </div>

          {result.courseBreakdown && result.courseBreakdown.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-meta text-muted-foreground">Courses detected</p>
              <div className="rounded-card card-p-1.5 bg-secondary/50">
                {result.courseBreakdown.slice(0, COURSE_DISPLAY_LIMIT).map((course, index) => (
                  <div key={index} className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <CourseColorDot color={resolveCourseColor(undefined, course.courseName)} />
                      <span className="truncate text-body font-medium text-foreground">
                        {course.courseName}
                      </span>
                    </span>
                    <span className="shrink-0 text-meta text-muted-foreground">
                      {course.assessmentCount} assessment{course.assessmentCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
                {hiddenCourseCount > 0 && (
                  <p className="px-2.5 py-2 text-center text-meta text-muted-foreground">
                    and {hiddenCourseCount} other{hiddenCourseCount !== 1 ? "s" : ""}
                  </p>
                )}
              </div>
            </div>
          )}

          {(result.failedFiles ?? 0) > 0 && (
            <Alert variant="destructive" className="mt-4">
              <CircleAlert aria-hidden />
              <AlertDescription>
                {result.failedFiles === 1
                  ? "1 file couldn't be read, so nothing from it was added."
                  : `${result.failedFiles} files couldn't be read, so nothing from them was added.`}
              </AlertDescription>
            </Alert>
          )}

          <Alert className="mt-4">
            <Info aria-hidden />
            <AlertTitle>Review your data</AlertTitle>
            <AlertDescription className="text-muted-foreground">
              Dates and weights read from a PDF can be wrong. Check each assessment against your
              outline.
            </AlertDescription>
          </Alert>

          <div className="mt-5 space-y-2">
            <Button type="button" className="w-full" onClick={handleViewAssessments}>
              <ListChecks aria-hidden />
              Review your assessments
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                <Plus aria-hidden />
                Add more
              </Button>
              <Button type="button" variant="secondary" onClick={handleGoToCalendar}>
                <CalendarDays aria-hidden />
                Calendar
              </Button>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-muted-foreground"
              onClick={onClose}
            >
              I&apos;ll do this later
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default ExtractionSuccessModal;
