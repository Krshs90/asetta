import { useRef, useState } from "react";
import { CircleAlert, Plus, X } from "lucide-react";
import { useAssessmentWrites } from "../../hooks/useAssessmentWrites";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { useScrollLock } from "../../hooks/useScrollLock";
import type { Assessment, AssessmentStatus } from "../../types/assessment";
import { dateString } from "../../utils/dateUtils";
import { countOf } from "../../utils/text";
import AddAssessmentForm from "../forms/AddAssessmentForm";
import StatusSelect from "../tables/assessments/StatusSelect";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import DueItem from "./DueItem";

interface DayDialogProps {
  date: Date;
  /** Everything due that day, whatever the calendar is filtered to. */
  due: Assessment[];
  semesterId: string;
  courses: string[];
  courseColors: Record<string, string>;
  onClose: () => void;
}

/**
 * One calendar day: what is due, each with its status to change, and a short form to add to it. A
 * day with nothing due opens on the form.
 */
const DayDialog = ({ date, due, semesterId, courses, courseColors, onClose }: DayDialogProps) => {
  const dialog = useRef<HTMLDivElement>(null);
  const { saveStatus } = useAssessmentWrites(semesterId);
  const [isAdding, setIsAdding] = useState(due.length === 0);
  const [statusFailed, setStatusFailed] = useState(false);
  useScrollLock();
  useDialogFocus(dialog, onClose);

  const title = date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const handleStatusChange = async (assessmentId: string, status: AssessmentStatus) => {
    setStatusFailed(false);
    try {
      await saveStatus(assessmentId, status);
    } catch (error) {
      console.error("Error updating assessment status:", error);
      setStatusFailed(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg surface-30 surface-inset-5 bg-card shadow-lg outline-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h3 className="text-heading text-foreground">{title}</h3>
            <p className="text-muted-foreground">
              {due.length === 0 ? "Nothing due yet" : countOf(due.length, "assessment")}
            </p>
          </div>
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

        <div className="space-y-4 px-5 pb-5">
          {statusFailed && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertDescription>The status wasn&apos;t saved. Try again.</AlertDescription>
            </Alert>
          )}
          {due.length > 0 && (
            <div className="max-h-[40vh] space-y-1.5 overflow-y-auto">
              {due.map((assessment) => (
                <div key={assessment.id} className="rounded-card card-p-4 bg-secondary/50">
                  <DueItem
                    assessment={assessment}
                    courseColors={courseColors}
                    status={
                      <StatusSelect
                        value={assessment.status}
                        onChange={(status) =>
                          assessment.id && handleStatusChange(assessment.id, status)
                        }
                        size="sm"
                      />
                    }
                  />
                </div>
              ))}
            </div>
          )}
          {isAdding ? (
            <AddAssessmentForm
              semesterId={semesterId}
              courses={courses}
              courseColors={courseColors}
              day={dateString(date)}
              onAdded={() => {
                setIsAdding(false);
                dialog.current?.focus();
              }}
              onCancel={due.length > 0 ? () => setIsAdding(false) : onClose}
            />
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAdding(true)}
              className="w-full"
            >
              <Plus aria-hidden />
              Add assessment
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DayDialog;
