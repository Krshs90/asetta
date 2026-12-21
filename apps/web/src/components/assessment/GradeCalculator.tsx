import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useAssessmentAutoSave, type AutoSaveStatus } from "../../hooks/useAssessmentAutoSave";
import { Assessment } from "../../types/assessment";
import { parseLocalDateTime } from "../../utils/dateUtils";
import {
  applyMarkInput,
  computeCurrentGrade,
  computeTotalWeight,
  calculateRequiredGrade,
  earnedPoints,
  GradeEdit,
  pendingEdits,
  targetToSave,
  weightEdit,
  withEdits,
} from "../../utils/gradeCalculations";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";
import EmptyState from "../ui/EmptyState";
import GradeSummary from "./grade-calculator/GradeSummary";
import AssessmentBreakdown from "./grade-calculator/AssessmentBreakdown";

interface GradeCalculatorProps {
  semesterId: string;
  courseName: string;
  /** The semester's assessments, live from the dashboard's listener. */
  assessments: Assessment[];
  /** The course's target, live from its preferences (`resolveTargetGrade`). */
  savedTarget: number;
  saveTarget: (courseName: string, target: number) => Promise<void>;
  onAutoSaveStatusChange?: (status: AutoSaveStatus) => void;
}

const GradeCalculator: React.FC<GradeCalculatorProps> = ({
  semesterId,
  courseName,
  assessments: semesterAssessments,
  savedTarget,
  saveTarget,
  onAutoSaveStatusChange,
}) => {
  const { user } = useAuth();

  // Typed edits the live data doesn't show yet (saves are debounced), by assessment ID
  const [edits, setEdits] = useState<Record<string, GradeEdit>>({});

  const {
    queueSave,
    status: saveStatus,
    error: saveError,
  } = useAssessmentAutoSave(user, semesterId);

  useEffect(() => {
    onAutoSaveStatusChange?.(saveStatus);
  }, [saveStatus, onAutoSaveStatusChange]);

  // Saved edits drop out once the live data shows them
  useEffect(() => {
    setEdits((current) => pendingEdits(current, semesterAssessments));
  }, [semesterAssessments]);

  const courseAssessments = useMemo(
    () =>
      semesterAssessments
        .filter((assessment) => assessment.courseName === courseName)
        .sort(
          (a, b) =>
            parseLocalDateTime(a.dueDate, a.dueTime).getTime() -
            parseLocalDateTime(b.dueDate, b.dueTime).getTime(),
        ),
    [semesterAssessments, courseName],
  );
  const assessments = useMemo(
    () => withEdits(courseAssessments, edits),
    [courseAssessments, edits],
  );

  const saveEdit = (assessmentId: string, edit: GradeEdit) => {
    setEdits((current) => ({ ...current, [assessmentId]: edit }));
    queueSave(assessmentId, edit);
  };

  const handleMarkChange = (assessmentId: string, value: string) => {
    const marked = applyMarkInput(assessments, assessmentId, value);
    // Text with no number changes nothing, so nothing is queued
    if (marked === assessments) return;
    const edited = marked.find((assessment) => assessment.id === assessmentId);
    if (edited?.id) {
      saveEdit(edited.id, {
        mark: edited.mark ?? null,
        weight: edited.weight,
        status: edited.status,
      });
    }
  };

  const handleWeightChange = (assessmentId: string, value: string) => {
    const edited = assessments.find((assessment) => assessment.id === assessmentId);
    const saved = courseAssessments.find((assessment) => assessment.id === assessmentId);
    const edit = edited && saved ? weightEdit(edited, value, saved.weight) : null;
    if (edited?.id && edit) saveEdit(edited.id, edit);
  };

  // The target as typed: shown and projected at once, saved only when the field is left.
  // The ref lets the cleanup below read the draft without re-running on each keystroke.
  const [typedTarget, setTypedTarget] = useState<number | null>(null);
  const typedTargetRef = useRef<number | null>(null);
  const setTyped = (target: number | null) => {
    typedTargetRef.current = target;
    setTypedTarget(target);
  };
  // A target just saved, shown until the live data has it: the listener answers a write a moment
  // after the field lets go of it, and the old target would show in between
  const [sentTarget, setSentTarget] = useState<number | null>(null);
  const [targetFailed, setTargetFailed] = useState(false);

  useEffect(() => {
    if (sentTarget === savedTarget) setSentTarget(null);
  }, [sentTarget, savedTarget]);

  const commitTarget = () => {
    const target = targetToSave(typedTargetRef.current, savedTarget);
    setTyped(null);
    if (target === null) return;
    setTargetFailed(false);
    setSentTarget(target);
    saveTarget(courseName, target).catch((error) => {
      console.error("Failed to update target grade:", error);
      setSentTarget(null);
      setTargetFailed(true);
    });
  };

  // A draft still open when the course changes or the tab unmounts saves to its own course:
  // a removed field gets no blur
  useEffect(() => {
    const draft = typedTargetRef;
    return () => {
      const pending = draft.current;
      draft.current = null;
      setTypedTarget(null);
      setSentTarget(null);
      if (pending !== null) {
        saveTarget(courseName, pending).catch((error) => {
          console.error("Failed to update target grade:", error);
        });
      }
    };
  }, [courseName, saveTarget]);

  if (assessments.length === 0) {
    return (
      <EmptyState
        title="No assessments yet"
        description="This course doesn't have any assessments yet."
      />
    );
  }

  // Derived on every render, never kept in state, so an edit can't leave a stale value on screen
  const currentGrade = computeCurrentGrade(assessments);
  const totalWeight = computeTotalWeight(assessments);
  const totalPoints = assessments.reduce((sum, a) => sum + (earnedPoints(a) ?? 0), 0);
  const targetGrade = typedTarget ?? sentTarget ?? savedTarget;
  const requiredGrade = calculateRequiredGrade(assessments, targetGrade, totalWeight);

  return (
    <div className="@container/list space-y-6">
      {saveStatus === "error" && saveError && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}
      {targetFailed && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>The target wasn&apos;t saved. Try again.</AlertDescription>
        </Alert>
      )}

      <GradeSummary
        currentGrade={currentGrade}
        targetGrade={targetGrade}
        onTargetInput={setTyped}
        onTargetCommit={commitTarget}
        requiredGrade={requiredGrade}
        totalWeight={totalWeight}
        totalPoints={totalPoints}
      />

      <AssessmentBreakdown
        assessments={assessments}
        onWeightChange={handleWeightChange}
        onMarkChange={handleMarkChange}
      />
    </div>
  );
};

/* Memoized: the course page re-renders on every shallow route change (it reads router.query),
   and this subtree is the heaviest on the dashboard */
export default memo(GradeCalculator);
