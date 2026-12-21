import { useEffect, useId, useState, type ComponentProps } from "react";
import { CircleAlert, CircleCheck, Loader2, Plus } from "lucide-react";
import { useAssessmentWrites } from "../../hooks/useAssessmentWrites";
import {
  checkEdit,
  emptyValues,
  withoutErrors,
  type EditErrors,
  type EditValues,
} from "../../utils/assessmentEdit";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import AssessmentFields, { fieldId } from "./AssessmentFields";

interface AddAssessmentFormProps {
  semesterId: string;
  /** The semester's course names, offered in the course field. */
  courses: string[];
  courseColors: Record<string, string>;
  /**
   * The calendar's day (YYYY-MM-DD). The form then asks only for what the day doesn't say. Without
   * one the date starts empty, so nobody saves today's date without having picked it.
   */
  day?: string;
  /** Called once it is saved, in place of the form's own message. */
  onAdded?: () => void;
  onCancel?: () => void;
}

/** Adding one assessment: the whole form on the Add tab, a short one on a calendar day. */
const AddAssessmentForm = ({
  semesterId,
  courses,
  courseColors,
  day,
  onAdded,
  onCancel,
}: AddAssessmentFormProps) => {
  const id = useId();
  const { add } = useAssessmentWrites(semesterId);
  const [values, setValues] = useState(() => emptyValues(day ?? ""));
  const [errors, setErrors] = useState<EditErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<"added" | "failed" | null>(null);

  // One-shot success feedback clears itself; errors stay until the next attempt
  useEffect(() => {
    if (result !== "added") return;
    const timer = setTimeout(() => setResult(null), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  const handleChange = (edit: Partial<EditValues>) => {
    setValues((prev) => ({ ...prev, ...edit }));
    setErrors((prev) => withoutErrors(prev, edit));
  };

  const handleSubmit: ComponentProps<"form">["onSubmit"] = async (e) => {
    e.preventDefault();
    const checked = checkEdit(values, null, courses);
    if ("errors" in checked) {
      setErrors(checked.errors);
      document.getElementById(fieldId(id, Object.keys(checked.errors)[0]))?.focus();
      return;
    }
    setIsSaving(true);
    setResult(null);
    try {
      await add(checked.fields);
      setValues(emptyValues(day ?? ""));
      if (onAdded) onAdded();
      else setResult("added");
    } catch (error) {
      console.error("Error adding assessment:", error);
      setResult("failed");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Add assessment"
      className="@container/list"
    >
      <AssessmentFields
        idPrefix={id}
        values={values}
        errors={errors}
        onChange={handleChange}
        courses={courses}
        courseColors={courseColors}
        hidden={day ? ["dueDate", "status"] : []}
        isNew
        autoFocus={day !== undefined}
      />

      {result === "failed" && (
        <Alert variant="destructive" className="mt-4">
          <CircleAlert aria-hidden />
          <AlertDescription>The assessment wasn&apos;t added. Try again.</AlertDescription>
        </Alert>
      )}
      {result === "added" && (
        <Alert variant="success" className="mt-4">
          <CircleCheck aria-hidden />
          <AlertDescription>Assessment added</AlertDescription>
        </Alert>
      )}

      <div className="mt-5 flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="motion-safe:animate-spin" aria-hidden />
          ) : (
            <Plus aria-hidden />
          )}
          {isSaving ? "Adding..." : "Add assessment"}
        </Button>
      </div>
    </form>
  );
};

export default AddAssessmentForm;
